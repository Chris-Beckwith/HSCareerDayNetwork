import { yupResolver } from "@hookform/resolvers/yup";
import { useEffect, useMemo, useState } from "react";
import { useForm, FieldValues, Controller, ControllerRenderProps } from "react-hook-form";
import agent from "../../app/api/agent";
import { CareerEvent } from "../../app/models/event";
import { useAppDispatch } from "../../app/store/configureStore";
import { reloadEvents } from "./careerEventSlice";
import { eventValidationSchema } from "./eventValidation";
import { FormControl, FormHelperText, Grid, InputLabel, MenuItem, Paper, Select, SelectChangeEvent, Typography, useMediaQuery, useTheme } from "@mui/material";
import dayjs, { Dayjs } from 'dayjs';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { LocalizationProvider } from "@mui/x-date-pickers";
import AppTextInput from "../../app/components/AppTextInput";
import { handleScrollLoading, normalizeNewline } from "../../app/util/util";
import AppLoadingButton from "../../app/components/AppLoadingButton";
import AppButton from "../../app/components/AppButton";
import AppBackButton from "../../app/components/AppBackButton";
import AppSelectList from "../../app/components/AppSelectList";
import { DEFAULT_FONT_SIZE } from "../../app/util/constants";
import useSchoolPicker from "../../app/hooks/useSchoolPicker";
import { Speaker } from "../../app/models/speaker";
import { Career } from "../../app/models/career";

interface Props {
    selectedEvent?: CareerEvent
    cancelEdit: () => void
    saveEdit: () => void
}

/**
 * Form component to add a new Event.
 */
