import { Box, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography, useMediaQuery, useTheme } from "@mui/material"
import useLicenses from "../../app/hooks/useLicenses"
import { useAppDispatch } from "../../app/store/configureStore"
import AppTextSearch from "../../app/components/AppTextSearch"
import { reloadLicenses, setLicenseSearchParams, setPagination } from "./licenseSlice"
import AppButton from "../../app/components/AppButton"
import AppPagination from "../../app/components/AppPagination"
import SchoolSkeleton from "../school/SchoolSkeleton"
import { Fragment, useState } from "react"
import { formatDate, getLicenseStatusText, getLicenseTypeText } from "../../app/util/util"
import LicenseForm from "./LicenseForm"
import AppEditButton from "../../app/components/AppEditButton"
import AppSaveButton from "../../app/components/AppSaveButton"
import AppSelectList from "../../app/components/AppSelectList"
import { LicenseStatus, LicenseType } from "../../app/util/constants"
import { FieldValues, useForm } from "react-hook-form"
import AppCancelButton from "../../app/components/AppCancelButton"
import { License } from "../../app/models/license"
import AppNumberStepper from "../../app/components/AppNumberStepper"
import AppInfoButton from "../../app/components/AppInfoButton"
import agent from "../../app/api/agent"
import { toast } from "react-toastify"
import AppConfirmDialog from "../../app/components/AppConfirmDialog"

