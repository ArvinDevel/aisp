import { Router, Request, Response } from 'express';
import { authenticate } from '../middleware/auth';
import { v4 as uuidv4 } from 'uuid';
import { Pool } from 'pg';
import config from '../../config';
import logger from '../../utils/logger';

const router = Router();

// Mock medical cases data (in production, this would come from database)
const mockCases = [
  {
    id: 'case_001',
    title: '2型糖尿病初诊',
    description: '患者，男，52岁，因多饮、多食、多尿2月余就诊。患者2个月前无明显诱因出现口渴、多饮、食量增加、尿频症状。无多食消瘦、视力模糊、手脚麻木等表现。无糖尿病家族史。',
    specialty: '内分泌科',
    difficulty_level: 1,
    learning_objectives: [
      '掌握糖尿病的典型症状识别',
      '学习病史采集的系统方法',
      '练习与患者的有效沟通技巧',
      '了解糖尿病的基础问诊要点'
    ],
    patient_info: {
      name: '张三',
      age: 52,
      gender: 'male',
      chief_complaint: '多饮、多食、多尿2月余'
    },
    created_at: new Date().toISOString()
  },
  {
    id: 'case_002',
    title: '急性心肌梗死',
    description: '患者，男，65岁，因胸痛3小时就诊。患者3小时前活动中突发胸骨后疼痛，呈压榨性，向左肩放射，伴大汗、恶心。有高血压病史10年，吸烟史30年。',
    specialty: '心血管科',
    difficulty_level: 3,
    learning_objectives: [
      '掌握急性胸痛的鉴别诊断',
      '学习心肌梗死的诊断要点',
      '练习急诊处理流程',
      '了解心血管风险评估'
    ],
    patient_info: {
      name: '李四',
      age: 65,
      gender: 'male',
      chief_complaint: '胸痛3小时'
    },
    created_at: new Date().toISOString()
  },
  {
    id: 'case_003',
    title: '急性阑尾炎',
    description: '患者，女，25岁，因转移性右下腹痛6小时就诊。患者6小时前无明显诱因出现脐周疼痛，6小时后疼痛转移并固定于右下腹，伴恶心、低热。',
    specialty: '普外科',
    difficulty_level: 2,
    learning_objectives: [
      '掌握急腹症的鉴别诊断',
      '学习阑尾炎的典型临床表现',
      '练习腹部检查技巧',
      '了解外科急诊处理流程'
    ],
    patient_info: {
      name: '王五',
      age: 25,
      gender: 'female',
      chief_complaint: '转移性右下腹痛6小时'
    },
    created_at: new Date().toISOString()
  }
];

// Get all available cases
router.get('/', authenticate, async (req: Request, res: Response) => {
  try {
    const { specialty, difficulty } = req.query;
    
    let filteredCases = mockCases;
    
    if (specialty) {
      filteredCases = filteredCases.filter(c => c.specialty === specialty);
    }
    
    if (difficulty) {
      filteredCases = filteredCases.filter(c => c.difficulty_level === parseInt(difficulty as string));
    }

    res.json({
      success: true,
      message: '病例列表获取成功',
      data: filteredCases
    });

  } catch (error) {
    logger.error('Get cases error:', error);
    res.status(500).json({
      success: false,
      code: 500,
      message: '服务器内部错误',
      errors: [],
    });
  }
});

// Get case by ID
router.get('/:id', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    const case_ = mockCases.find(c => c.id === id);
    
    if (!case_) {
      return res.status(404).json({
        success: false,
        code: 404,
        message: '病例不存在',
        errors: [],
      });
    }

    res.json({
      success: true,
      message: '病例详情获取成功',
      data: case_
    });

  } catch (error) {
    logger.error('Get case details error:', error);
    res.status(500).json({
      success: false,
      code: 500,
      message: '服务器内部错误',
      errors: [],
    });
  }
});

// Create new case (teacher/admin only)
router.post('/', authenticate, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    
    // TODO: Implement proper role-based access control from authenticated user session
    if (false) {
      return res.status(403).json({
        success: false,
        code: 403,
        message: '权限不足',
        errors: [],
      });
    }

    const {
      title,
      description,
      specialty,
      difficulty_level,
      learning_objectives,
      patient_info
    } = req.body;

    const newCase = {
      id: uuidv4(),
      title,
      description,
      specialty,
      difficulty_level,
      learning_objectives,
      patient_info,
      created_by: userId,
      created_at: new Date().toISOString()
    };

    // In production: save to database
    logger.info(`Case created: ${newCase.id} by user ${userId}`);

    res.status(201).json({
      success: true,
      message: '病例创建成功',
      data: newCase
    });

  } catch (error) {
    logger.error('Create case error:', error);
    res.status(500).json({
      success: false,
      code: 500,
      message: '服务器内部错误',
      errors: [],
    });
  }
});

// Update case (teacher/admin only)
router.put('/:id', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const userId = (req as any).userId;
    
    // TODO: Implement proper role-based access control from authenticated user session
    if (false) {
      return res.status(403).json({
        success: false,
        code: 403,
        message: '权限不足',
        errors: [],
      });
    }

    const {
      title,
      description,
      specialty,
      difficulty_level,
      learning_objectives,
      patient_info
    } = req.body;

    // In production: update in database
    logger.info(`Case updated: ${id} by user ${userId}`);

    res.json({
      success: true,
      message: '病例更新成功',
      data: {
        id,
        title,
        description,
        specialty,
        difficulty_level,
        learning_objectives,
        patient_info,
        updated_at: new Date().toISOString()
      }
    });

  } catch (error) {
    logger.error('Update case error:', error);
    res.status(500).json({
      success: false,
      code: 500,
      message: '服务器内部错误',
      errors: [],
    });
  }
});

// Delete case (teacher/admin only)
router.delete('/:id', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    // TODO: Implement proper role-based access control from authenticated user session
    if (false) {
      return res.status(403).json({
        success: false,
        code: 403,
        message: '权限不足',
        errors: [],
      });
    }

    // In production: delete from database
    logger.info(`Case deleted: ${id} by user ${(req as any).userId}`);

    res.json({
      success: true,
      message: '病例删除成功'
    });

  } catch (error) {
    logger.error('Delete case error:', error);
    res.status(500).json({
      success: false,
      code: 500,
      message: '服务器内部错误',
      errors: [],
    });
  }
});

export default router;