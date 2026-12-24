import { useState } from 'react';
import { Turnstile } from '@marsidev/react-turnstile';
import { Paper, Box, Grid, Typography, CircularProgress, useTheme, useMediaQuery } from '@mui/material';
import { FieldValues, useForm } from 'react-hook-form';
import AppTextInput from '../../app/components/AppTextInput';
import AppSelectList from '../../app/components/AppSelectList';
import { yupResolver } from '@hookform/resolvers/yup';
import { contactValidationSchema } from './contactValidation';
import { ContactReason } from '../../app/util/constants';
import { useAppSelector } from '../../app/store/configureStore';
import agent from '../../app/api/agent';
import { toast } from 'react-toastify';
import AppButton from '../../app/components/AppButton';

const CONTACT_REASONS = [
    { value: ContactReason.General, label: 'General Inquiry' },
    { value: ContactReason.Support, label: 'Technical Support' },
    { value: ContactReason.Licensing, label: 'Licensing Information' },
    { value: ContactReason.Feedback, label: 'Feedback / Suggestion' },
    { value: ContactReason.Other, label: 'Other' }
]

export default function Contact() {
    const {user} = useAppSelector(state => state.account)
    const theme = useTheme()
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'))
    const isTablet = useMediaQuery(theme.breakpoints.down('md'))
    const [turnstileToken, setTurnstileToken] = useState('')
    const [widgetKey, setWidgetKey] = useState(0)
    const { control, handleSubmit, reset, formState: { isSubmitting } } = useForm<FieldValues>({
        resolver: yupResolver<any>(contactValidationSchema),
        defaultValues: {
            name: '',
            email: user?.email ?? '',
            reason: '',
            description: ''
        }
    })

    const submitForm = async (data: FieldValues) => {
        if (!turnstileToken) return

        await agent.Email.contact({...data, turnstileToken})
            .then(() => {
                toast.success("Your message has been sent. We'll be in touch shortly.")
                reset()
            })
            .catch(error => console.log(error))
            .finally(() => {
                setTurnstileToken('')
                setWidgetKey(prev => prev + 1)
            })
    }

    return (
        <Box sx={{ display: 'flex', justifyContent: 'center', width: '100%', py: 2, px: 2 }}>
            <Paper elevation={8} sx={{ width: '100%', maxWidth: 650, p: { xs: 2.5, sm: 4 }, pt: { xs: 1.5, sm: 2 }, borderRadius: 2 }}>
                <Typography variant={isTablet ? isMobile ? "h5" : "h4" : "h3"} textAlign="center" mb={1.5}>
                    Contact Us
                </Typography>

                <Typography variant="body2" color="text.secondary" textAlign="center" mb={3}>
                    Have a question or need assistance? Send us a message
                    and we'll get back to you.
                </Typography>

                <Box component="form" onSubmit={handleSubmit(submitForm)} noValidate>
                    <Grid container spacing={2}>

                        <Grid item xs={12} sm={6}>
                            <AppTextInput control={control} name='name' label="Name (Optional)" />
                        </Grid>

                        <Grid item xs={12} sm={6}>
                            <AppTextInput control={control} name='email' label="Email Address" type="email" />
                        </Grid>

                        <Grid item xs={12}>
                            <AppSelectList control={control} label="Reason for Contact" name='reason' items={CONTACT_REASONS} />
                        </Grid>

                        <Grid item xs={12}>
                            <AppTextInput control={control} label="Message" name='description' multiline rows={5} />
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
                                    'Send Message'
                                )}
                            </AppButton>
                        </Grid>
                    </Grid>
                </Box>
            </Paper>
        </Box>
    )
}