import { Remove, Add } from "@mui/icons-material"
import { Box, IconButton, TextField, useMediaQuery, useTheme } from "@mui/material"
import { Control, Controller } from "react-hook-form"

interface Props {
    control: Control<any>
    name: string
    label?: string
    min?: number
}

export default function AppNumberStepper({ control, name, label, min = 1 }: Props) {
    const isTablet = useMediaQuery(useTheme().breakpoints.down('md'))
    
    return (
        <Controller
            name={name}
            control={control}
            render={({ field }) => (
                <Box display="flex" justifyContent="center" alignItems="center">
                    <IconButton size="small" color="error" disabled={field.value <= min}
                        onClick={() => field.onChange(Math.max(min, field.value - 1))}
                    >
                        <Remove fontSize="small"/>
                    </IconButton>
                    <TextField label={label} value={field.value} size="small"
                        sx={{ width: 20,
                            '& .MuiInputBase-input': {
                                textAlign: 'center',
                                padding: '4px 2px',
                                userSelect: 'none',
                                cursor: 'default'
                            },
                            '& .MuiOutlinedInput-input': {
                                fontSize: isTablet ? '0.75rem' : '0.875rem',
                                padding: '3px 0'
                            }
                        }}
                        inputProps={{ readOnly: true, tabIndex: -1 }}
                    />
                    <IconButton
                        size="small" color="success"
                        onClick={() => field.onChange(field.value + 1)}
                    >
                        <Add fontSize="small" />
                    </IconButton>
                </Box>
            )}
        />
    )
}