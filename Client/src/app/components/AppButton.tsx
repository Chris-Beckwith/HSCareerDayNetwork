import { Button, ButtonProps, Tooltip, useMediaQuery, useTheme } from "@mui/material";

interface Props extends ButtonProps {
    tooltip?: string
}

/**
 * Button for app to handle mobile viewport.
 */
export default function AppButton(props: Props) {
    const isMobile = useMediaQuery(useTheme().breakpoints.down('sm'))

    return (
        <Tooltip title={props.tooltip} slotProps={{ tooltip: { sx: { maxWidth: 'calc(100vw - 32px)' } } }}>
            <span>
                <Button
                    {...props}
                    size={isMobile ? "small" : "medium"}
                    />
            </span>
        </Tooltip>
    )
}