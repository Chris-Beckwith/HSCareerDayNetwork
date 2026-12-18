import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Paper, Tooltip, Typography } from "@mui/material";
import { Student } from "../../../app/models/student";
import { Session } from "../../../app/models/session";
import { DEFAULT_FONT_SIZE } from "../../../app/util/constants";

interface Props {
    open: boolean
    handleClose: () => void
    student: Student | undefined
    selectedSessions: Session[]
    handleSave: () => void
}

export default function ConfirmSwap({ open, handleClose, student, selectedSessions, handleSave }: Props) {
    return (
        <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth={true}>
            <DialogTitle>Confirm New Sessions for {student?.lastFirstName}</DialogTitle>

            <DialogContent>
                <Typography>Selected Sessions:</Typography>
                <Box display="flex" gap={1} alignItems="flex-start">
                    {selectedSessions.sort((a,b) => a.period - b.period).map(s =>
                        <Box key={s.id} sx={{ flex: 1, cursor: 'default' }}>
                            <Paper elevation={8} sx={{ m: 1, p: 1, width: '100%', position: 'relative'}}>
                                <Typography variant="subtitle2" sx={{ position: 'absolute', top: 1, left: 4 }}>{s.period}</Typography>
                                <Box sx={{ pl: 1 }}>
                                    <Tooltip title={s.subject.name}>
                                        <Typography sx={{ 
                                            color: 'primary.main', width: 160,
                                            whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'
                                        }}>
                                                <strong>{s.subject.name}</strong>
                                        </Typography>
                                    </Tooltip>
                                    <Typography fontSize={DEFAULT_FONT_SIZE}>Students #: {s.students.length}</Typography>
                                </Box>
                            </Paper>
                        </Box>
                    )}
                </Box>
            </DialogContent>

            <DialogActions>
                <Button onClick={handleSave}>Confirm</Button>
                <Button onClick={handleClose}>Cancel</Button>
            </DialogActions>

        </Dialog>
    )
}