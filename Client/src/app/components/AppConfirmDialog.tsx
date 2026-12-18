import { Dialog, DialogTitle, DialogContent, DialogContentText, DialogActions } from "@mui/material"
import AppButton from "./AppButton"
import AppLoadingButton from "./AppLoadingButton"
import { ReactNode } from "react"

interface Props {
    open: boolean
    title: string
    message: ReactNode
    loading?: boolean
    handleConfirm: () => void
    handleClose: () => void
}

export default function AppConfirmDialog({open, title, message, loading, handleConfirm, handleClose}: Props) {
    return (
        <Dialog
            open={open}
            onClose={handleClose}
            aria-labelledby="alert-dialog-title"
            aria-describedby="alert-dialog-description"
            PaperProps={{
                sx: {
                    width: 'fit-content',
                    maxWidth: '90vw'
                }
            }}
        >
            <DialogTitle id="alert-dialog-title" textAlign="center">
                {title}
            </DialogTitle>
            <DialogContent>
                <DialogContentText id="alert-dialog-description" textAlign="center">
                    {message}
                </DialogContentText>
            </DialogContent>
            <DialogActions>
                <AppButton onClick={handleClose} autoFocus>Cancel</AppButton>
                <AppLoadingButton loading={loading} onClick={handleConfirm} autoFocus>
                    Confirm
                </AppLoadingButton>
            </DialogActions>
        </Dialog>
    )
}