export default function CareerEventForm({ selectedEvent, cancelEdit, saveEdit }: Props) {
    const dispatch = useAppDispatch()
    const { schools, status, hasMore, loadMore } = useSchoolPicker()
    const [date, setDate] = useState<Dayjs | null>(null)
    const [prevSchool, setPrevSchool] = useState<number>()
    const { control, reset, handleSubmit, formState: { isDirty, isSubmitting, errors }, setValue, watch } = useForm({
        resolver: yupResolver<any>(eventValidationSchema),
        defaultValues: {
            sessionCount: 3,
            alternateChoices: 2
        }
    })
    const eventName = watch("name")
    const theme = useTheme()
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'))
    const isTablet = useMediaQuery(theme.breakpoints.down('md'))
    const sessionCount = watch("sessionCount")
    const alternateCount = watch("alternateChoices")

    const SESSION_COUNTS = useMemo(() =>
        [1,2,3,4,5,6,7,8].map(num => ({
            value: num,
            label: num
        }))
    , [])

    useEffect(() => {
        if (selectedEvent && !isDirty && status === 'idle') {
            setPrevSchool(selectedEvent.school.id)
            setDate(dayjs(selectedEvent.eventDate))
            const sanitizedEvent = {
                ...selectedEvent,
                schoolId: selectedEvent.school.id,
                description: normalizeNewline(selectedEvent.description)
            }
            reset({
                ...sanitizedEvent,
                eventDate: dayjs(selectedEvent.eventDate).toDate()
            })
        }
    }, [selectedEvent, reset, isDirty, status, setDate])

    const alternateChoices = useMemo(() => {
        return sessionCount === '' ? SESSION_COUNTS
            : SESSION_COUNTS.filter(num => num.value < sessionCount)
    }, [SESSION_COUNTS, sessionCount])

    useEffect(() => {
        if (sessionCount <= alternateCount)
            setValue("alternateChoices", sessionCount - 1)
    }, [alternateCount, sessionCount, setValue])

    async function handleAddEvent(data: FieldValues) {
        data.eventDate = dayjs(data.eventDate).toISOString()
        try {
            if (selectedEvent) {
                const { speakers, careers, ...eventProperties } = data

                const updateCareerEvent = {
                    ...eventProperties,
                    speakerIds: speakers.map((s: Speaker) => s.id),
                    careerIds: careers.map((c: Career) => c.id)
                }
                await agent.Event.update(updateCareerEvent)
            }
            else 
                await agent.Event.create(data)
            dispatch(reloadEvents())
            saveEdit()
        } catch (error) {
            console.log(error)
        }
    }

    const handleSchoolChange = (event: SelectChangeEvent<any>, field: ControllerRenderProps<any, "schoolId">) => {
        const selectedSchool = schools.find(s => s.id === event.target.value)
        if (prevSchool !== undefined && prevSchool !== event.target.value) {
            const prevSchoolName = schools.find(s => s.id === prevSchool)?.name
            if (eventName === prevSchoolName || eventName === "") {
                setValue('name', selectedSchool?.name)
            }
        } else if (prevSchool === undefined && eventName === "") {
            setValue('name', selectedSchool?.name)
        }
        setPrevSchool(event.target.value)
        field.onChange(event.target.value)
    }

    return (
        <>
            <Paper variant="outlined" sx={{ my: { xs: 3, md: 6 }, p: { xs: 2, md: 3 } }}>
                <Grid container sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
                    <AppBackButton onClick={cancelEdit} sx={{ left: isMobile ? 4 : 24 }} />
                    <Typography align="center" variant={isTablet ? isMobile ? "h5" : "h4" : "h3"}>{selectedEvent ? "Edit Event" : "Add New Event"}</Typography>
                </Grid>
                <form onSubmit={handleSubmit(handleAddEvent)}>
                    <Grid container justifyContent='center' sx={{mt: 2}}>
                        <Grid container item xs={12} sm={11} md={9} spacing={2}>
                            <Grid item xs={6} alignItems="center">
                                <FormControl fullWidth error={!!errors.schoolId} size={isMobile ? "small" : "medium"}>
                                    <InputLabel id="school-helper-label" 
                                        sx={isMobile ? 
                                            {
                                                transform: 'translate(14px, 6px) scale(1)',
                                                '&.MuiInputLabel-shrink': {
                                                    transform: 'translate(14px, -9px) scale(0.75)',
                                                }
                                            } : {}}
                                    >
                                        School
                                    </InputLabel>
                                    <Controller
                                        name="schoolId"
                                        control={control}
                                        render={({ field }) => (
                                            <Select
                                                {...field}
                                                label="School"
                                                value={field.value || ""}
                                                MenuProps={{
                                                    slotProps: {
                                                        paper: { 
                                                            sx: { maxHeight: 300 },
                                                            onScroll: (e) => handleScrollLoading(e, hasMore, status, loadMore)
                                                        }
                                                    }
                                                }}
                                                onChange={(event) => handleSchoolChange(event, field)}
                                                sx={{
                                                    '& .MuiOutlinedInput-input': {
                                                        fontSize: DEFAULT_FONT_SIZE,
                                                    },
                                                    '& .MuiSelect-select': {
                                                        paddingTop: isTablet ? isMobile ? '6.2px' : '15.35px' : '16.5px',
                                                        paddingBottom: isTablet ? isMobile ? '6.2px' : '15.35px' : '16.5px'
                                                    }
                                                }}
                                            >
                                                {schools?.map((school) => (
                                                    <MenuItem key={school.id} value={school.id}>{school.name}</MenuItem>
                                                ))}
                                                
                                                {status !== 'idle' && (
                                                    <MenuItem disabled>
                                                        Loading Events..
                                                    </MenuItem>
                                                )}
                                            </Select>
                                        )}
                                    />
                                    <FormHelperText>{errors.schoolId?.message?.toString()}</FormHelperText>
                                </FormControl>
                            </Grid>
                            <Grid item xs={6}>
                                <AppTextInput control={control} label="Name" name="name"/>
                            </Grid>
                            
                            <Grid item xs={6} alignSelf='center'>
                                <Grid container item xs={12} justifyContent='center' display='flex'>
                                    <FormControl error={!!errors.eventDate}>
                                        <LocalizationProvider dateAdapter={AdapterDayjs}>
                                            <Controller
                                                name="eventDate"
                                                control={control}
                                                render={({ field }) => (
                                                    <DatePicker label="Event Date"
                                                        {...field}
                                                        slotProps={{
                                                            textField: {
                                                                size: isMobile ? 'small' : 'medium',
                                                                error: !!errors.eventDate
                                                            }
                                                        }}
                                                        value={date}
                                                        onChange={(newDate) => field.onChange(newDate?.toDate())}
                                                    />
                                                )}
                                            />
                                        </LocalizationProvider>
                                        <FormHelperText>{errors.eventDate?.message?.toString()}</FormHelperText>
                                    </FormControl>
                                </Grid>
                                <Grid container item xs={12} mt={2} columnSpacing={1}>
                                    <Grid item xs={6}>
                                        <AppSelectList control={control} name="sessionCount" label="Sessions" items={SESSION_COUNTS}
                                            disabled={selectedEvent && selectedEvent.eventPhase.phaseName !== 'Setup'}
                                            tooltip="Number of sessions/periods for event" />
                                    </Grid>
                                    <Grid item xs={6}>
                                        <AppSelectList control={control} name="alternateChoices" label="Alternates" items={alternateChoices}
                                            disabled={selectedEvent && selectedEvent.eventPhase.phaseName !== 'Setup'}
                                            tooltip="Number of alternate selections allowed" />
                                    </Grid>
                                </Grid>
                            </Grid>
                            <Grid item xs={6}>
                                <AppTextInput control={control} label="Description" name="description" multiline rows={6}/>
                            </Grid>

                            <Grid container item justifyContent='center'>
                                <Grid item xs={6}>
                                    <AppButton onClick={cancelEdit} variant="contained" color="inherit">Cancel</AppButton>
                                </Grid>
                                <Grid item xs={6} display="flex" justifyContent="flex-end">
                                    <AppLoadingButton
                                        loading={isSubmitting}
                                        variant="contained"
                                        type="submit"
                                        color="success"
                                        disabled={!isDirty}
                                    >
                                        {selectedEvent ? "Save Event" : "Add Event"}
                                    </AppLoadingButton>
                                </Grid>
                            </Grid>
                        </Grid>
                    </Grid>
                </form>
            </Paper>
        </>
    )
}