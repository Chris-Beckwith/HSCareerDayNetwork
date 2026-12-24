import { Box, Container, Paper, Typography, useMediaQuery, useTheme } from "@mui/material"
import { FieldValues, useForm } from "react-hook-form"
import { useNavigate, useSearchParams } from "react-router-dom"
import AppLoadingButton from "../../app/components/AppLoadingButton"
import AppPasswordField from "../../app/components/AppPasswordField"
import AppPassConfirmField from "../../app/components/AppPassConfirmField"
import { useEffect } from "react"
import agent from "../../app/api/agent"
import { toast } from "react-toastify"

export default function ResetPassword() {
    const navigate = useNavigate()
    const [searchParams] = useSearchParams()
    const email = searchParams.get('email')
    const token = searchParams.get('token')
    const theme = useTheme()
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'))
    const isTablet = useMediaQuery(theme.breakpoints.down('md'))

    const { register, handleSubmit, watch, trigger, reset,
        formState: { isSubmitting, errors, isValid, touchedFields } } = useForm({ mode: 'onTouched' })

    const password = watch('password')
    const confirmPassword = watch('confirmPassword')

    useEffect(() => {
        if (touchedFields.confirmPassword) {
            trigger('confirmPassword')
        }
    }, [password, confirmPassword, trigger, touchedFields.confirmPassword])

    async function handleReset(data: FieldValues) {
        const resetParams = {
            email,
            token,
            newPassword: data.password
        }

        await agent.Account.resetPassword(resetParams)
            .then(() => {
                toast.success("Password successfully changed")
                navigate('/login')
            })
            .catch(error => console.log(error))
            .finally(() => reset())
    }

    return (
        <Container
            component={Paper} maxWidth="sm"
            sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', p: 4 }}
        >
            <Typography component="h1" variant={isTablet ? isMobile ? "h5" : "h4" : "h3"} textAlign="center">
                Reset Password
            </Typography>
            <Box component="form" onSubmit={handleSubmit(handleReset)} sx={{ mt: 1 }}>
                <AppPasswordField register={register} error={errors.password} isMobile={isMobile} />
                <AppPassConfirmField register={register} error={errors.confirmPassword} password={password} isMobile={isMobile} />
                
                <AppLoadingButton
                    loading={isSubmitting}
                    disabled={!isValid}
                    type="submit"
                    fullWidth
                    variant="contained"
                    sx={{ mt: 3, mb: 2 }}
                >
                    Reset Password
                </AppLoadingButton>
            </Box>
        </Container>
    )
}