import { Session } from "../../app/models/session"
import { Box, Button, Grid, Typography, useMediaQuery, useTheme } from "@mui/material"
import { Student } from "../../app/models/student"
import { Career } from "../../app/models/career"
import SessionCard from "./SessionCard"
import { CareerEvent } from "../../app/models/event"
import { Classroom } from "../../app/models/classroom"
import { useEffect, useMemo, useState } from "react"
import { Speaker } from "../../app/models/speaker"
import UnplacedStudentList from "./UnplacedStudentList"
import PlacementDialog from "./PlacementDialog"
import SwapDialog from "./components/SwapDialog"
import useSurveys from "../../app/hooks/useSurveys"
import { Survey } from "../../app/models/survey"
import { ScheduleParams } from "../../app/models/scheduleParams"
import { DEFAULT_FONT_SIZE, EVENT_PHASES } from "../../app/util/constants"
import useClassroomPicker from "../../app/hooks/useClassroomPicker"
import agent from "../../app/api/agent"
import { reloadClassrooms } from "../classroom/classroomSlice"
import { reloadEvents } from "../careerEvents/careerEventSlice"
import AppLoadingButton from "../../app/components/AppLoadingButton"
import { useAppDispatch } from "../../app/store/configureStore"
import SessionViewSkeleton from "./components/SessionViewSkeleton"
import AppButton from "../../app/components/AppButton"
import { isScheduleAvailable } from "../../app/util/util"

export interface UnplacedStudent {
    student: Student
    career: Career
    altCareers: Career[]
    period: number
}

interface Props {
    event: CareerEvent
    setShowParamsOverride: React.Dispatch<React.SetStateAction<boolean>>
}

