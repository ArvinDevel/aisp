import { object, string, array, boolean } from 'yup';

export const createSessionSchema = object({
  student_id: string().required('student_id is required'),
  variant_id: string().required('variantId is required'),
  task_id: string().optional(),
});

export const someOtherSchema = object({
  test: string().optional(),
});

export const sendMessageSchema = object({
  message: string().required('Message is required'),
  message_type: string().optional(),
});

export const submitExamSchema = object({
  exam_types: array(string()).required('Exam types are required'),
  reasoning: string().required('Reasoning is required'),
});

export const submitDiagnosisSchema = object({
  primary_diagnosis: string().required('Primary diagnosis is required'),
  differential_diagnoses: array(string()).optional(),
  reasoning: string().required('Reasoning is required'),
});

export const submitPlanSchema = object({
  medications: array(string()).optional(),
  lifestyle_guidance: array(string()).optional(),
  patient_education: string().optional(),
  followup: object({
    schedule: string().optional(),
    monitoring: string().optional(),
  }).optional(),
});

export const endSessionSchema = object({
  end_type: string().optional(),
  student_feedback: string().optional(),
});