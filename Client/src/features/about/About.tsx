import { Box, Paper, Typography, useMediaQuery, useTheme } from "@mui/material";

export default function About() {
    const isMobile = useMediaQuery(useTheme().breakpoints.down('sm'))
    const isTablet = useMediaQuery(useTheme().breakpoints.down('md'))

    return (
        <Box sx={{ display: 'flex', justifyContent: 'center', width: '100%', py: 2, px: 2 }}>
            <Paper elevation={8} sx={{ width: '100%', maxWidth: 650, p: { xs: 2.5, sm: 4 }, pt: { xs: 1.5, sm: 2 }, borderRadius: 2 }}>
                <Typography align="center" variant={isTablet ? isMobile ? "h5" : "h4" : "h3"} mb={2}>
                    About Product
                </Typography>

                <Typography variant="body1" display='flex' justifyContent='center'>
                    Coming soon..
                </Typography>
            </Paper>
        </Box>
    )
}