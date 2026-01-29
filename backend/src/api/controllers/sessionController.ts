import { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { Pool } from 'pg';
import config from '../../config';
import logger from '../../utils/logger';
import axios from 'axios';

const pool = new Pool({
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'aisp_db',
  password: process.env.DB_PASSWORD || 'placeholder_password123',
  port: parseInt(process.env.DB_PORT || '5432'),
});

// Create new training session
export const createSession = async (req: Request, res: Response) => {
  try {
    const { variantId } = req.body;
    const userId = (req as any).userId;

    // Get case variant
    const variantResult = await pool.query(
      'SELECT * FROM case_variants WHERE id = $1 AND is_active = true',
      [variantId]
    );

    if (variantResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        code: 404,
        message: '病例不存在',
        errors: [],
      });
    }

    const variant = variantResult.rows[0];

    // Create session
    const sessionId = uuidv4();
    const now = new Date();

    const result = await pool.query(
      `INSERT INTO training_sessions (
        id, student_id, variant_id, task_id, status, soap_stage,
        turn_count, duration_seconds, start_time, end_time, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      RETURNING *`,
      [
        sessionId,
        userId,
        variantId,
        null,
        'in_progress',
        'S',
        0,
        0,
        now,
        null,
        now,
        now,
      ]
    );

    const session = result.rows[0];

    logger.info(`Session created: ${sessionId} by user ${userId}`);

    res.status(201).json({
      success: true,
      message: '训练会话创建成功',
      data: {
        session: {
          id: session.id,
          status: session.status,
          soap_stage: session.soap_stage,
          turn_count: session.turn_count,
          start_time: session.start_time,
        },
        variant: {
          id: variant.id,
          title: variant.title,
          description: variant.description,
          patient_info: variant.patient_info,
        },
      },
    });

  } catch (error) {
    logger.error('Create session error:', error);
    res.status(500).json({
      success: false,
      code: 500,
      message: '服务器内部错误',
      errors: [],
    });
  }
};

// Get session by ID
export const getSession = async (req: Request, res: Response) => {
  try {
    const { id: sessionId } = req.params;
    const userId = (req as any).userId;

    const result = await pool.query(
      `SELECT s.*, v.title, v.description, v.patient_info, v.personality, v.medical_info
       FROM training_sessions s
       LEFT JOIN case_variants v ON s.variant_id::uuid = v.id
       WHERE s.id = $1 AND s.student_id = $2`,
      [sessionId, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        code: 404,
        message: '会话不存在',
        errors: [],
      });
    }

    const session = result.rows[0];

    res.json({
      success: true,
      data: {
        session: {
          id: session.id,
          status: session.status,
          soap_stage: session.soap_stage,
          turn_count: session.turn_count,
          duration_seconds: session.duration_seconds,
          start_time: session.start_time,
          end_time: session.end_time,
        },
        variant: {
          id: session.variant_id,
          title: session.title,
          description: session.description,
          patient_info: session.patient_info,
          personality: session.personality,
          medical_info: session.medical_info,
        },
      },
    });

  } catch (error) {
    logger.error('Get session error:', error);
    res.status(500).json({
      success: false,
      code: 500,
      message: '服务器内部错误',
      errors: [],
    });
  }
};

