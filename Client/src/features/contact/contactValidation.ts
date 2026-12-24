import * as yup from 'yup'
import { emailRegex } from '../../app/util/validation'

export const contactValidationSchema = yup.object({
    name: yup.string().max(100, 'Name cannot exceed 100 characters').optional(),
    email: yup.string().required('Email is required').matches(emailRegex, 'Please enter a valid email'),
    reason: yup.number().typeError('Please select a reason for contacting us')
        .required('Please select a reason for contacting us'),
    description: yup.string().trim().required('Description is required')
        .min(10, 'Please provide a little more detail')
        .max(3000, 'Message cannot exceed 3000 characters')
})