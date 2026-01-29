import { v4 as uuidv4 } from 'uuid';

export interface TrainingMessage {
  id: string;
  session_id: string;
  role: 'student' | 'patient' | 'system';
  content: string;
  message_type: 'question' | 'answer' | 'exam_request' | 'diagnosis' | 'plan' | 'empathy' | 'closure';
  timestamp: Date;
  metadata?: Record<string, any>;
}

export interface CreateMessageDTO {
  session_id: string;
  role: 'student' | 'patient' | 'system';
  content: string;
  message_type: string;
  metadata?: Record<string, any>;
}

export class TrainingMessageModel {
  static async create(dto: CreateMessageDTO): Promise<TrainingMessage> {
    const messageId = uuidv4();
    const now = new Date();

    const query = `
      INSERT INTO training_messages (
        id, session_id, role, content, message_type,
        timestamp, metadata
      ) VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `;

    const values = [
      messageId,
      dto.session_id,
      dto.role,
      dto.content,
      dto.message_type,
      now,
      dto.metadata || null,
    ];

    return {
      id: messageId,
      session_id: dto.session_id,
      role: dto.role,
      content: dto.content,
      message_type: dto.message_type as any,
      timestamp: now,
      metadata: dto.metadata,
    };
  }

  static async findBySessionId(sessionId: string): Promise<TrainingMessage[]> {
    // Placeholder for DB query
    return [];
  }
}