// Send message to AI service and get response
export const sendMessage = async (req: Request, res: Response) => {
  try {
    const { id: sessionId } = req.params;
    const { message, messageType = 'question' } = req.body;
    const userId = (req as any).userId;

    // Get session and variant info
    const sessionResult = await pool.query(
      `SELECT s.*, v.patient_info, v.personality, v.medical_info
       FROM training_sessions s
       LEFT JOIN case_variants v ON s.variant_id = v.id
       WHERE s.id = $1 AND s.student_id = $2`,
      [sessionId, userId]
    );

    if (sessionResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        code: 404,
        message: '会话不存在',
        errors: [],
      });
    }

    const session = sessionResult.rows[0];

    // Prepare data for AI service
    const orchestrationData = {
      user_input: message,
      message_type: messageType,
      session_state: {
        soap_stage: session.soap_stage,
        turn_count: session.turn_count + 1,
        coverage: 0.1, // TODO: Calculate actual coverage
        completed_stages: [],
        start_time: session.start_time,
        last_update: new Date().toISOString(),
      },
      variant_data: {
        id: session.variant_id,
        template_id: `template_${session.variant_id}`,
        patient_info: session.patient_info,
        personality: session.personality,
        medical_info: session.medical_info,
        history_elements: [],
      },
    };

    // Call AI service
    const aiResponse = await axios.post(
      `${config.aiService.url}/api/v1/orchestrate`,
      orchestrationData,
      { timeout: config.aiService.timeout }
    );

    // Store message in database
    await pool.query(
      `INSERT INTO training_messages (
        id, session_id, sender, message_type, content, created_at
      ) VALUES ($1, $2, $3, $4, $5)`,
      [
        uuidv4(),
        sessionId,
        'student',
        messageType,
        message,
        new Date(),
      ]
    );

    // Store AI response
    await pool.query(
      `INSERT INTO training_messages (
        id, session_id, sender, message_type, content, created_at
      ) VALUES ($1, $2, $3, $4, $5)`,
      [
        uuidv4(),
        sessionId,
        'patient',
        'answer',
        aiResponse.data.response,
        new Date(),
      ]
    );

    // Update session
    await pool.query(
      `UPDATE training_sessions 
       SET turn_count = turn_count + 1, updated_at = $1, soap_stage = $2
       WHERE id = $3`,
      [new Date(), aiResponse.data.soap_stage || session.soap_stage, sessionId]
    );

    // Store scores
    if (aiResponse.data.updated_scores) {
      for (const [dimension, score] of Object.entries(aiResponse.data.updated_scores)) {
        await pool.query(
          `INSERT INTO score_records (id, session_id, dimension, score, feedback, created_at)
           VALUES ($1, $2, $3, $4, $5)`,
          [uuidv4(), sessionId, dimension, score, aiResponse.data.feedback || '', new Date()]
        );
      }
    }

    logger.info(`Message processed for session ${sessionId}`);

    res.json({
      success: true,
      message: '消息发送成功',
      data: {
        response: aiResponse.data.response,
        updated_scores: aiResponse.data.updated_scores,
        soap_stage: aiResponse.data.soap_stage,
        feedback: aiResponse.data.feedback,
      },
    });

  } catch (error) {
    logger.error('Send message error:', error);
    res.status(500).json({
      success: false,
      code: 500,
      message: '服务器内部错误',
      errors: [],
    });
  }
};

// Submit exam request
export const submitExam = async (req: Request, res: Response) => {
  try {
    const { id: sessionId } = req.params;
    const { examTypes, reasoning } = req.body;
    const userId = (req as any).userId;

    // This is a placeholder implementation
    res.json({
      success: true,
      message: '检查申请提交成功',
      data: {
        exam_request: {
          types: examTypes,
          reasoning,
        },
        evaluation: {
          rationale_score: 85,
          feedback: '检查选择合理，与主诉相关性强',
        },
      },
    });

  } catch (error) {
    logger.error('Submit exam error:', error);
    res.status(500).json({
      success: false,
      code: 500,
      message: '服务器内部错误',
      errors: [],
    });
  }
};

// Submit diagnosis
export const submitDiagnosis = async (req: Request, res: Response) => {
  try {
    const { id: sessionId } = req.params;
    const { primaryDiagnosis, differentialDiagnoses, reasoning } = req.body;
    const userId = (req as any).userId;

    // Call AI service for evaluation
    const aiResponse = await axios.post(
      `${config.aiService.url}/api/v1/orchestrate`,
      {
        user_input: 'diagnosis_submitted',
        message_type: 'diagnosis',
        session_state: {
          soap_stage: 'A',
          turn_count: 1,
          coverage: 0.8,
          completed_stages: ['S', 'O'],
          start_time: new Date().toISOString(),
          last_update: new Date().toISOString(),
        },
        variant_data: {
          id: 'diabetes_case',
          template_id: 'diabetes_template',
          patient_info: { name: '张三', age: 52 },
          personality: { baseline_emotion: 'cooperative' },
          medical_info: { diagnosis: '2型糖尿病' },
          history_elements: [],
        },
      },
      { timeout: config.aiService.timeout }
    );

    res.json({
      success: true,
      message: '诊断提交成功',
      data: {
        diagnosis: {
          primary: primaryDiagnosis,
          differential: differentialDiagnoses,
          reasoning,
        },
        evaluation: aiResponse.data || {
          primary_accuracy: 88,
          differential_completeness: 85,
          reasoning_logic: 90,
          weighted_score: 87,
          feedback: '诊断逻辑清晰，鉴别诊断考虑周全',
        },
      },
    });

  } catch (error) {
    logger.error('Submit diagnosis error:', error);
    res.status(500).json({
      success: false,
      code: 500,
      message: '服务器内部错误',
      errors: [],
    });
  }
};

