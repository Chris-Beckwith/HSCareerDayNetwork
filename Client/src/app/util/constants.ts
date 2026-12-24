export const EVENT_PHASES = {
    SETUP: 'Setup',
    SURVEYINPROGRESS: 'Survey In Progress',
    SURVEYCLOSED: 'Survey Closed',
    SCHEDULEGENERATED: 'Schedule Generated',
    SCHEDULELOCKED: 'Schedule Locked',
    COMPLETED: 'Completed',
    CANCELLED: 'Cancelled'
}

export const EVENT_PANEL_BUTTON = {
    CAREERS: 'Careers',
    STUDENTS: 'Students',
    VIEW: 'View',
    EDIT: 'Edit'
}

export const DEFAULT_FONT_SIZE = {
    xs: '.8rem', sm: '.9rem', md: '1rem'
}

export const PHONE_NUMBER_TYPE = [
    "Mobile", "Work", "Home", "Other"
]

export enum LicenseType {
    Full,
    SurveyOnly
}

export enum LicenseStatus {
    Unregistered,
    Active,
    Expired,
    Cancelled
}

export enum ContactReason {
    General,
    Support,
    Licensing,
    Feedback,
    Other
}

export const upgradeText = "Upgrade to a Full license to use this feature"