import { v4 as uuidv4 } from 'uuid';

export type DimensionType =
  | 'history_completeness'
  | 'clinical_relevance'
  | 'clinical_reasoning'
  | 'communication'
  | 'risk_awareness'
  | 'followup_plan';

export interface ScoreRecord {
  id: string;
  session_id: string;
  dimension: DimensionType;
  raw_score: number;
  weight: number;
  weighted_score: number;
  timestamp: Date;
}

export const DIMENSION_WEIGHTS: Record<DimensionType, number> = {
  history_completeness: 0.20,
  clinical_relevance: 0.15,
  clinical_reasoning: 0.20,
  communication: 0.20,
  risk_awareness: 0.15,
  followup_plan: 0.10,
};

export class ScoreRecordModel {
  static async create(
    sessionId: string,
    dimension: DimensionType,
    rawScore: number
  ): Promise<ScoreRecord> {
    const recordId = uuidv4();
    const weight = DIMENSION_WEIGHTS[dimension];
    const weightedScore = rawScore * weight;
    const now = new Date();

    const query = `
      INSERT INTO score_records (
        id, session_id, dimension, raw_score,
        weight, weighted_score, timestamp
      ) VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `;

    const values = [
      recordId,
      sessionId,
      dimension,
      rawScore,
      weight,
      weightedScore,
      now,
    ];

    return {
      id: recordId,
      session_id: sessionId,
      dimension,
      raw_score: rawScore,
      weight,
      weighted_score: weightedScore,
      timestamp: now,
    };
  }

  static async findBySessionId(sessionId: string): Promise<ScoreRecord[]> {
    // Placeholder for DB query
    return [];
  }

  static async getLatestBySessionIdAndDimension(
    sessionId: string,
    dimension: DimensionType
  ): Promise<ScoreRecord | null> {
    // Placeholder for DB query
    return null;
  }

  static async calculateTotalScore(sessionId: string): Promise<number> {
    const records = await this.findBySessionId(sessionId);
    // Get the latest score for each dimension
    const latestScores: Record<DimensionType, number> = {} as any;

    for (const record of records) {
      if (!latestScores[record.dimension] || 
          record.timestamp > (latestScores as any)[record.dimension + '_timestamp']) {
        (latestScores as any)[record.dimension] = record.weighted_score;
        (latestScores as any)[record.dimension + '_timestamp'] = record.timestamp;
      }
    }

    let total = 0;
    for (const dim of Object.keys(latestScores)) {
      if (dim.endsWith('_timestamp')) continue;
      total += (latestScores as any)[dim];
    }

    return total;
  }
}
