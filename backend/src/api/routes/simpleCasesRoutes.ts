import { Router, Request, Response } from 'express';
import { authenticate } from '../middleware/auth';
import { v4 as uuidv4 } from 'uuid';

const router = Router();

// Mock medical cases data (using valid UUIDs)
const mockCases = [
  {
    id: '7dd3a752-37ba-443e-a5a6-14cac99b27fa',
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
    console.error('Get cases error:', error);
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
    console.error('Get case details error:', error);
    res.status(500).json({
      success: false,
      code: 500,
      message: '服务器内部错误',
      errors: [],
    });
  }
});

export default router;