export default function SessionView({ event, setShowParamsOverride }: Props) {
    const { classrooms, status, hasMore, loadMore, classroomParams } = useClassroomPicker(event.school.id)

    const dispatch = useAppDispatch()
    const [loading, setLoading] = useState(false)
    const [loadingSessions, setLoadingSessions] = useState(false)
    const [sessions, setSessions] = useState<Session[]>([])
    const [unplacedStudents, setUnplacedStudents] = useState<UnplacedStudent[]>([])
    const [scheduleParams, setScheduleParams] = useState<ScheduleParams>()
    const [initialSessions, setInitialSessions] = useState<Session[]>([])
    const [refreshKey, setRefreshKey] = useState(0)
    const [showUnplacedStudents, setShowUnplacedStudents] = useState(false)
    const [showPlacementDialog, setShowPlacementDialog] = useState(false)
    const [placementStudent, setPlacementStudent] = useState<UnplacedStudent | undefined>(undefined)
    const [showSwap, setShowSwap] = useState(false)
    const [swapStudent, setSwapStudent] = useState<Student | undefined>(undefined)
    const [swapSurvey, setSwapSurvey] = useState<Survey | undefined>(undefined)
    const { surveys } = useSurveys(event.id)
    const theme = useTheme()
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'))
    const isTablet = useMediaQuery(theme.breakpoints.down('md'))
    
    const periods = Array.from({ length: event.sessionCount }, (_, i) => i + 1)

    //Get Schedule
    useEffect(() => {
        if (isScheduleAvailable(event.eventPhase.phaseName)) {
            setLoadingSessions(true)
            agent.Schedule.getSessionsAndUnplaced(event.id)
                .then(response => {
                    setSessions(response.allSessions)
                    setUnplacedStudents(response.unplacedStudents)
                    setInitialSessions(response.allSessions)
                })
                .catch(error => console.log(error))
                .finally(() => {
                    reloadClassrooms()
                    setLoadingSessions(false)
                })
            agent.Event.getScheduleParams(event.id)
                .then(response => {
                    setScheduleParams(response)
                })
        }
    }, [event.eventPhase.phaseName, event.id])

    const canEditSchedule = event.eventPhase.phaseName === EVENT_PHASES.SCHEDULEGENERATED
    
    const hasScheduleChanged = sessions.some((session, index) => {
        const initial = initialSessions[index]

        return (
            session.classroom?.id !== initial.classroom?.id ||
            session.period !== initial.period ||
            session.subject !== initial.subject ||
            session.speakers.map(s => s.id).join(",") !== initial.speakers.map(s => s.id).join(",") ||
            session.students.map(s => s.id).join(",") !== initial.students.map(s => s.id).join(",")
        )
    })

    async function SaveSchedule() {
        setLoading(true)

        const updateParams = {
            eventId: event.id,
            sessions: sessions
        }
        await agent.Schedule.updateSessions(updateParams)
            .catch(error => console.log(error))
            .finally(() => {
                dispatch(reloadEvents())
                setInitialSessions(sessions)
                setLoading(false)
            })
    }
    
    const triggerRefresh = () => {
        setRefreshKey((prev: number) => prev + 1)
    }

    const availableClassrooms = useMemo(() => {
        return periods.reduce((acc, p) => {
            acc[p] = classrooms.filter(
                classroom => !sessions.some(s => s.period === p && s.classroom?.id === classroom.id)
            )

            return acc
        }, {} as Record<number, Classroom[]>)
    },[classrooms, periods, sessions])
    
    const availableSpeakers = useMemo(() => {
        return periods.reduce((acc, p) => {
            acc[p] = event.speakers.filter(
                speaker => !sessions.some(s => 
                    s.period === p && s.speakers.some(sp => sp.id === speaker.id))
            )

            return acc
        }, {} as Record<number, Speaker[]>)
    },[event.speakers, periods, sessions])

    useEffect(() => {
        for (const p of periods) {
            const rooms = availableClassrooms[p]

            if (rooms.length < 10 && hasMore)
                loadMore()
        }
    },[availableClassrooms, hasMore, loadMore, periods])

    const updateClassroom = (session: Session, classroom: Classroom | undefined, propagate: boolean) => {
        setSessions(prev => prev.map(s => {
            if (s.id === session.id)
                return {...s, classroom}

            if (propagate && s.subject.id === session.subject.id && s.period !== session.period) {
                const isClassroomOpen = !prev.some(s2 => s2.period === s.period && s2.classroom?.id === classroom?.id)
                if (isClassroomOpen) 
                    return {...s, classroom}
            }

            return s
        }))
    }

    const updateSpeakers = (session: Session, speakers: Speaker[], propagate: boolean) =>  {
        setSessions(prev => prev.map(s => {
            if (s.id === session.id)
                return {...s, speakers}
            
            if (propagate && s.subject.id === session.subject.id && s.period !== session.period && s.speakers.length === 0)
                return {...s, speakers}

            return s
        }))
    }

    const onPlace = (placeSession: Session | undefined) => {
        if (placementStudent && placeSession) {
            setSessions(prev => prev.map(session => session.id === placeSession.id
                ? {...session, students: [...session.students, placementStudent.student]}
                : session
            ))

            setUnplacedStudents(prev => prev.filter(u => !(
                u.student.id === placementStudent.student.id &&
                u.career.id === placementStudent.career.id &&
                u.period === placementStudent.period
            )))
        }
    }

    const swapStudentSchedule = (studentSessions: Session[], selectedSessions: Session[], altCareers: Career[] | undefined) => {
        if (swapStudent) {
            const selectedIds = new Set(selectedSessions.map(s => s.id))
            const studentSessionIds = new Set(studentSessions.map(s => s.id))

            // Update sessions
            setSessions(prev => prev.map(session => {
                if (!studentSessionIds.has(session.id) && !selectedIds.has(session.id))
                    return session

                const isSelected = selectedIds.has(session.id)

                if (isSelected) {
                    const isAdded = session.students.some(st => st.id === swapStudent.id)

                    return isAdded ? session : {
                        ...session,
                        students: [...session.students, swapStudent]
                    }
                }

                return {
                    ...session,
                    students: session.students.filter(st => st.id !== swapStudent.id)
                }
            }))

            setUnplacedStudents(prev => {
                // Remove entries for this student that have been placed
                const updated = prev.filter(u =>
                    u.student.id !== swapStudent.id ||
                    !selectedSessions.some(s => s.period === u.period)
                )

                // Find previously placed sessions that have been removed
                const removedSessions = studentSessions.filter(s =>
                    !selectedIds.has(s.id) &&
                    !selectedSessions.some(sel => sel.period === s.period)
                )

                // Add entries for newly unplaced sessions
                removedSessions.forEach(s => {
                    // Remove any existing entry for this student and period
                    const filtered = updated.filter(u =>
                        u.student.id !== swapStudent.id || u.period !== s.period
                    )

                    updated.splice(0, updated.length, ...filtered)

                    updated.push({
                        student: swapStudent,
                        career: s.subject,
                        altCareers: altCareers ?? [],
                        period: s.period
                    })
                })

                return updated
            })
        }
    }

    const setPlaceStudent = (unplacedStudent: UnplacedStudent) => {
        setPlacementStudent(unplacedStudent)
        setShowPlacementDialog(true)
    }

    const handleClosePlacement = () => {
        setShowPlacementDialog(false)
        setPlacementStudent(undefined)
    }

    const onSwapStudent = (student: Student) => {
        setSwapStudent(student)
        setSwapSurvey(surveys.find(s => s.studentId === student.id))
        setShowSwap(true)
    }

    const handleCloseSwap = () => {
        setShowSwap(false)
        setSwapSurvey(undefined)
        setSwapStudent(undefined)
    }

    return (
        <Grid container item xs={12}>
            <Grid container item xs={12} sx={{ alignItems: 'flex-end', justifyContent: 'flex-end', pb: 1 }}>
                <AppLoadingButton loading={loading} variant="contained" disabled={!hasScheduleChanged} onClick={SaveSchedule}>
                    Save Schedule
                </AppLoadingButton>
            </Grid>
            <Grid item xs={12} sx={{ display: 'flex', justifyContent: 'center' }}>
                <Typography variant={isTablet ? isMobile ? "h6" : "h5" : "h4"} sx={{ textAlign: 'center', mb: 2 }}>{event.name} - Session View</Typography>
            </Grid>

            {loadingSessions ? <SessionViewSkeleton />
            : <>
                <Grid item xs={8} mb={1} fontSize=".9rem" sx={{ display: 'flex', alignItems: 'flex-start' }}>
                    <Grid sx={{ flexShrink: 0 }}>
                        <Grid item xs={12} sx={{ display: 'flex', justifyContent: 'flex-start' }}>
                            <Typography variant="body1" color="primary" sx={{ ml: '3px', pr: '3px', fontSize: '.9rem' }}>Min Class Size:</Typography>
                            <Typography color="primary" sx={{ minWidth: 30, textAlign: 'center', fontSize: '.9rem' }}>{scheduleParams?.minClassSize?.toLocaleString() ?? ""}</Typography>
                        </Grid>
                        <Grid item xs={12} sx={{ display: 'flex', justifyContent: 'flex-start' }}>
                            <Typography variant="body1" color="primary" sx={{ pr: '3px', fontSize: '.9rem' }}>Max Class Size:</Typography>
                            <Typography color="primary" sx={{ minWidth: 30, textAlign: 'center', fontSize: '.9rem' }}>{scheduleParams?.maxClassSize?.toLocaleString() ?? ""}</Typography>
                        </Grid>
                    </Grid>
                    <Grid item xs={12} display='flex' justifyContent='left' ml={2}>
                        <AppButton variant="contained" disabled={!canEditSchedule} onClick={() => setShowParamsOverride(true)}>
                            Edit Parameters
                        </AppButton>
                    </Grid>
                </Grid>
                <Grid item xs={4} sx={{ display: 'flex', justifyContent: 'flex-end'}}>
                    <Box display="flex" flexDirection="column" alignItems="flex-end" sx={{ mb: 2 }}>
                        <Button onClick={() => setShowUnplacedStudents(true)}
                            sx={{ fontSize: '0.74rem' }} variant="outlined"
                            >
                            Unplaced Students: {unplacedStudents.length}
                        </Button>
                    </Box>
                </Grid>

                <Grid container item xs={12} spacing={2} key={refreshKey} sx={{ overflowX: 'auto', width: '100%' }}>
                    <Grid container item xs={12} spacing={2} sx={{ minWidth: '860px' }}>
                        {periods.map(p => (
                            <Grid key={p} item xs={Math.floor(12/periods.length)}>
                                <Typography variant="body1" fontSize={DEFAULT_FONT_SIZE}>
                                    Session {p} {isTablet && <br />} (Classes: {sessions.filter(s => s.period === p).length} - Students: {sessions.filter(s => s.period === p).reduce((total, s) => total + s.students.length, 0)})
                                </Typography>
                                <Grid item>
                                    {sessions.filter(s => s.period === p)
                                        .sort((a, b) => a.subject.category.localeCompare(b.subject.category))
                                        .sort((a, b) => a.subject.courseId - b.subject.courseId)
                                        .map((session, index) => {
                                            return (
                                                <Grid item key={index} sx={{ my: 2 }}>
                                                    <SessionCard session={session} classroomParams={classroomParams}
                                                        availableClassrooms={availableClassrooms[p]} updateClassroom={updateClassroom}
                                                        availableSpeakers={availableSpeakers[p]} updateSpeakers={updateSpeakers} 
                                                        triggerRefresh={triggerRefresh} onSwapStudent={onSwapStudent} 
                                                        status={status} hasMore={hasMore} loadMore={loadMore} canEditSchedule={canEditSchedule}
                                                    />
                                                </Grid>
                                            )
                                        })}
                                </Grid>
                            </Grid>
                        ))}
                    </Grid>
                </Grid>
            </>
            }


            <UnplacedStudentList unplacedStudents={unplacedStudents} placeStudent={setPlaceStudent}
                open={showUnplacedStudents} handleClose={() => setShowUnplacedStudents(false)} />
            <PlacementDialog placementStudent={placementStudent} sessions={sessions} scheduleParams={scheduleParams}
                open={showPlacementDialog} onPlace={onPlace} handleClose={handleClosePlacement} />
            <SwapDialog swapStudent={swapStudent} swapSurvey={swapSurvey} sessions={sessions} swapStudentSchedule={swapStudentSchedule}
                scheduleParams={scheduleParams} open={showSwap} handleClose={handleCloseSwap} />
        </Grid>
    )
}
