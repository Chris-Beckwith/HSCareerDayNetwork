import { Cancel } from "@mui/icons-material";
import { ButtonProps, Tooltip, IconButton } from "@mui/material";

interface Props extends ButtonProps {}

export default function AppEditButton(props: Props) {

    return (
        <Tooltip title="Cancel">
            <IconButton
                color="error"
                size="small"
                disabled={props.disabled}
                onClick={props.onClick}
                sx={{ my: -1 }}
            >
                <Cancel fontSize="small" />
            </IconButton>
        </Tooltip>
    )
}