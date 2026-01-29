import { v4 as uuidv4 } from 'uuid';

export interface TrainingSession {
  id: string;
  student_id: string;
  variant_id: string;
  task_id?: string;
  status: 'initialized' | 'in_progress' | 'completed' | 'ended_early' | 'aborted';
  soap_stage: 'S' | 'O' | 'A' | 'P';
  turn_count: number;
  duration_seconds: number;
  start_time: Date;
  end_time?: Date;
  created_at: Date;
  updated_at: Date;
}

export interface CreateSessionDTO {
  student_id: string;
  variant_id?: string;
  task_id?: string;
}

export class TrainingSessionModel {
  static async create(dto: CreateSessionDTO): Promise<TrainingSession> {
    const sessionId = uuidv4();
    const now = new Date();

    const query = `
      INSERT INTO training_sessions (
        id, student_id, variant_id, task_id, status,
        soap_stage, turn_count, duration_seconds,
        start_time, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *
    `;

    const values = [
      sessionId,
      dto.student_id,
      dto.variant_id || null,
      dto.task_id || null,
      'in_progress',
      'S',
      0,
      0,
      now,
      now,
      now,
    ];

    // Note: This is a placeholder - actual DB query would use the pool
    return {
      id: sessionId,
      student_id: dto.student_id,
      variant_id: dto.variant_id || '',
      task_id: dto.task_id,
      status: 'in_progress',
      soap_stage: 'S',
      turn_count: 0,
      duration_seconds: 0,
      start_time: now,
      created_at: now,
      updated_at: now,
    };
  }

  static async findById(id: string): Promise<TrainingSession | null> {
    // Placeholder for DB query
    return null;
  }

  static async update(
    id: string,
    updates: Partial<TrainingSession>
  ): Promise<TrainingSession | null> {
    // Placeholder for DB query
    return null;
  }

  static async findByStudentId(studentId: string): Promise<TrainingSession[]> {
    // Placeholder for DB query
    return [];
  }
}
