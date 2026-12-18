import { Info } from "@mui/icons-material";
import { ButtonProps, Tooltip, IconButton } from "@mui/material";

interface Props extends ButtonProps {}

export default function AppInfoButton(props: Props) {

    return (
        <Tooltip title="Info">
            <IconButton
                color="primary"
                size="small"
                disabled={props.disabled}
                onClick={props.onClick}
                sx={{ my: -1 }}
            >
                <Info fontSize="small" />
            </IconButton>
        </Tooltip>
    )
}