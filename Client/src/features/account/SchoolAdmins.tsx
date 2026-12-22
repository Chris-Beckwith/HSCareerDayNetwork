import { useEffect, useState } from "react"
import { Box, FormControl, IconButton, InputLabel, MenuItem, Paper, Select, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Tooltip, Typography, useMediaQuery, useTheme } from "@mui/material"
import AppPagination from "../../app/components/AppPagination"
import AppTextSearch from "../../app/components/AppTextSearch"
import { getSchoolUsersAsync, reloadUsers, setPagination, setUserParams, userSelectors } from "./userSlice"
import { useAppDispatch, useAppSelector } from "../../app/store/configureStore"
import SchoolUserSkeleton from "./SchoolUserSkeleton"
import { AddCircleOutline, Delete } from "@mui/icons-material"
import { User } from "../../app/models/user"
import agent from "../../app/api/agent"
import { useNavigate } from "react-router-dom"
import AppEditButton from "../../app/components/AppEditButton"
import AppSaveButton from "../../app/components/AppSaveButton"
import ConfirmDelete from "../../app/components/ConfirmDelete"
import useEventPicker from "../../app/hooks/useEventPicker"
import { handleScrollLoading } from "../../app/util/util"

/**
 * Component to display school adminstrator users.
 */
export default function SchoolAdmins() {
    const users = useAppSelector(userSelectors.selectAll)
    const {usersLoaded, metaData, userParams} = useAppSelector(state => state.user)
    const dispatch = useAppDispatch()
    const { careerEvents, status, hasMore, loadMore } = useEventPicker()
    const [selectedEvent, setSelectedEvent] = useState('')
    const [selectedUser, setSelectedUser] = useState<User | undefined>(undefined)
    const [deleteUser, setDeleteUser] = useState<User | undefined>(undefined)
    const [showDeletePopup, setShowDeletePopup] = useState(false)
    const [confirmDeleteLoading, setConfirmDeleteLoading] = useState(false)
    const [loading, setLoading] = useState(false)
    const navigate = useNavigate()
    const theme = useTheme()
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'))
    const isTablet = useMediaQuery(theme.breakpoints.down('md'))

    useEffect(() => {
        if (!usersLoaded) dispatch(getSchoolUsersAsync())
    }, [usersLoaded, dispatch])

    function handleEditUser(user: User) {
        if (selectedUser) setSelectedUser(undefined)
        else setSelectedUser(user)
    
        setSelectedEvent('')
    }

    async function handleSaveUser(user: User) {
        setLoading(true)
        try {
            if (selectedEvent && user.eventId !== parseInt(selectedEvent)) {
                const updateUser = {
                    Id: user.id,
                    EventId: parseInt(selectedEvent)
                }
                await agent.Account.updateSchoolUser(updateUser)
                dispatch(reloadUsers())
            }
        } catch (error) {
            console.log(error)
        }
        setLoading(false)
        setSelectedUser(undefined)
        setSelectedEvent('')
    }

    async function handleDeleteSchoolUser() {
        setConfirmDeleteLoading(true)
        if (deleteUser)
            await agent.Account.deleteSchoolUser(deleteUser.id)
                .then(() => setDeleteUser(undefined))
                .catch(error => console.log(error))
                .finally(() => {
                    setConfirmDeleteLoading(false)
                    setShowDeletePopup(false)
                    dispatch(reloadUsers())
                })
    }

    async function handleNavigateToRegister() {
        navigate('/register')
    }
    
    return (
        <>
            <Box display='flex' justifyContent='space-between' alignItems='center' sx={{mb: 2}}>
                <Typography variant={isTablet ? isMobile ? "h5" : "h4" : "h3"}>School Administrators</Typography>
                <Box>
                    <AppTextSearch label="Search School Administrators"
                        stateSearchTerm={userParams.searchTerm} setParams={setUserParams} />
                </Box>
            </Box>
            <TableContainer component={Paper}>
                <Table sx={{ '& .MuiTableCell-root': { fontSize: isMobile ? '0.75rem' : '0.875rem' } }}>
                    <TableHead>
                        <TableRow>
                            <TableCell>Email</TableCell>
                            <TableCell>Username</TableCell>
                            <TableCell>Event</TableCell>
                            <TableCell width={1} padding="none"></TableCell>
                            <TableCell align="right" width={1} sx={{ p: '0 5px 0 0' }}>
                                <Tooltip title="Register Admin">
                                    <IconButton
                                        color="success"
                                        size="small"
                                        onClick={() => handleNavigateToRegister()}>
                                            <AddCircleOutline fontSize="small" />
                                    </IconButton>
                                </Tooltip>
                            </TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {users.map(user => (
                            <TableRow
                                key={user.id}
                                sx={{cursor: "pointer"}}
                                hover
                                onClick={() => handleEditUser(user)}
                            >
                                {!usersLoaded || !users ? (
                                    <SchoolUserSkeleton />
                                ) : (
                                    <>
                                        <TableCell>{user.email}</TableCell>
                                        <TableCell>{user.userName}</TableCell>
                                        {selectedUser && selectedUser === user 
                                            ? <TableCell sx={{ width: 300 }}>
                                                <FormControl fullWidth>
                                                    <InputLabel>Career Day Event</InputLabel>
                                                    <Select 
                                                        label="Career Day Event"
                                                        value={selectedEvent ? selectedEvent : user.event?.id.toString() }
                                                        MenuProps={{
                                                            slotProps: {
                                                                paper: {
                                                                    sx: { maxHeight: 300 },
                                                                    onScroll: (e) => handleScrollLoading(e, hasMore, status, loadMore)
                                                                }
                                                            }
                                                        }}
                                                        onChange={(e) => {
                                                            e.stopPropagation()
                                                            setSelectedEvent(e.target.value)
                                                        }}
                                                        onClick={(e) => e.stopPropagation()}
                                                        sx={{ height: '40px' }}
                                                    >
                                                        {careerEvents.map((event, index) => (
                                                            <MenuItem key={index} value={event.id.toString()}>
                                                                {event.name} - {new Date(event.eventDate).toLocaleDateString()}
                                                            </MenuItem>
                                                        ))}

                                                        {status !== 'idle' && (
                                                            <MenuItem disabled>
                                                                Loading Events..
                                                            </MenuItem>
                                                        )}
                                                    </Select>
                                                </FormControl>
                                            </TableCell>
                                            : <TableCell sx={{ width: 300 }}>{user.event?.name}</TableCell>
                                        }
                                        <TableCell align="right" padding="none">
                                            {selectedUser && selectedUser === user
                                                ? <AppSaveButton onClick={() => handleSaveUser(user)} loading={loading} />
                                                : <AppEditButton 
                                                    onClick={() => handleEditUser(user)} 
                                                    disabled={selectedUser && selectedUser !== user} />
                                            }
                                        </TableCell>
                                        <TableCell align="right" sx={{ p: '0 5px 0 0' }}>
                                            {!selectedUser &&
                                                <IconButton size="small" color="error" 
                                                    onClick={(e) => {
                                                        e.stopPropagation()
                                                        setDeleteUser(user)
                                                        setShowDeletePopup(true)
                                                    }}>
                                                    <Delete fontSize="small" />
                                                </IconButton>
                                            }
                                        </TableCell>
                                    </>
                                )}
                            </TableRow>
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

            <ConfirmDelete open={showDeletePopup} itemType="School Admin" itemName={deleteUser?.email || ''}
                handleClose={() => setShowDeletePopup(false)} confirmDelete={handleDeleteSchoolUser} loading={confirmDeleteLoading} />
        </>
    )
}