/**
 * Integration tests for API endpoints
 */

import request from 'supertest';
import { app } from '../../src/index';
import { pool } from '../../src/config/database';

describe('API Integration Tests', () => {
  let testSessionId: string;

  beforeAll(async () => {
    // Setup test database
    // Note: In real implementation, use test database
  });

  afterAll(async () => {
    // Cleanup
    await pool.end();
  });

  describe('POST /api/v1/training/sessions', () => {
    it('should create a new training session', async () => {
      const response = await request(app)
        .post('/api/v1/training/sessions')
        .send({
          student_id: 'test-student-123',
          variant_id: 'test-variant-456'
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeDefined();
      expect(response.body.data.session_id).toBeDefined();
      expect(response.body.data.soap_stage).toBe('S');

      testSessionId = response.body.data.session_id;
    });

    it('should reject invalid session creation', async () => {
      await request(app)
        .post('/api/v1/training/sessions')
        .send({
          // Missing required fields
        })
        .expect(400);
    });
  });

  describe('POST /api/v1/training/sessions/:id/messages', () => {
    it('should process message successfully', async () => {
      const response = await request(app)
        .post(`/api/v1/training/sessions/${testSessionId}/messages`)
        .send({
          content: '您好医生，我最近总是口渴',
          message_type: 'question'
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeDefined();
      expect(response.body.data.response).toBeDefined();
      expect(response.body.data.updated_scores).toBeDefined();
      expect(typeof response.body.data.should_end).toBe('boolean');
    });

    it('should handle exam request', async () => {
      const response = await request(app)
        .post(`/api/v1/training/sessions/${testSessionId}/messages`)
        .send({
          content: '我想为您做一下体格检查',
          message_type: 'exam_request'
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.soap_stage).toBe('O');
    });
  });

  describe('POST /api/v1/training/sessions/:id/exams', () => {
    it('should submit auxiliary exam', async () => {
      const response = await request(app)
        .post(`/api/v1/training/sessions/${testSessionId}/exams`)
        .send({
          exam_types: ['blood_glucose', 'hba1c'],
          reasoning: '患者有多饮多尿症状'
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.exam_results).toBeDefined();
      expect(response.body.data.exam_rationale_score).toBeDefined();
    });
  });

  describe('POST /api/v1/training/sessions/:id/diagnosis', () => {
    it('should submit diagnosis', async () => {
      const response = await request(app)
        .post(`/api/v1/training/sessions/${testSessionId}/diagnosis`)
        .send({
          primary_diagnosis: '2型糖尿病',
          differential_diagnoses: [
            {
              diagnosis: '1型糖尿病',
              probability: 0.1,
              reasoning: '年龄较大，起病隐匿'
            }
          ],
          reasoning: '典型三多一少症状'
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.soap_stage).toBe('A');
      expect(response.body.data.diagnosis_score).toBeDefined();
    });
  });

  describe('POST /api/v1/training/sessions/:id/plan', () => {
    it('should submit treatment plan', async () => {
      const response = await request(app)
        .post(`/api/v1/training/sessions/${testSessionId}/plan`)
        .send({
          medications: [
            {
              name: '二甲双胍',
              dosage: '500mg',
              frequency: '每日2次',
              duration: '长期',
              target: '控制血糖'
            }
          ],
          lifestyle_guidance: ['饮食控制', '规律运动'],
          patient_education: '糖尿病管理知识',
          followup: {
            next_visit: '2周后复查',
            monitoring: '每日血糖监测',
            emergency_plan: '低血糖处理'
          }
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.soap_stage).toBe('P');
      expect(response.body.data.plan_score).toBeDefined();
    });
  });

  describe('POST /api/v1/training/sessions/:id/end', () => {
    it('should end session normally', async () => {
      const response = await request(app)
        .post(`/api/v1/training/sessions/${testSessionId}/end`)
        .send({
          end_type: 'normal',
          student_feedback: '训练很有帮助'
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.session_summary).toBeDefined();
      expect(response.body.data.final_scores).toBeDefined();
      expect(response.body.data.grade).toBeDefined();
    });
  });

  describe('GET /api/v1/training/sessions/:id/report', () => {
    it('should get session report', async () => {
      const response = await request(app)
        .get(`/api/v1/training/sessions/${testSessionId}/report`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.report_id).toBeDefined();
      expect(response.body.data.scores).toBeDefined();
      expect(response.body.data.patient_info).toBeDefined();
    });
  });

  describe('GET /health', () => {
    it('should return health status', async () => {
      const response = await request(app)
        .get('/health')
        .expect(200);

      expect(response.body.status).toBe('OK');
      expect(response.body.service).toBe('AISP Backend API');
    });
  });
});
