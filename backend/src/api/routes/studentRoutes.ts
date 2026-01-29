import { Router, Request, Response } from 'express';
import { authenticate } from '../middleware/auth';

const router = Router();

// Get student progress summary
router.get('/:id/progress', authenticate, async (req: any, res: Response) => {
  try {
    const { id: studentId } = req.params;
    
    // Mock progress data for demo
    const progressData = {
      total_sessions: Math.floor(Math.random() * 50) + 10,
      completed_sessions: Math.floor(Math.random() * 40) + 5,
      average_score: (Math.random() * 30 + 70).toFixed(1),
      total_training_time: Math.floor(Math.random() * 100) + 200,
      recent_sessions: [
        {
          session_id: `session_${Date.now()}`,
          case_title: '2型糖尿病初诊',
          final_score: Math.floor(Math.random() * 30 + 70),
          duration_seconds: Math.floor(Math.random() * 1800 + 300),
          completed_at: new Date().toISOString()
        }
      ],
      skill_assessments: {
        history_completeness: Math.floor(Math.random() * 30 + 65),
        clinical_relevance: Math.floor(Math.random() * 30 + 75),
        clinical_reasoning: Math.floor(Math.random() * 30 + 72),
        communication: Math.floor(Math.random() * 30 + 85),
        diagnostic_accuracy: Math.floor(Math.random() * 30 + 78),
        treatment_planning: Math.floor(Math.random() * 30 + 82)
      }
    };

    res.json({
      success: true,
      message: '学生进度获取成功',
      data: progressData
    });

  } catch (error) {
    console.error('Get student progress error:', error);
    res.status(500).json({
      success: false,
      code: 500,
      message: '服务器内部错误',
      errors: [],
    });
  }
});

// Get student session history
router.get('/:id/sessions', authenticate, async (req: any, res: Response) => {
  try {
    const { id: studentId } = req.params;
    
    // Mock session history data
    const sessionHistory = [
      {
        session_id: `session_${Date.now()}`,
        case_title: '2型糖尿病初诊',
        start_time: new Date(Date.now() - 3600000).toISOString(),
        end_time: new Date(Date.now() - Math.random() * 1800 + 600000).toISOString(),
        status: 'completed',
        final_score: Math.floor(Math.random() * 30 + 75),
        duration_seconds: Math.floor(Math.random() * 1800 + 300)
      }
    ];

    res.json({
      success: true,
      message: '学生训练记录获取成功',
      data: sessionHistory
    });

  } catch (error) {
    console.error('Get student sessions error:', error);
    res.status(500).json({
      success: false,
      code: 500,
      message: '服务器内部错误',
      errors: [],
    });
  }
});

// Get detailed session analysis
router.get('/sessions/:sessionId/analysis', authenticate, async (req: any, res: Response) => {
  try {
    const { sessionId } = req.params;
    
    // Mock analysis data
    const analysisData = {
      session_overview: {
        id: sessionId,
        case_title: '2型糖尿病初诊',
        duration_minutes: Math.floor(Math.random() * 30 + 20),
        final_score: Math.floor(Math.random() * 30 + 75),
        completion_rate: '100%'
      },
      communication_analysis: {
        total_messages: Math.floor(Math.random() * 15 + 10),
        student_messages: Math.floor(Math.random() * 12 + 8),
        response_time_average: Math.floor(Math.random() * 2 + 3),
        communication_score: Math.floor(Math.random() * 30 + 85)
      },
      performance_breakdown: {
        dimension_scores: {
          history_completeness: Math.floor(Math.random() * 30 + 80),
          clinical_relevance: Math.floor(Math.random() * 30 + 75),
          clinical_reasoning: Math.floor(Math.random() * 30 + 70),
          communication: Math.floor(Math.random() * 30 + 88),
          diagnostic_accuracy: Math.floor(Math.random() * 30 + 82),
          treatment_planning: Math.floor(Math.random() * 30 + 83)
        }
      },
      recommendations: [
        '继续加强病史采集的系统性',
        '提高临床推理能力',
        '增强与患者的沟通技巧'
      ]
    };

    res.json({
      success: true,
      message: '训练分析获取成功',
      data: analysisData
    });

  } catch (error) {
    console.error('Get session analysis error:', error);
    res.status(500).json({
      success: false,
      code: 500,
      message: '服务器内部错误',
      errors: [],
    });
  }
});

export default router;