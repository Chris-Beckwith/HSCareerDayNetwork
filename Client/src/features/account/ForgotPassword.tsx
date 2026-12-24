import { Box, CircularProgress, Grid, Paper, Typography, useMediaQuery, useTheme } from "@mui/material";
import { useState } from "react";
import { FieldValues, useForm } from "react-hook-form";
import AppTextInput from "../../app/components/AppTextInput";
import { Turnstile } from "@marsidev/react-turnstile";
import AppButton from "../../app/components/AppButton";
import agent from "../../app/api/agent";
import { toast } from "react-toastify";

export default function ForgotPassword() {
    const theme = useTheme()
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'))
    const isTablet = useMediaQuery(theme.breakpoints.down('md'))
    const [turnstileToken, setTurnstileToken] = useState('')
    const [widgetKey, setWidgetKey] = useState(0)
    const { control, handleSubmit, reset, formState: { isSubmitting } } = useForm<FieldValues>({})

    const submitForm = async (data: FieldValues) => {
        if (!turnstileToken) return

        await agent.Email.reset({...data, turnstileToken})
            .then(() => toast.success("A reset link was sent to the email associated with your account."))
            .catch(error => console.log(error))
            .finally(() => {
                reset()
                setTurnstileToken('')
                setWidgetKey(prev => prev + 1)
            })
    }

    return (
        <Box sx={{ display: 'flex', justifyContent: 'center', width: '100%', py: 2, px: 2 }}>
            <Paper elevation={8} sx={{ width: '100%', maxWidth: 500, p: { xs: 2.5, sm: 4 }, pt: { xs: 1.5, sm: 2 }, borderRadius: 2 }}>
                <Typography variant={isTablet ? isMobile ? "h5" : "h4" : "h3"} textAlign="center" mb={1.5}>
                    Forgot Password
                </Typography>

                <Typography variant="body2" color="text.secondary" textAlign="center" mb={3}>
                    Enter your account email or username, if an account exists we will send you a link to reset your password
                </Typography>

                <Box component="form" onSubmit={handleSubmit(submitForm)}>
                    <Grid container spacing={3}>

                        <Grid item xs={12}>
                            <AppTextInput control={control} name='usernameEmail' label="Email or Username" />
                        </Grid>

                        <Grid item xs={12}>
                            <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                                <Turnstile
                                    key={widgetKey}
                                    siteKey={import.meta.env.VITE_TURNSTILE_SITE_KEY}
                                    onSuccess={setTurnstileToken}
                                    onExpire={() => setTurnstileToken('')}
                                    onError={() => setTurnstileToken('')}
                                    options={{
                                        theme: theme.palette.mode,
                                        size: 'normal',
                                        language: 'auto'
                                    }}
                                    />
                            </Box>
                        </Grid>

                        <Grid item xs={12}>
                            <AppButton type="submit" variant="contained" fullWidth size="large"
                                disabled={isSubmitting || !turnstileToken}
                                sx={{ py: 1.3 }}
                                >
                                {isSubmitting ? (
                                    <CircularProgress size={isMobile ? 23 : 24} color="inherit" />
                                ) : (
                                    'Send Reset Link'
                                )}
                            </AppButton>
                        </Grid>
                    </Grid>
                </Box>
            </Paper>
        </Box>
    )
}