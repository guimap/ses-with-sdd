/**
 * Logging middleware for pipeline pipes.
 * 
 * Provides detailed logging of pipe execution including timing, input/output
 * (with sanitization), and error tracking.
 * 
 * @module middleware/logging
 */

import { IMiddleware, IPipe } from '../interfaces';

/**
 * Configuration options for logging middleware.
 */
export interface LoggingMiddlewareConfig {
  /**
   * Whether to log input data.
   * @default true
   */
  logInput?: boolean;
  
  /**
   * Whether to log output data.
   * @default true
   */
  logOutput?: boolean;
  
  /**
   * Whether to log execution time.
   * @default true
   */
  logExecutionTime?: boolean;
  
  /**
   * Whether to log errors.
   * @default true
   */
  logErrors?: boolean;
  
  /**
   * Function to sanitize sensitive data in logs.
   * @param data - The data to sanitize
   * @returns Sanitized data
   */
  sanitizeData?: (data: any) => any;
  
  /**
   * Custom logger function.
   * @default console.log
   */
  logger?: (level: 'info' | 'warn' | 'error', message: string, data?: any) => void;
  
  /**
   * Log level threshold.
   * @default 'info'
   */
  logLevel?: 'info' | 'warn' | 'error';
}

/**
 * Default sanitization function that masks sensitive fields.
 */
const defaultSanitizeData = (data: any): any => {
  if (data === null || data === undefined) return data;
  
  if (typeof data === 'object') {
    const sanitized: any = Array.isArray(data) ? [] : {};
    const sensitiveFields = ['password', 'token', 'secret', 'key', 'authorization', 'apiKey'];
    
    for (const [key, value] of Object.entries(data)) {
      if (sensitiveFields.some(field => key.toLowerCase().includes(field))) {
        sanitized[key] = '***MASKED***';
      } else if (typeof value === 'object' && value !== null) {
        sanitized[key] = defaultSanitizeData(value);
      } else {
        sanitized[key] = value;
      }
    }
    
    return sanitized;
  }
  
  return data;
};

/**
 * Default logger function.
 */
const defaultLogger = (level: 'info' | 'warn' | 'error', message: string, data?: any): void => {
  const timestamp = new Date().toISOString();
  const logEntry = { timestamp, level, message, ...(data && { data }) };
  
  switch (level) {
    case 'error':
      console.error(JSON.stringify(logEntry));
      break;
    case 'warn':
      console.warn(JSON.stringify(logEntry));
      break;
    default:
      console.log(JSON.stringify(logEntry));
  }
};

/**
 * Creates a logging middleware with the specified configuration.
 * 
 * @example
 * ```typescript
 * const loggingMiddleware = createLoggingMiddleware({
 *   logInput: true,
 *   logOutput: true,
 *   sanitizeData: (data) => {
 *     // Custom sanitization logic
 *     return data;
 *   }
 * });
 * 
 * pipeline.addMiddleware(loggingMiddleware);
 * ```
 * 
 * @param config - Configuration options for the logging middleware
 * @returns A logging middleware instance
 */
export function createLoggingMiddleware<TInput = any, TOutput = any>(
  config: LoggingMiddlewareConfig = {}
): IMiddleware<TInput, TOutput> {
  const {
    logInput = true,
    logOutput = true,
    logExecutionTime = true,
    logErrors = true,
    sanitizeData = defaultSanitizeData,
    logger = defaultLogger,
    logLevel = 'info'
  } = config;
  
  const shouldLog = (level: 'info' | 'warn' | 'error'): boolean => {
    const levels = { info: 0, warn: 1, error: 2 };
    return levels[level] >= levels[logLevel];
  };
  
  return {
    beforeExecute(input: TInput, pipe: IPipe<any, any>): void {
      if (!shouldLog('info')) return;
      
      const pipeName = pipe.name || 'anonymous-pipe';
      
      if (logInput) {
        logger('info', `Pipe "${pipeName}" starting execution`, {
          input: sanitizeData(input)
        });
      } else {
        logger('info', `Pipe "${pipeName}" starting execution`);
      }
    },
    
    afterExecute(output: any, pipe: IPipe<any, any>, executionTime: number): void {
      if (!shouldLog('info')) return;
      
      const pipeName = pipe.name || 'anonymous-pipe';
      const logData: any = {};
      
      if (logOutput) {
        logData.output = sanitizeData(output);
      }
      
      if (logExecutionTime) {
        logData.executionTime = `${executionTime}ms`;
      }
      
      logger('info', `Pipe "${pipeName}" completed successfully`, logData);
    },
    
    onError(error: Error, pipe: IPipe<any, any>, input: any): void {
      if (!shouldLog('error')) return;
      
      const pipeName = pipe.name || 'anonymous-pipe';
      
      logger('error', `Pipe "${pipeName}" failed with error`, {
        error: {
          name: error.name,
          message: error.message,
          stack: error.stack
        },
        input: logInput ? sanitizeData(input) : undefined
      });
    }
  };
}

/**
 * Pre-configured logging middleware with sensible defaults.
 * 
 * @example
 * ```typescript
 * import { loggingMiddleware } from './middleware';
 * 
 * pipeline.addMiddleware(loggingMiddleware);
 * ```
 */
export const loggingMiddleware = createLoggingMiddleware();