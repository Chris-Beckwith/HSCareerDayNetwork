import Avatar from '@mui/material/Avatar';
import TextField from '@mui/material/TextField';
import FormControlLabel from '@mui/material/FormControlLabel';
import Checkbox from '@mui/material/Checkbox';
import Box from '@mui/material/Box';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import Typography from '@mui/material/Typography';
import Container from '@mui/material/Container';
import { Link, Paper, useMediaQuery, useTheme } from '@mui/material';
import { FieldValues, useForm } from 'react-hook-form';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../app/store/configureStore';
import { signInUser } from './accountSlice';
import { useEffect, useState } from 'react';
import AppLoadingButton from '../../app/components/AppLoadingButton';
import { DEFAULT_FONT_SIZE } from '../../app/util/constants';
import { SCHOOL_USER_ROLE } from "../../app/util/permissions";

/**
 * Login component
 */
export default function Login() {
    const navigate = useNavigate()
    const location = useLocation()
    const dispatch = useAppDispatch()
    const {register, handleSubmit, formState: {isSubmitting, errors, isValid}} = useForm({
        mode: 'onTouched'
    })
    const {user} = useAppSelector(state => state.account)
    const isMobile = useMediaQuery(useTheme().breakpoints.down('sm'))
    const [rememberMe, setRememberMe] = useState(localStorage.getItem('rememberMe') === 'true')

    async function submitForm(data: FieldValues) {
        try {
            localStorage.setItem("rememberMe", String(data.remember))
            const result = await dispatch(signInUser(data))
            
            if (signInUser.rejected.match(result)) {
                throw result.payload
            }
        } catch (error) {
            console.log(error)
        }
    }

    useEffect(() => {
        if (user) {
            if (user.roles?.includes(SCHOOL_USER_ROLE)) navigate('/event-details')
            else navigate(location.state?.from || '/')
        }
    }, [location.state?.from, navigate, user])

    return (
        <Container component={Paper} maxWidth="sm"
            sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', p: 4 }}
        >
            <Avatar sx={{ m: 1, bgcolor: 'secondary.main' }}>
                <LockOutlinedIcon />
            </Avatar>
            <Typography component="h1" variant={isMobile ? "h6" : "h5"}>
                Sign in
            </Typography>
            <Box component="form" onSubmit={handleSubmit(submitForm)} noValidate sx={{ mt: 1, width: '100%' }}>
                <TextField
                    margin="normal"
                    fullWidth
                    label="Username"
                    autoFocus
                    autoComplete="username"
                    {...register('username', {required: 'Username is required'})}
                    error={!!errors.username}
                    helperText={errors?.username?.message as string}
                    sx={{
                        '& .MuiInputBase-input': {
                            fontSize: DEFAULT_FONT_SIZE
                        }
                    }}
                />
                <TextField
                    margin="normal"
                    fullWidth
                    label="Password"
                    type="password"
                    autoComplete="current-password"
                    {...register('password', {required: 'Password is required'})}
                    error={!!errors.password}
                    helperText={errors?.password?.message as string}
                    sx={{
                        '& .MuiInputBase-input': {
                            fontSize: DEFAULT_FONT_SIZE
                        }
                    }}
                />
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <FormControlLabel
                        control={<Checkbox color="primary" size={isMobile ? 'small' : 'medium'} />}
                        label="Remember me"
                        checked={rememberMe}
                        onClick={() => setRememberMe(!rememberMe)}
                        {...register('remember')}
                        sx={{
                            '& .MuiFormControlLabel-label': {
                                fontSize: {
                                    xs: '0.85rem',
                                    sm: '1rem'
                                }
                            }
                        }}
                        />
                    <Link component="button" type='button' variant='body1' fontSize={DEFAULT_FONT_SIZE}
                        onClick={() => navigate('/forgotPassword')} underline='hover'
                    >
                        Forgot Password
                    </Link>
                </Box>
                
                <AppLoadingButton
                    loading={isSubmitting}
                    disabled={!isValid}
                    type="submit"
                    fullWidth
                    variant="contained"
                    sx={{ mt: 3, mb: 2 }}
                >
                    Sign In
                </AppLoadingButton>
            </Box>
        </Container>
    );
}