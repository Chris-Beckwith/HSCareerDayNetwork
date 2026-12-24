import { MenuItem, TextField, Tooltip, useMediaQuery, useTheme } from "@mui/material"
import { useController, UseControllerProps } from "react-hook-form"
import { DEFAULT_FONT_SIZE } from "../util/constants";
import { useState } from "react";

interface Props extends UseControllerProps {
    label?: string
    items: {
        value: string | number
        label: string | number
    }[]
    tooltip?: string
    small?: boolean
}

export default function AppSelectList(props: Props) {
    const { fieldState, field } = useController({
        name: props.name,
        control: props.control,
    })
    const isMobile = useMediaQuery(useTheme().breakpoints.down('sm'))
    const isTablet = useMediaQuery(useTheme().breakpoints.down('md'))
    const [open, setOpen] = useState(false)
    const [tooltipOpen, setTooltipOpen] = useState(false)

    return (
        <Tooltip title={props.tooltip} open={!open && tooltipOpen} onOpen={() => setTooltipOpen(true)} onClose={() => setTooltipOpen(false)}>
            <TextField select fullWidth label={props.label} value={field.value} disabled={props.disabled}
                onChange={field.onChange} error={!!fieldState.error} helperText={fieldState.error?.message}
                size={isMobile || props.small ? "small" : "medium"}
                SelectProps={{
                    onOpen: () => {
                        setOpen(true);
                        setTooltipOpen(false);
                    },
                    onClose: () => setOpen(false)
                }}
                InputLabelProps={{
                    sx: isMobile || props.small ? {top: -3, left: -3 } : {}
                }}
                sx={{
                    '& .MuiOutlinedInput-input': {
                        fontSize: props.small ? (isTablet ? '0.75rem' : '0.875rem') : DEFAULT_FONT_SIZE,
                    },
                    '& .MuiSelect-select': {
                        py: props.small ? '3px' : (isMobile ? '6.2px' : isTablet ? '15.35px' : '16.5px')
                    }
                }}
            >
                {props.items.map(item => (
                    <MenuItem key={item.value} value={item.value} sx={{ fontSize: DEFAULT_FONT_SIZE }}>{item.label}</MenuItem>
                ))}
            </TextField>
        </Tooltip>
    )
}