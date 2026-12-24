import { AppBar, Box, Button, Fade, IconButton, List, ListItem, Menu, MenuItem, Toolbar, Typography, useMediaQuery, useTheme } from "@mui/material";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAppSelector } from "../store/configureStore";
import SignedInMenu from "./SignedInMenu";
import { DarkMode, LightMode } from "@mui/icons-material";
import MenuIcon from '@mui/icons-material/Menu';
import { useState } from "react";
import { ADMIN_FULL_SURVEY_ROLES, SCHOOL_USER_ROLE } from "../util/permissions";

const midLinks = [
    { title: 'Events', path: '/' },
    { title: 'Schools', path: '/schools' },
    { title: 'Careers', path: '/careers' },
    { title: 'Speakers', path: '/speakers' },
]

const midLinksNoUser = [
    { title: 'About Product', path: '/about' },
    { title: 'Contact Us', path: '/contact' }
]

const rightLinks = [
    { title: 'Login', path: '/login' },
]

interface Props {
    darkMode: boolean
    handleThemeChange: () => void
}

/**
 * Header for the website
 */
export default function Header({ darkMode, handleThemeChange }: Props) {
    const { user } = useAppSelector(state => state.account)
    const navigate = useNavigate()
    const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null)
    const open = Boolean(anchorEl)
    const theme = useTheme()
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'))
    const isTablet = useMediaQuery(theme.breakpoints.down('md'))
    
    const location = useLocation()

    const currentLink = midLinks.find(
        link => link.path === location.pathname
    )

    const handleClick = (event: React.MouseEvent<HTMLElement>) => {
        setAnchorEl(event.currentTarget)
    }

    const handleClose = () => {
        setAnchorEl(null)
    }

    const handlePathTransform = (path: string) => {
        switch(path) {
            case '/schoolAdmins': return 'Admins'
            case '/register' : return 'Register'
            case '/about' : return 'About'
            case '/contact' : return 'Contact'
            case '/licensing': return 'Licenses'
            case '/forgotPassword': return 'Forgot'
        }
    }

    const navStyles = {
        color: 'inherit',
        textDecoration: 'none',
        typography: isTablet ? 'subtitle2' : 'h6',
        fontSize: isTablet ? '1.05rem' : '1.25rem',
        '&:hover': { color: 'grey.500' },
        '&.active': { color: 'text.secondary', cursor: 'default' }
    }

    return (
        <AppBar position='static' sx={{ mb: 3, left: 0, right: 0 }}>
            <Toolbar sx={{ display: 'flex', alignItems: 'center' }}>
                <Box display='flex' alignItems='center' justifyContent='flex-start' flex={1}>
                    <img src="/images/NHSCDN-logo.png" alt="logo" 
                        style= {{ height: isTablet ? isMobile ? 70 : 90 : 110, marginTop: 5, marginBottom: 5 }} />
                </Box>
                {isMobile ? (
                    user?.roles?.some(role => role === SCHOOL_USER_ROLE) ? (
                        <Typography variant="body1" textAlign="center" mx={4}>
                            National High School Career Day Network
                        </Typography>
                    ) : (
                        <Box>
                            <Button
                                onClick={handleClick}
                                sx={{ fontSize: '1.05rem', color: 'text.secondary', '&:hover': { backgroundColor: '#757575' } }}
                            >
                                <MenuIcon sx={{ mr: .5 }}/>
                                {currentLink?.title || handlePathTransform(location.pathname)}
                            </Button>
                            <Menu anchorEl={anchorEl} open={open} onClose={handleClose} TransitionComponent={Fade}>
                                {user?.roles?.some(role => ADMIN_FULL_SURVEY_ROLES.includes(role)) ? (
                                    midLinks.map(({ title, path }) => (
                                        title != currentLink?.title &&
                                        <MenuItem key={path}
                                            onClick={() => {
                                                navigate(path);
                                                handleClose();
                                            }}
                                        >
                                            {title}
                                        </MenuItem>
                                    ))
                                ) : (
                                    midLinksNoUser.map(({ title, path }) => (
                                        title != currentLink?.title &&
                                        <MenuItem key={path}
                                            onClick={() => {
                                                navigate(path);
                                                handleClose();
                                            }}
                                        >
                                            {title}
                                        </MenuItem>
                                    ))
                                )}
                            </Menu>
                        </Box>
                    )
                ) : (
                    (user?.roles?.some(role => ADMIN_FULL_SURVEY_ROLES.includes(role)) ? (
                        <List sx={{ display: 'flex', justifyContent: 'center', flex: 1 }}>
                            {midLinks.map(({ title, path }) => (
                                <ListItem key={path} component={NavLink} to={path} sx={navStyles}>
                                    {title.toUpperCase()}
                                </ListItem>
                            ))}
                        </List>
                    ) : (
                        <List sx={{ display: 'flex', justifyContent: 'center', gap: 2 }}>
                            {user?.roles?.some(role => role === SCHOOL_USER_ROLE) ? (
                                <Typography variant={isTablet ? "h6" : "h5"} ml={2}>
                                    National High School Career Day Network
                                </Typography>
                            ) : (
                                midLinksNoUser.map(({ title, path }) => (
                                    <ListItem key={path} component={NavLink} to={path} sx={{...navStyles, width: 'auto'}}>
                                        {title.toUpperCase()}
                                    </ListItem>
                                ))
                            )}
                        </List>
                    ))
                )}
                
                <Box sx={{ position: 'absolute', top: isMobile ? 20 : 0, right: isMobile ? (user ? 50 : 80) : 24 }}>
                    <IconButton onClick={handleThemeChange}>
                        {darkMode ? <DarkMode /> : <LightMode />}
                    </IconButton>
                </Box>

                <Box display='flex' justifyContent='flex-end' flex={1} alignItems='center'>
                    {user ? (
                        <SignedInMenu />
                    ) : (
                        <List sx={{ display: 'flex' }}>
                            {rightLinks.map(({ title, path }) => (
                                <ListItem
                                    component={NavLink}
                                    to={path}
                                    key={path}
                                    sx={navStyles}
                                >
                                    {title.toUpperCase()}
                                </ListItem>
                            ))}
                        </List>
                    )}
                </Box>
            </Toolbar>
        </AppBar>
    )
}