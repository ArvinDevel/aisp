import axios, { AxiosInstance } from 'axios';
import config from '../config';
import logger from './logger';

class AIService {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: config.aiService.url,
      timeout: config.aiService.timeout,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    this.client.interceptors.request.use(
      (config) => {
        logger.debug(`AI Service Request: ${config.method?.toUpperCase()} ${config.url}`);
        return config;
      },
      (error) => {
        logger.error('AI Service Request Error:', error);
        return Promise.reject(error);
      }
    );

    this.client.interceptors.response.use(
      (response) => {
        logger.debug(`AI Service Response: ${response.status}`);
        return response;
      },
      (error) => {
        logger.error('AI Service Response Error:', error.response?.data || error.message);
        return Promise.reject(error);
      }
    );
  }

  async post<T>(endpoint: string, data: any): Promise<T> {
    try {
      const response = await this.client.post<T>(endpoint, data);
      return response.data;
    } catch (error) {
      logger.error(`AI Service Error: ${endpoint}`, error);
      throw error;
    }
  }

  async get<T>(endpoint: string): Promise<T> {
    try {
      const response = await this.client.get<T>(endpoint);
      return response.data;
    } catch (error) {
      logger.error(`AI Service Error: ${endpoint}`, error);
      throw error;
    }
  }
}

export const aiService = new AIService();

export async function callAIService<T>(endpoint: string, data: any): Promise<T> {
  return await aiService.post<T>(endpoint, data);
}
