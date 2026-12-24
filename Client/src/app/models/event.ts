import { Career } from "./career"
import { School } from "./school"
import { Speaker } from "./speaker"

export interface CareerEvent {
    id: number
    school: School
    eventDate: string
    name: string
    description: string
    surveyCompletePercent: number
    eventPhase: EventPhase
    sessionCount: number
    alternateChoices: number
    speakers: Speaker[]
    careers: Career[]
    guid: string
    qrCodeUrl: string
    isDeleted: boolean
  }

  export interface SurveyEvent {
    id: number
    school: School
    eventDate: string
    name: string
    description: string
    surveyCompletePercent: number
    eventPhase: EventPhase
    sessionCount: number
    alternateChoices: number
    careers: Career[]
    guid: string
    qeCodeUrl: string
    isDeleted: boolean
  }
  
  export interface EventPhase {
    id: number
    phaseName: string
  }

  export interface EventParams {
    orderBy: string
    searchTerm?: string
    eventPhases: string[]
    surveyComplete: string
    includeDeleted: boolean
    pageNumber: number
    pageSize: number
  }

  export interface EventParamsPageOnly {
    pageNumber: number
    pageSize: number
  }

  export interface CareerEventParams {
    id: number
    schoolId: number
    eventDate: string
    name: string
    description: string
    surveyCompletePercent: number
    eventPhase: EventPhase
    sessionCount: number
    alternateChoices: number
    speakerIds: number[]
    careerIds: number[]
  }