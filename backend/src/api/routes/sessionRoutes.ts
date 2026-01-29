import { Router, Request, Response, NextFunction } from 'express';
import sessionController from '../controllers/sessionController';
import { authenticate } from '../middleware/auth';
// Temporarily disabled validation for testing
// import { validateBody } from '../middleware/validate';
// import {
//   createSessionSchema,
//   sendMessageSchema,
//   submitExamSchema,
//   submitDiagnosisSchema,
//   submitPlanSchema,
//   endSessionSchema,
// } from '../schemas/sessionSchemas';

const router = Router();

/**
 * @route   POST /api/v1/training/sessions
 * @desc    Create a new training session
 * @access  Private (Student)
 */
router.post(
  '/sessions',
  authenticate,
  // validateBody(createSessionSchema),
  sessionController.createSession.bind(sessionController)
);

/**
 * @route   GET /api/v1/training/sessions/:id
 * @desc    Get session by ID
 * @access  Private
 */
router.get(
  '/sessions/:id',
  authenticate,
  sessionController.getSession.bind(sessionController)
);

/**
 * @route   POST /api/v1/training/sessions/:id/messages
 * @desc    Send message to session
 * @access  Private (Student)
 */
router.post(
  '/sessions/:id/messages',
  authenticate,
  // validateBody(sendMessageSchema),
  sessionController.sendMessage.bind(sessionController)
);

/**
 * @route   POST /api/v1/training/sessions/:id/exams
 * @desc    Submit auxiliary exam request
 * @access  Private (Student)
 */
router.post(
  '/sessions/:id/exams',
  authenticate,
  // validateBody(submitExamSchema),
  sessionController.submitExam.bind(sessionController)
);

/**
 * @route   POST /api/v1/training/sessions/:id/diagnosis
 * @desc    Submit diagnosis
 * @access  Private (Student)
 */
router.post(
  '/sessions/:id/diagnosis',
  authenticate,
  // validateBody(submitDiagnosisSchema),
  sessionController.submitDiagnosis.bind(sessionController)
);

/**
 * @route   POST /api/v1/training/sessions/:id/plan
 * @desc    Submit treatment plan
 * @access  Private (Student)
 */
router.post(
  '/sessions/:id/plan',
  authenticate,
  // validateBody(submitPlanSchema),
  sessionController.submitPlan.bind(sessionController)
);

/**
 * @route   POST /api/v1/training/sessions/:id/end
 * @desc    End training session
 * @access  Private (Student)
 */
router.post(
  '/sessions/:id/end',
  authenticate,
  // validateBody(endSessionSchema),
  sessionController.endSession.bind(sessionController)
);

/**
 * @route   GET /api/v1/training/sessions/:id/report
 * @desc    Get training report
 * @access  Private
 */
router.get(
  '/sessions/:id/report',
  authenticate,
  sessionController.getReport.bind(sessionController)
);

export default router;