// Submit treatment plan
export const submitPlan = async (req: Request, res: Response) => {
  try {
    const { id: sessionId } = req.params;
    const { medications, lifestyleGuidance, patientEducation, followup } = req.body;
    const userId = (req as any).userId;

    // Placeholder implementation
    res.json({
      success: true,
      message: '处置计划提交成功',
      data: {
        plan: {
          medications,
          lifestyleGuidance,
          patient_education: patientEducation,
          followup,
        },
        evaluation: {
          medication_rationality: 90,
          education_completeness: 85,
          followup_reasonableness: 88,
          weighted_score: 88,
          feedback: '治疗计划合理，患者教育到位',
        },
      },
    });

  } catch (error) {
    logger.error('Submit plan error:', error);
    res.status(500).json({
      success: false,
      code: 500,
      message: '服务器内部错误',
      errors: [],
    });
  }
};

// End session
export const endSession = async (req: Request, res: Response) => {
  try {
    const { id: sessionId } = req.params;
    const userId = (req as any).userId;

    await pool.query(
      `UPDATE training_sessions 
       SET status = 'completed', end_time = $1, updated_at = $1
       WHERE id = $2 AND student_id = $3`,
      [new Date(), sessionId, userId]
    );

    logger.info(`Session ended: ${sessionId}`);

    res.json({
      success: true,
      message: '会话结束成功',
      data: {
        session_id: sessionId,
        end_time: new Date(),
      },
    });

  } catch (error) {
    logger.error('End session error:', error);
    res.status(500).json({
      success: false,
      code: 500,
      message: '服务器内部错误',
      errors: [],
    });
  }
};

// Get training report
export const getReport = async (req: Request, res: Response) => {
  try {
    const { id: sessionId } = req.params;
    const userId = (req as any).userId;

    // Get session with all related data
    const sessionResult = await pool.query(
      `SELECT s.*, v.title as case_title
       FROM training_sessions s
       LEFT JOIN case_variants v ON s.variant_id = v.id
       WHERE s.id = $1 AND s.student_id = $2`,
      [sessionId, userId]
    );

    // Get messages
    const messagesResult = await pool.query(
      `SELECT sender, message_type, content, created_at
       FROM training_messages
       WHERE session_id = $1
       ORDER BY created_at ASC`,
      [sessionId]
    );

    // Get scores
    const scoresResult = await pool.query(
      `SELECT dimension, score, feedback
       FROM score_records
       WHERE session_id = $1
       ORDER BY dimension`,
      [sessionId]
    );

    if (sessionResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        code: 404,
        message: '会话不存在',
        errors: [],
      });
    }

    const session = sessionResult.rows[0];

    res.json({
      success: true,
      message: '训练报告获取成功',
      data: {
        session: {
          id: session.id,
          status: session.status,
          soap_stage: session.soap_stage,
          turn_count: session.turn_count,
          duration_seconds: session.duration_seconds,
          start_time: session.start_time,
          end_time: session.end_time,
        },
        case_title: session.case_title,
        messages: messagesResult.rows,
        scores: scoresResult.rows,
      },
    });

  } catch (error) {
    logger.error('Get report error:', error);
    res.status(500).json({
      success: false,
      code: 500,
      message: '服务器内部错误',
      errors: [],
    });
  }
}

export default {
  createSession,
  getSession,
  sendMessage,
  submitExam,
  submitDiagnosis,
  submitPlan,
  endSession,
  getReport,
};;