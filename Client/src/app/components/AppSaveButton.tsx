import { Save } from "@mui/icons-material";
import { ButtonProps, CircularProgress, IconButton, Tooltip } from "@mui/material";

interface Props extends ButtonProps {
    loading: boolean
}

export default function AppSaveButton({loading, ...props}: Props) {
    return (
        <Tooltip title="Save">
            <>
                <IconButton
                    {...props}
                    color="primary"
                    size="small"
                    onClick={props.onClick}
                    sx={{ my: -1 }}
                    >
                    {loading ? <CircularProgress size={16} /> : <Save fontSize="small" />}
                </IconButton>
            </>
        </Tooltip>
    )
}