export default function Licenses() {
    const { licenses, metaData, licenseParams, licensesLoaded } = useLicenses()
    const dispatch = useAppDispatch()
    const theme = useTheme()
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'))
    const isTablet = useMediaQuery(theme.breakpoints.down('md'))
    const [createLicense, setCreateLicense] = useState(false)
    const [licenseEdit, setLicenseEdit] = useState<License | undefined>(undefined)
    const [licenseInfo, setLicenseInfo] = useState<License | undefined>(undefined)
    const [resendDialog, setResendDialog] = useState(false)
    const [resendLoading, setResendLoading] = useState(false)
    const [renewDialog, setRenewDialog] = useState(false)
    const [renewLoading, setRenewLoading] = useState(false)
    const { control, handleSubmit, reset, formState: { isDirty, isSubmitting} } = useForm()

    const licenseTypeItems = [
        { value: LicenseType.Full, label: getLicenseTypeText(LicenseType.Full)}, 
        { value: LicenseType.SurveyOnly, label: getLicenseTypeText(LicenseType.SurveyOnly)}
    ]

    const licenseStatusItems = [
        { value: LicenseStatus.Active, label: getLicenseStatusText(LicenseStatus.Active)},
        { value: LicenseStatus.Expired, label: getLicenseStatusText(LicenseStatus.Expired)},
        { value: LicenseStatus.Cancelled, label: getLicenseStatusText(LicenseStatus.Cancelled)}
    ]

    const resendLicenseInviteText = (email?: string) => (
        <>
            Would you like to resend a license invitation email to: <strong>{email ?? ''}</strong>
        </>
    )

    const renewLicenseText = (email?: string) => (
        <>
            Would you like to renew the license assigned to email: <strong>{email ?? ''}</strong>
        </>
    )

    const handleEditLicense = (license: License) => {
        setLicenseEdit(license)
        reset({
            type: license.type,
            status: license.status,
            maxSchools: license.maxSchools,
            maxEvents: license.maxEvents
        },)
    }

    async function saveLicense(data: FieldValues) {
        if (licenseEdit) {
            data.licenseId = licenseEdit.id
            await agent.License.update(data)
                .then(() => {
                    setLicenseEdit(undefined)
                    dispatch(reloadLicenses())
                })
                .catch(error => console.log(error))
        }
    }

    async function resendLicenseInvite(licenseId: number | undefined) {
        if (licenseId) {
            setResendLoading(true)
            await agent.License.inviteOnly(licenseId)
                .then(() => {
                    dispatch(reloadLicenses())
                    toast.success("Invite successfully resent")
                })
                .catch(error => console.log(error))
                .finally(() => {
                    setLicenseEdit(undefined)
                    setResendDialog(false)
                    setResendLoading(false)
                })
        }
    }

    async function renewLicense(licenseId: number | undefined) {
        if (licenseId) {
            setRenewLoading(true)
            await agent.License.renew(licenseId)
                .then(() => {
                    dispatch(reloadLicenses())
                    toast.success("License has been renewed")
                })
                .catch(error => console.log(error))
                .finally(() => {
                    setLicenseEdit(undefined)
                    setRenewDialog(false)
                    setRenewLoading(false)
                })
        }
    }

    if (createLicense) return <LicenseForm cancelEdit={() => setCreateLicense(false)} />

    // User.email, type, status, startDate, ExpirationDate, max schools, max events.
    return (
        <>
            <Box display='flex' alignItems='center' sx={{mb: 2}}>
                <Box display='flex' justifyContent='flex-start' flex={1}>
                    <Typography variant={isTablet ? isMobile ? "h5" : "h4" : "h3"}>Licenses</Typography>
                </Box>
                <Box sx={{ mx: 1 }}>
                    <AppTextSearch label="Search Licenses"
                        stateSearchTerm={licenseParams.searchTerm} setParams={setLicenseSearchParams} />
                </Box>
                <Box display='flex' justifyContent='flex-end' flex={1}>
                    <AppButton variant="contained" onClick={() => setCreateLicense(true)}
                        sx={{ fontSize: isMobile ? '0.75rem' : '0.875rem', lineHeight: isMobile ? 1.2 : 1.7 }}
                    >
                        Create License Invite
                    </AppButton>
                </Box>
            </Box>

            <TableContainer component={Paper}>
                <Table sx={{ '& .MuiTableCell-root': { fontSize: isTablet ? '0.75rem' : '0.875rem' } }}>
                    <TableHead>
                        <TableRow sx={{ '& th': { fontWeight: 'bold', textAlign: 'center' } }}>
                            <TableCell>User Emails</TableCell>
                            <TableCell width={153}>Type</TableCell>
                            <TableCell width={141}>Status</TableCell>
                            <TableCell>Start Date</TableCell>
                            <TableCell>Expiration Date</TableCell>
                            <TableCell width={138}>Max Schools</TableCell>
                            <TableCell width={135}>Max Events</TableCell>
                            <TableCell sx={{ whiteSpace: 'nowrap' }} width={92}></TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {licenses.map(license => (
                            <Fragment key={license.id}>
                                <TableRow
                                    hover
                                    sx={(licenseEdit?.id || licenseInfo?.id) === license.id 
                                        ? { '& td': { borderBottom: 'none', py: licenseEdit ? 1.4 : {}, textAlign: 'center' } } 
                                        : { '& td': { textAlign: 'center' }}
                                    }
                                >
                                    {!licensesLoaded ? (
                                        <SchoolSkeleton />
                                    ) : ( <> 
                                        {licenseEdit?.id === license.id ?
                                            <>
                                                <TableCell>{license.users?.length > 0
                                                    ? license.users.map(u => (
                                                        <span key={u.id} style={{ display: 'block' }}>{u.email}</span>
                                                    )) : <span>{license.inviteEmail}</span>}
                                                </TableCell>
                                                <TableCell>
                                                    <AppSelectList control={control} name="type" 
                                                        items={licenseTypeItems} small={true} />
                                                </TableCell>
                                                <TableCell>
                                                    {license.status === LicenseStatus.Unregistered
                                                        ? getLicenseStatusText(license.status)
                                                        : <AppSelectList control={control} name="status" 
                                                            items={licenseStatusItems} small={true} />
                                                    }
                                                </TableCell>
                                                <TableCell>{formatDate(license.startDate)}</TableCell>
                                                <TableCell>{formatDate(license.expirationDate)}</TableCell>
                                                <TableCell sx={{ justifyContent: 'center'}}>
                                                    <AppNumberStepper control={control} name="maxSchools" />
                                                </TableCell>
                                                <TableCell align="center">
                                                    <AppNumberStepper control={control} name="maxEvents" />
                                                </TableCell>
                                                <TableCell>
                                                    <AppSaveButton disabled={!isDirty} loading={isSubmitting} onClick={handleSubmit(saveLicense)} />
                                                    <AppCancelButton onClick={() => setLicenseEdit(undefined) } />
                                                </TableCell>
                                            </>
                                            :
                                            <>
                                                <TableCell>{license.users?.length > 0
                                                    ? license.users.map(u => (
                                                        <span key={u.id} style={{ display: 'block' }}>{u.email}</span>
                                                    )) : <span>{license.inviteEmail}</span>}
                                                </TableCell>
                                                <TableCell>{getLicenseTypeText(license.type)}</TableCell>
                                                <TableCell>{getLicenseStatusText(license.status)}</TableCell>
                                                <TableCell>{formatDate(license.startDate)}</TableCell>
                                                <TableCell>{formatDate(license.expirationDate)}</TableCell>
                                                <TableCell align="center">{license.maxSchools}</TableCell>
                                                <TableCell align="center">{license.maxEvents}</TableCell>
                                                <TableCell>
                                                    {licenseInfo?.id === license.id ?
                                                        <AppCancelButton onClick={() => setLicenseInfo(undefined) } />
                                                        : <><AppEditButton onClick={() => handleEditLicense(license)}/>
                                                        <AppInfoButton onClick={() => setLicenseInfo(license)}/></>
                                                    }
                                                </TableCell>
                                            </>
                                        }
                                    </> )}
                                </TableRow>
                                {licenseEdit?.id === license.id &&
                                    <TableRow sx={{ '& td': { py: 1.75} }}>
                                        <TableCell colSpan={8}>
                                            <Box justifyContent="space-evenly" display="flex">
                                                <AppButton variant="contained" sx={{ p: '4px 8px', lineHeight: 1.2 }}
                                                    tooltip="Renewing a license will automatically add Max Schools/Events"
                                                    onClick={() => setRenewDialog(true)}
                                                >
                                                    Renew License
                                                </AppButton>
                                                <AppButton variant="contained" sx={{ p: '4px 8px', lineHeight: 1.2 }} 
                                                    onClick={() => setResendDialog(true)}
                                                >
                                                    Resend Invite
                                                </AppButton>
                                            </Box>
                                        </TableCell>
                                    </TableRow>
                                }
                                {licenseInfo?.id === license.id &&
                                    <TableRow>
                                        <TableCell colSpan={8}>
                                            <Box justifyContent="space-evenly" display="flex">
                                                <Typography fontSize={isTablet ? '0.75rem' : '0.875rem'}>
                                                    <Box component="span" sx={{ fontStyle: 'italic', color: 'text.secondary' }}>Total Schools:</Box>
                                                    <Box component="span" sx={{ fontWeight: 'bold', pl: 1 }}>{license.schools.length}</Box>
                                                </Typography>
                                                <Typography fontSize={isTablet ? '0.75rem' : '0.875rem'}>
                                                    <Box component="span" sx={{ fontStyle: 'italic', color: 'text.secondary' }}>Total Events:</Box>
                                                    <Box component="span" sx={{ fontWeight: 'bold', pl: 1 }}>{license.events.length}</Box>
                                                </Typography>
                                                <Typography fontSize={isTablet ? '0.75rem' : '0.875rem'}>
                                                    <Box component="span" sx={{ fontStyle: 'italic', color: 'text.secondary' }}>Total Careers:</Box>
                                                    <Box component="span" sx={{ fontWeight: 'bold', pl: 1 }}>{license.careers.length}</Box>
                                                </Typography>
                                                <Typography fontSize={isTablet ? '0.75rem' : '0.875rem'}>
                                                    <Box component="span" sx={{ fontStyle: 'italic', color: 'text.secondary' }}>Total Speakers:</Box>
                                                    <Box component="span" sx={{ fontWeight: 'bold', pl: 1 }}>{license.speakers.length}</Box>
                                                </Typography>
                                            </Box>
                                        </TableCell>
                                    </TableRow>
                                }
                            </Fragment>
                        ))}
                    </TableBody>
                </Table>
            </TableContainer>
            <Box sx={{ my: 2 }}>
                {metaData &&
                    <AppPagination
                        metaData={metaData}
                        onPageChange={(page: number) => dispatch(setPagination({ pageNumber: page }))}
                        onPageSizeChange={(pageSize: number) => dispatch(setPagination({ pageSize: pageSize, pageNumber: 1 }))}
                    />
                }
            </Box>

            <AppConfirmDialog open={resendDialog} loading={resendLoading}
                handleConfirm={() => resendLicenseInvite(licenseEdit?.id)} handleClose={() => setResendDialog(false)}
                title="Resend License Invite Email" message={resendLicenseInviteText(licenseEdit?.inviteEmail)}
            />

            <AppConfirmDialog open={renewDialog} loading={renewLoading}
                handleConfirm={() => renewLicense(licenseEdit?.id)} handleClose={() => setRenewDialog(false)}
                title="Renew License" message={renewLicenseText(licenseEdit?.inviteEmail)}
            />
        </>
    )
}