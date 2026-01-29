/**
 * Unit tests for TrainingService
 */

import { TrainingService } from '../../src/services/trainingService';
import { CreateSessionDTO } from '../../src/models/TrainingSession';

describe('TrainingService', () => {
  let trainingService: TrainingService;

  beforeEach(() => {
    trainingService = new TrainingService();
    // Mock external dependencies
    jest.mock('../../src/utils/aiService');
  });

  describe('createSession', () => {
    it('should create a new training session', async () => {
      const dto: CreateSessionDTO = {
        student_id: 'student-123',
        variant_id: 'variant-456'
      };

      const result = await trainingService.createSession(dto);

      expect(result).toBeDefined();
      expect(result.student_id).toBe(dto.student_id);
      expect(result.variant_id).toBe(dto.variant_id);
      expect(result.status).toBe('in_progress');
      expect(result.soap_stage).toBe('S');
      expect(result.turn_count).toBe(0);
    });

    it('should handle task-based session creation', async () => {
      const dto: CreateSessionDTO = {
        student_id: 'student-123',
        task_id: 'task-789'
      };

      const result = await trainingService.createSession(dto);

      expect(result).toBeDefined();
      expect(result.student_id).toBe(dto.student_id);
      expect(result.task_id).toBe(dto.task_id);
    });
  });

  describe('processMessage', () => {
    it('should process user message and return AI response', async () => {
      const message = {
        session_id: 'session-123',
        role: 'student' as const,
        content: '您好，我最近总是口渴',
        message_type: 'question'
      };

      const result = await trainingService.processMessage('session-123', message);

      expect(result).toBeDefined();
      expect(typeof result.response).toBe('string');
      expect(result.response.length).toBeGreaterThan(0);
      expect(result.updated_scores).toBeDefined();
      expect(typeof result.should_end).toBe('boolean');
    });

    it('should handle different message types', async () => {
      const messageTypes = ['question', 'exam_request', 'diagnosis', 'plan'];

      for (const messageType of messageTypes) {
        const message = {
          session_id: 'session-123',
          role: 'student' as const,
          content: 'Test message',
          message_type: messageType
        };

        const result = await trainingService.processMessage('session-123', message);
        expect(result).toBeDefined();
      }
    });
  });

  describe('submitExam', () => {
    it('should process auxiliary exam request', async () => {
      const examTypes = ['blood_glucose', 'hba1c'];
      const reasoning = '患者有多饮多尿症状';

      const result = await trainingService.submitExam('session-123', examTypes, reasoning);

      expect(result).toBeDefined();
      expect(result.exam_results).toBeDefined();
      expect(typeof result.exam_rationale_score).toBe('number');
      expect(result.exam_rationale_score).toBeGreaterThanOrEqual(0);
      expect(result.exam_rationale_score).toBeLessThanOrEqual(100);
    });
  });

  describe('submitDiagnosis', () => {
    it('should process diagnosis submission', async () => {
      const diagnosisData = {
        primary_diagnosis: '2型糖尿病',
        differential_diagnoses: [
          {
            diagnosis: '1型糖尿病',
            probability: 0.1,
            reasoning: '年龄较大，起病隐匿'
          }
        ],
        reasoning: '典型三多一少症状，结合血糖结果'
      };

      const result = await trainingService.submitDiagnosis(
        'session-123',
        diagnosisData.primary_diagnosis,
        diagnosisData.differential_diagnoses,
        diagnosisData.reasoning
      );

      expect(result).toBeDefined();
      expect(result.diagnosis_score).toBeDefined();
      expect(result.soap_stage).toBe('A');
    });
  });

  describe('submitPlan', () => {
    it('should process treatment plan submission', async () => {
      const planData = {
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
        patient_education: '糖尿病是一种慢性病，需要长期管理',
        followup: {
          next_visit: '2周后复查',
          monitoring: '每日监测血糖',
          emergency_plan: '低血糖时及时进食'
        }
      };

      const result = await trainingService.submitPlan('session-123', planData);

      expect(result).toBeDefined();
      expect(result.plan_score).toBeDefined();
      expect(result.soap_stage).toBe('P');
    });
  });

  describe('endSession', () => {
    it('should end training session normally', async () => {
      const result = await trainingService.endSession('session-123', 'normal', '收获很大');

      expect(result).toBeDefined();
      expect(result.session_summary).toBeDefined();
      expect(result.final_scores).toBeDefined();
      expect(result.grade).toBeDefined();
    });

    it('should handle different end types', async () => {
      const endTypes = ['voluntary', 'normal', 'timeout', 'abnormal'];

      for (const endType of endTypes) {
        const result = await trainingService.endSession('session-123', endType);
        expect(result).toBeDefined();
      }
    });
  });

  describe('getSessionReport', () => {
    it('should generate session report', async () => {
      const result = await trainingService.getSessionReport('session-123');

      expect(result).toBeDefined();
      expect(result.report_id).toBeDefined();
      expect(result.session_id).toBe('session-123');
      expect(result.patient_info).toBeDefined();
      expect(result.training_info).toBeDefined();
      expect(result.scores).toBeDefined();
    });
  });
});
