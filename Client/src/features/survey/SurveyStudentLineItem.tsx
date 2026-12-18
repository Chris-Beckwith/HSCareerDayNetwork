import { Box, IconButton, Tooltip, Typography } from "@mui/material";
import { Survey } from "../../app/models/survey";
import { Edit } from "@mui/icons-material";

interface Props {
    item: Survey
    showAlternate: boolean
    onEdit: () => void
    schoolUser?: boolean
}

/**
 * Component to display a single student's survey results.
 */
export default function SurveyStudentLineItem({ item, showAlternate, onEdit, schoolUser }: Props) {
    return (
        <Box display="flex" alignItems="center" 
            sx={{ 
                my: 0.5, py: 0.2, pl: 0.7,
                cursor: 'default',
                '&:hover': { bgcolor: 'primary.light', color: 'primary.contrastText' }
            }}
        >
            <Box sx={{ width: { xs: '40%', sm: '30%' }, flexShrink: 0 }}>
                <Typography variant="body2" sx={{ fontSize: { xs: '.775rem', sm: '.825rem', md: '.875rem' } }}>
                    {!schoolUser &&
                        <IconButton sx={{ p: 0, mr: { xs: 0, sm: 1 }, width: 'fit-content', '&:hover': { color: 'secondary.main' } }}
                            onClick={onEdit}
                        >
                            <Edit fontSize="small" color="primary" />
                        </IconButton>
                    }
                    {item.student.lastFirstName}
                </Typography>
            </Box>

            {(showAlternate ? item.alternateCareers : item.primaryCareers).map((career, index) => (
                <Box key={index} sx={{ flex: 1, minWidth: 0, px: 0.5 }}>
                    <Tooltip title={career.name}>
                        <Typography variant="subtitle2" noWrap sx={{ fontSize: '0.7em' }}>
                            {career.courseId}-{career.name}
                        </Typography>
                    </Tooltip>
                </Box>
            ))}
        </Box>
    )
}