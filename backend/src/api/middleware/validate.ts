import { Request, Response, NextFunction } from 'express';
import * as yup from 'yup';
import logger from '../../utils/logger';

export const validateBody = (schema: any) => {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      const value = schema.validateSync(req.body, {
        abortEarly: false,
        stripUnknown: true,
      });
      
      req.body = value;
      next();
    } catch (error: any) {
      logger.warn('Validation error:', error);

      return res.status(400).json({
        success: false,
        code: 400,
        message: '请求参数错误',
        errors: [{
          field: error.path?.join('.') || 'unknown',
          message: error.message || 'Validation failed',
        }],
      });
    }
  };
};

export const validateParams = (schema: any) => {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      const value = schema.validateSync(req.params, {
        abortEarly: false,
        stripUnknown: true,
      });
      
      req.params = value;
      next();
    } catch (error: any) {
      logger.warn('Validation error:', error);

      return res.status(400).json({
        success: false,
        code: 400,
        message: '请求参数错误',
        errors: [{
          field: error.path?.join('.') || 'unknown',
          message: error.message || 'Validation failed',
        }],
      });
    }
  };
};