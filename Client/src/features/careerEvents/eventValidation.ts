import * as yup from 'yup';

export const eventValidationSchema = yup.object({
    name: yup.string().notRequired(),
    schoolId: yup.number().required('A school is required'),
    eventDate: yup.date().required('Event date is required').nullable(),
    sessionCount: yup.number().typeError('Session count is required').required('Session count is required'),
    alternateChoices: yup.number().typeError('Alternate selections is required').required('Alternate selections is required'),
    description: yup.string().notRequired()
})