/**
 * Utility functions for creating and handling pipeline errors.
 * 
 * @module interfaces/error
 */

import { PipelineError, PipelineMetadata, PipelineResult } from './index';

/**
 * Creates a standardized pipeline error with proper context.
 * 
 * @param code - Unique error code for programmatic handling
 * @param message - Human-readable error message
 * @param options - Additional error options
 * @returns A properly constructed PipelineError
 * 
 * @example
 * ```typescript
 * // Create a validation error
 * const error = createPipelineError(
 *   'VALIDATION_FAILED',
 *   'User input validation failed',
 *   {
 *     cause: originalError,
 *     context: { field: 'email', value: 'invalid@email' },
 *     pipeName: 'user-validation',
 *     recoverable: true
 *   }
 * );
 * ```
 */
export function createPipelineError(
  code: string,
  message: string,
  options: {
    cause?: Error;
    context?: Record<string, any>;
    pipeName?: string;
    recoverable?: boolean;
  } = {}
): PipelineError {
  const error = new Error(message) as PipelineError;
  
  error.code = code;
  error.name = 'PipelineError';
  error.cause = options.cause;
  error.context = options.context;
  error.pipeName = options.pipeName;
  error.recoverable = options.recoverable ?? false;
  error.timestamp = new Date();
  
  // Preserve stack trace
  if (options.cause?.stack) {
    error.stack = `${error.stack}\nCaused by: ${options.cause.stack}`;
  }
  
  return error;
}

/**
 * Common error codes for pipeline operations.
 */
export const PipelineErrorCodes = {
  // Validation errors
  VALIDATION_FAILED: 'VALIDATION_FAILED',
  INVALID_INPUT: 'INVALID_INPUT',
  MISSING_REQUIRED_FIELD: 'MISSING_REQUIRED_FIELD',
  
  // Transformation errors
  TRANSFORMATION_FAILED: 'TRANSFORMATION_FAILED',
  TYPE_MISMATCH: 'TYPE_MISMATCH',
  
  // External service errors
  EXTERNAL_SERVICE_ERROR: 'EXTERNAL_SERVICE_ERROR',
  NETWORK_ERROR: 'NETWORK_ERROR',
  TIMEOUT: 'TIMEOUT',
  
  // Pipeline execution errors
  PIPE_EXECUTION_FAILED: 'PIPE_EXECUTION_FAILED',
  PIPELINE_CONFIGURATION_ERROR: 'PIPELINE_CONFIGURATION_ERROR',
  TYPE_SAFETY_VIOLATION: 'TYPE_SAFETY_VIOLATION',
  
  // Middleware errors
  MIDDLEWARE_ERROR: 'MIDDLEWARE_ERROR',
  INTERCEPTOR_ERROR: 'INTERCEPTOR_ERROR',
  
  // Handler errors
  EVENT_PARSING_ERROR: 'EVENT_PARSING_ERROR',
  RESPONSE_FORMATTING_ERROR: 'RESPONSE_FORMATTING_ERROR',
  
  // System errors
  UNEXPECTED_ERROR: 'UNEXPECTED_ERROR',
  RESOURCE_EXHAUSTED: 'RESOURCE_EXHAUSTED',
} as const;

/**
 * Type for pipeline error codes.
 */
export type PipelineErrorCode = typeof PipelineErrorCodes[keyof typeof PipelineErrorCodes];

/**
 * Checks if an error is a PipelineError.
 * 
 * @param error - The error to check
 * @returns True if the error is a PipelineError
 */
export function isPipelineError(error: any): error is PipelineError {
  return (
    error instanceof Error &&
    'code' in error &&
    'timestamp' in error &&
    'recoverable' in error
  );
}

/**
 * Creates a success pipeline result.
 * 
 * @param data - The successful output data
 * @param metadata - Execution metadata
 * @returns A PipelineResult with success: true
 */
export function createSuccessResult<T>(
  data: T,
  metadata: Omit<PipelineMetadata, 'timestamp'> & { timestamp?: string }
): PipelineResult<T> {
  return {
    success: true,
    data,
    error: undefined,
    metadata: {
      timestamp: new Date().toISOString(),
      ...metadata,
    },
  };
}

/**
 * Creates an error pipeline result.
 * 
 * @param error - The pipeline error
 * @param metadata - Execution metadata
 * @returns A PipelineResult with success: false
 */
export function createErrorResult(
  error: PipelineError,
  metadata: Omit<PipelineMetadata, 'timestamp'> & { timestamp?: string }
): PipelineResult {
  return {
    success: false,
    data: undefined,
    error,
    metadata: {
      timestamp: new Date().toISOString(),
      ...metadata,
    },
  };
}