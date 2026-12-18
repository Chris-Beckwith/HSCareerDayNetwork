import { Box, Typography, Grid, Paper, Divider, Switch, useTheme, useMediaQuery } from "@mui/material";
import useSurveys from "../../app/hooks/useSurveys";
import { CareerEvent } from "../../app/models/event";
import { useMemo, useState } from "react";
import SurveyResultLineItem from "./SurveyResultLineItem";
import SurveyStudentLineItem from "./SurveyStudentLineItem";
import { downloadExcel } from "../../app/util/util";
import agent from "../../app/api/agent";
import { Survey } from "../../app/models/survey";
import EditSurvey from "./EditSurvey";
import AppButton from "../../app/components/AppButton";
import AppLoadingButton from "../../app/components/AppLoadingButton";
import AppBackButton from "../../app/components/AppBackButton";
import LoadingComponent from "../../app/components/LoadingComponent";

interface Props {
    event: CareerEvent
    back: () => void
    schoolUser?: boolean
}

/**
 * Component to display the survey results as a graph of totals and individual.
 */
export default function SurveyResults({ event, back, schoolUser }: Props) {
    const { surveys, status } = useSurveys(event.id)
    const [loading, setLoading] = useState(false)
    const [sortOption, setSortOption] = useState(false)
    const [viewOption, setViewOption] = useState(false)
    const [showAlternate, setShowAlternate] = useState(false)
    const [includeAlternate, setIncludeAlternate] = useState(false)
    const [editSurvey, setEditSurvey] = useState<Survey | null>(null)
    const isEditing = Boolean(editSurvey)
    const theme = useTheme()
    const darkMode = theme.palette.mode === 'dark'
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'))
    const isTablet = useMediaQuery(theme.breakpoints.down('md'))

    const { primaryCounts, alternateCounts } = useMemo(() => {
        const primary = event.careers.map(career => ({
            name: career.name,
            category: career.category,
            courseId: career.courseId,
            value: 0
        }))

        const alternate = event.careers.map(career => ({
            name: career.name,
            category: career.category,
            courseId: career.courseId,
            value: 0
        }))

        surveys.forEach(survey => {
            survey.primaryCareers.forEach(selectedCareer => {
                const career = primary.find(c => c.name === selectedCareer.name)
                if (career) career.value++
            })

            survey.alternateCareers.forEach(selectedCareer => {
                const career = alternate.find(c => c.name === selectedCareer.name)
                if (career) career.value++
            })
        })

        return {
            primaryCounts: primary,
            alternateCounts: alternate
        }
    }, [event.careers, surveys])

    const handleSortOption = (event: React.ChangeEvent<HTMLInputElement>) => {
        setSortOption(event.target.checked)
    }

    const handleExport = async () => {
        setLoading(true)
        const params = new URLSearchParams()
        params.append('eventId', event.id.toString())
        params.append('sortOption', sortOption.toString())
        params.append('viewOption', viewOption.toString())
        params.append('includeAlternate', includeAlternate.toString())
        params.append('showAlternate', showAlternate.toString())

        agent.Survey.export(params)
            .then(response => downloadExcel(response))
            .catch(error => console.log(error))
            .finally(() => setLoading(false))
    }

    //Max Values
    let maxValue = Math.max(...primaryCounts.map(c => c.value))
    if (maxValue === 0) maxValue = 1
    let currentCategory = ''

    return (
        <Grid container>

            <Grid container item xs={12} display='flex' justifyContent='center' position='relative' alignItems='center'>
                {schoolUser ?
                    <AppButton sx={{ position: 'absolute', left: 10, top: 10 }} variant="contained" color="inherit" onClick={back}>
                        View Students
                    </AppButton>
                :
                    <AppBackButton onClick={back}  />
                }
                <Typography variant={isTablet ? isMobile ? "h5" : "h4" : "h3"} textAlign='center' flexGrow={1} maxWidth='86%'>
                    {event.name}
                </Typography>
            </Grid>
            <Grid item xs={12}>
                <Typography variant={isTablet ? isMobile ? "h6" : "h5" : "h4"} textAlign='center'>Survey Results</Typography>
            </Grid>

            <Grid container item xs={12} sx={{ display: 'flex', justifyContent: 'space-between', mt: 2 }}>
                <Grid item xs={3} sm={4} sx={{ display: 'flex', justifyContent: 'flex-start' }}></Grid>
                <Grid item xs={6} sm={4} sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', border: '2px solid', borderColor: 'divider', borderRadius: '8px', overflow: 'hidden' }}>
                        <AppButton onClick={() => { if (viewOption) setViewOption(prev => !prev) }}
                            sx={{
                                bgcolor: viewOption ? 
                                    (darkMode ? 'background.paper' : 'action.hover') 
                                    : (darkMode ? 'divider' : 'background.paper'),
                                width: '120px', borderRadius: '4px 0 0 4px',
                                transition: 'background-color 0.3s',
                                '&:hover': {
                                    cursor: viewOption ? 'pointer' : 'default',
                                    bgcolor: viewOption ?
                                        'action.disabled'
                                        : (darkMode ? 'action.hover' : 'background.paper')
                                }
                            }}
                        >
                            Categories
                        </AppButton>
                        <AppButton onClick={() => { if (!viewOption) setViewOption(prev => !prev) }}
                            sx={{
                                bgcolor: viewOption ? (darkMode ? 'divider' : 'background.paper')
                                    : (darkMode ? 'background.paper' : 'action.hover'),
                                width: '120px', borderRadius: '0 4px 4px 0',
                                transition: 'background-color 0.3s',
                                '&:hover': {
                                    cursor: viewOption ? 'default' : 'pointer',
                                    bgcolor: viewOption ? 
                                        (darkMode ? 'action.hover' : 'background.paper')
                                        : 'action.disabled'
                                }
                            }}
                        >
                            Students
                        </AppButton>
                    </Box>
                </Grid>
                <Grid item xs={3} sm={4} sx={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', pr: 2 }}>
                    <AppLoadingButton loading={loading} variant="contained" onClick={handleExport}>
                        Export
                    </AppLoadingButton>
                </Grid>
            </Grid>

            <Grid item xs={12}>
                {status != 'idle' ?
                    <LoadingComponent message="Loading Survey Results..." />
                    : <>
                        {!isEditing && (
                            viewOption ? (
                                <Paper sx={{ px: { xs: 0.5, md: 2 }, mx: { xs: 0, md: 2 }, py: 1, my: 2 }}>
                                    <Grid container item xs={12}>
                                        <Grid container item xs={5} sm={4} alignItems="center">
                                            <Switch onChange={(e) => setShowAlternate(e.target.checked)} color="default" size={isMobile ? "small" : "medium"} />
                                            <Typography sx={{ fontSize: { xs: '.9rem', md: '1rem', } }}>{showAlternate ? "Show Primary" : "Show Alternate"}</Typography>
                                        </Grid>
                                        <Grid container item xs={5} sm={4} justifyContent="center">
                                            <Typography variant="h6">{showAlternate ? "Alternate Choices" : "Primary Choices"}</Typography>
                                        </Grid>
                                        <Grid item xs={2} sm={4}></Grid>
                                    </Grid>
                                    {surveys.sort((a: any,b: any) => a.student.lastFirstName.localeCompare(b.student.lastFirstName)).map((item: any) => (
                                        <Box key={item.id}>
                                            <SurveyStudentLineItem item={item} showAlternate={showAlternate} onEdit={() => setEditSurvey(item)} schoolUser={schoolUser} />
                                        </Box>
                                    ))}
                                </Paper>
                            ) : (
                                <Paper sx={{ px: { xs: 0.5, md: 2 }, mx: { xs: 0, md: 2 }, py: 0, my: 2 }}>
                                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-start', height: '100%' }}>
                                            <Switch onChange={handleSortOption} color="default" size={isMobile ? "small" : "medium"} />
                                            <Typography sx={{ fontSize: { xs: '.9rem', md: '1rem', } }}>{sortOption ? "Sort by Category" : "Sort by Value"}</Typography>
                                            <Switch onChange={(e) => setIncludeAlternate(e.target.checked)} color="default" size={isMobile ? "small" : "medium"} />
                                            <Typography sx={{ fontSize: { xs: '.9rem', md: '1rem', } }}>{includeAlternate ? "Exclude Alternate" : "Include Alternate"}</Typography>
                                        </Box>
                                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
                                            <Typography sx={{ fontSize: { xs: '.9rem', md: '1rem', } }}>
                                                Total Surveys: {surveys.length} || Complete: {event.surveyCompletePercent}%
                                            </Typography>
                                        </Box>
                                    </Box>
                                    {sortOption ? (
                                        primaryCounts.sort((c, d) => d.value - c.value).map((item, index) => {
                                            const altItem = includeAlternate && alternateCounts.find(c => c.name === item.name)
                                            return (
                                                <Box key={item.courseId}>
                                                    <SurveyResultLineItem item={item} maxValue={maxValue} altItem={altItem} />
                                                    {index !== primaryCounts.length - 1 &&
                                                        <Divider sx={{ mb: 0.5 }} />
                                                    }
                                                </Box>
                                            )
                                        })
                                    ) : (
                                        primaryCounts.sort((a, b) => {
                                            const categoryComparison = a.category.localeCompare(b.category);
                                            if (categoryComparison !== 0) return categoryComparison;

                                            return a.courseId - b.courseId;
                                        }).map(item => {
                                            const showCategory = item.category !== currentCategory
                                            const isFirst = currentCategory === ''
                                            if (showCategory) currentCategory = item.category
                                            const altItem = includeAlternate && alternateCounts.find(c => c.name === item.name)

                                            return (
                                                <Box key={item.courseId}>
                                                    {showCategory &&
                                                        <Divider sx={{ mb: 0.5, mt: isFirst ? 0 : 1 }} textAlign="left">
                                                            <Typography variant="body2" sx={{ color: "gray" }}>
                                                                {item.category}
                                                            </Typography>
                                                        </Divider>
                                                    }
                                                    <SurveyResultLineItem item={item} maxValue={maxValue} altItem={altItem} />
                                                </Box>
                                            )
                                        })
                                    )}
                                </Paper>
                            )
                        )}
                    </>
                }
            </Grid>

            {editSurvey && (
                <EditSurvey open={true} survey={editSurvey} event={event} handleClose={() => setEditSurvey(null)} />
            )}

        </Grid>
    )
}