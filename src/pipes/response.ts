/**
 * Response pipes for formatting and structuring pipeline outputs.
 * 
 * These pipes demonstrate how to format pipeline results for different consumers
 * (API Gateway, SQS, S3, etc.) with appropriate structure and metadata.
 * 
 * @module pipes/response
 */

import { IPipe, PipelineError, PipelineResult } from '../interfaces';

/**
 * Response formatting options.
 */
export interface ResponseFormatOptions {
  /**
   * Whether to include execution metadata in the response.
   */
  includeMetadata?: boolean;
  
  /**
   * Whether to include error details in the response.
   */
  includeErrorDetails?: boolean;
  
  /**
   * Custom status code mapping for errors.
   */
  statusCodeMapping?: Record<string, number>;
  
  /**
   * Custom headers to include in HTTP responses.
   */
  customHeaders?: Record<string, string>;
  
  /**
   * Whether to pretty-print JSON responses.
   */
  prettyPrint?: boolean;
  
  /**
   * Maximum depth for object serialization.
   */
  maxDepth?: number;
}

/**
 * API Gateway formatted response.
 */
export interface ApiGatewayResponse {
  statusCode: number;
  headers: Record<string, string>;
  body: string;
  isBase64Encoded: boolean;
}

/**
 * SQS batch response with item failures.
 */
export interface SqsBatchResponse {
  batchItemFailures: Array<{
    itemIdentifier: string;
  }>;
}

/**
 * S3 processing response.
 */
export interface S3ProcessingResponse {
  processedObjects: Array<{
    bucket: string;
    key: string;
    status: 'success' | 'error';
    error?: string;
  }>;
}

/**
 * Creates a pipe that formats pipeline results for API Gateway responses.
 * 
 * This pipe demonstrates:
 * - HTTP status code mapping based on result type
 * - Structured error responses
 * - CORS headers configuration
 * - JSON serialization with pretty printing option
 * - Base64 encoding for binary responses
 * 
 * @param options - Response formatting options
 * @returns A pipe that formats results for API Gateway
 * 
 * @example
 * ```typescript
 * const apiGatewayFormatter = createApiGatewayResponsePipe({
 *   includeMetadata: true,
 *   customHeaders: { 'X-Custom-Header': 'value' }
 * });
 * ```
 */
export function createApiGatewayResponsePipe<T>(
  options: ResponseFormatOptions = {}
): IPipe<PipelineResult<T>, ApiGatewayResponse> {
  const defaultOptions: ResponseFormatOptions = {
    includeMetadata: true,
    includeErrorDetails: process.env.NODE_ENV !== 'production',
    statusCodeMapping: {
      'VALIDATION_FAILED': 400,
      'AUTHENTICATION_FAILED': 401,
      'AUTHORIZATION_FAILED': 403,
      'NOT_FOUND': 404,
      'DATABASE_ERROR': 500,
      'EXTERNAL_SERVICE_ERROR': 502,
      'TIMEOUT': 504
    },
    customHeaders: {
      'Content-Type': 'application/json',
      'X-Content-Type-Options': 'nosniff'
    },
    prettyPrint: process.env.NODE_ENV !== 'production',
    maxDepth: 10
  };
  
  const mergedOptions = { ...defaultOptions, ...options };
  
  return {
    name: 'api-gateway-response-formatter',
    description: 'Formats pipeline results for API Gateway responses',
    
    async execute(result: PipelineResult<T>): Promise<ApiGatewayResponse> {
      try {
        const statusCode = determineStatusCode(result, mergedOptions);
        const headers = buildHeaders(mergedOptions);
        const body = formatResponseBody(result, mergedOptions);
        
        return {
          statusCode,
          headers,
          body,
          isBase64Encoded: false
        };
      } catch (error) {
        // If response formatting fails, return a generic error response
        const fallbackError: PipelineError = {
          name: 'ResponseFormatError',
          message: 'Failed to format response',
          code: 'RESPONSE_FORMAT_ERROR',
          timestamp: new Date(),
          recoverable: false,
          cause: error instanceof Error ? error : new Error(String(error))
        };
        
        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            'X-Content-Type-Options': 'nosniff'
          },
          body: JSON.stringify({
            success: false,
            error: {
              code: 'INTERNAL_SERVER_ERROR',
              message: 'An internal server error occurred'
            },
            metadata: {
              timestamp: new Date().toISOString()
            }
          }),
          isBase64Encoded: false
        };
      }
    }
  };
}

/**
 * Creates a pipe that formats pipeline results for SQS batch responses.
 * 
 * This pipe demonstrates:
 * - Batch item failure identification
 * - Partial success handling
 * - SQS-specific response format
 * - Error aggregation for batch processing
 * 
 * @returns A pipe that formats results for SQS
 * 
 * @example
 * ```typescript
 * const sqsFormatter = createSqsResponsePipe();
 * ```
 */
export function createSqsResponsePipe(): IPipe<PipelineResult<any>[], SqsBatchResponse> {
  return {
    name: 'sqs-response-formatter',
    description: 'Formats pipeline results for SQS batch responses',
    
    async execute(results: PipelineResult<any>[]): Promise<SqsBatchResponse> {
      const batchItemFailures: Array<{ itemIdentifier: string }> = [];
      
      // Assuming each result corresponds to an SQS message
      // In a real implementation, you'd need message IDs
      results.forEach((result, index) => {
        if (!result.success) {
          // Use index as item identifier if no message ID is available
          // In reality, you'd extract this from the original SQS message
          batchItemFailures.push({
            itemIdentifier: `message_${index}`
          });
        }
      });
      
      return { batchItemFailures };
    }
  };
}

/**
 * Creates a pipe that formats pipeline results for S3 processing responses.
 * 
 * This pipe demonstrates:
 * - Object-level success/failure tracking
 * - S3-specific metadata inclusion
 * - Batch processing status aggregation
 * 
 * @param bucketName - S3 bucket name (optional, can be extracted from input)
 * @returns A pipe that formats results for S3
 * 
 * @example
 * ```typescript
 * const s3Formatter = createS3ResponsePipe('my-bucket');
 * ```
 */
export function createS3ResponsePipe(
  bucketName?: string
): IPipe<Array<{ key: string; result: PipelineResult<any> }>, S3ProcessingResponse> {
  return {
    name: 's3-response-formatter',
    description: 'Formats pipeline results for S3 processing responses',
    
    async execute(processedObjects: Array<{ key: string; result: PipelineResult<any> }>): Promise<S3ProcessingResponse> {
      const responseObjects = processedObjects.map(obj => ({
        bucket: bucketName || 'unknown-bucket',
        key: obj.key,
        status: obj.result.success ? 'success' : 'error' as 'success' | 'error',
        error: obj.result.error?.message
      }));
      
      return { processedObjects: responseObjects };
    }
  };
}

/**
 * Creates a pipe that wraps any pipeline result in a standardized success envelope.
 * 
 * This pipe demonstrates:
 * - Success response normalization
 * - Metadata enrichment
 * - Data transformation for client consumption
 * 
 * @param options - Response formatting options
 * @returns A pipe that creates success envelopes
 * 
 * @example
 * ```typescript
 * const successEnveloper = createSuccessEnvelopePipe({
 *   includeMetadata: true
 * });
 * ```
 */
export function createSuccessEnvelopePipe<T>(
  options: ResponseFormatOptions = {}
): IPipe<T, { success: true; data: T; metadata?: any }> {
  return {
    name: 'success-envelope-formatter',
    description: 'Wraps successful results in a standardized envelope',
    
    async execute(data: T): Promise<{ success: true; data: T; metadata?: any }> {
      const response: { success: true; data: T; metadata?: any } = {
        success: true,
        data
      };
      
      if (options.includeMetadata) {
        response.metadata = {
          timestamp: new Date().toISOString(),
          format: 'success-envelope'
        };
      }
      
      return response;
    }
  };
}

/**
 * Creates a pipe that transforms pipeline errors into user-friendly error responses.
 * 
 * This pipe demonstrates:
 * - Error sanitization for production
 * - User-friendly error messages
 * - Error code mapping
 * - Error context preservation (when safe)
 * 
 * @param options - Response formatting options
 * @returns A pipe that creates error responses
 * 
 * @example
 * ```typescript
 * const errorFormatter = createErrorResponsePipe({
 *   includeErrorDetails: false // Don't expose internal details in production
 * });
 * ```
 */
export function createErrorResponsePipe(
  options: ResponseFormatOptions = {}
): IPipe<PipelineError, { success: false; error: any; metadata?: any }> {
  return {
    name: 'error-response-formatter',
    description: 'Transforms pipeline errors into user-friendly error responses',
    
    async execute(error: PipelineError): Promise<{ success: false; error: any; metadata?: any }> {
      const isProduction = process.env.NODE_ENV === 'production';
      const includeDetails = options.includeErrorDetails !== undefined 
        ? options.includeErrorDetails 
        : !isProduction;
      
      const errorResponse: any = {
        code: error.code,
        message: error.message
      };
      
      if (includeDetails) {
        // Include additional details in non-production environments
        if (error.context) {
          errorResponse.context = sanitizeErrorContext(error.context);
        }
        if (error.cause) {
          errorResponse.cause = {
            message: error.cause.message,
            name: error.cause.name
          };
        }
      }
      
      const response: { success: false; error: any; metadata?: any } = {
        success: false,
        error: errorResponse
      };
      
      if (options.includeMetadata) {
        response.metadata = {
          timestamp: error.timestamp.toISOString(),
          recoverable: error.recoverable,
          pipeName: error.pipeName
        };
      }
      
      return response;
    }
  };
}

/**
 * Creates a pipe that conditionally formats responses based on the result type.
 * 
 * This pipe demonstrates:
 * - Conditional response formatting
 * - Result type detection
 * - Dynamic format selection
 * 
 * @param formatters - Map of formatter pipes for different result types
 * @param defaultFormatter - Default formatter for unknown result types
 * @returns A pipe that dynamically formats responses
 * 
 * @example
 * ```typescript
 * const dynamicFormatter = createDynamicResponsePipe({
 *   'api-gateway': createApiGatewayResponsePipe(),
 *   'sqs': createSqsResponsePipe()
 * }, createSuccessEnvelopePipe());
 * ```
 */
export function createDynamicResponsePipe(
  formatters: Record<string, IPipe<any, any>>,
  defaultFormatter: IPipe<any, any>
): IPipe<{ type: string; data: any }, any> {
  return {
    name: 'dynamic-response-formatter',
    description: 'Dynamically formats responses based on result type',
    
    async execute(input: { type: string; data: any }): Promise<any> {
      const formatter = formatters[input.type] || defaultFormatter;
      return formatter.execute(input.data);
    }
  };
}

// Helper functions

/**
 * Determines the appropriate HTTP status code for a pipeline result.
 */
function determineStatusCode<T>(
  result: PipelineResult<T>,
  options: ResponseFormatOptions
): number {
  if (result.success) {
    return 200; // OK
  }
  
  if (result.error) {
    // Check custom status code mapping
    if (options.statusCodeMapping && result.error.code in options.statusCodeMapping) {
      return options.statusCodeMapping[result.error.code];
    }
    
    // Default mappings based on error type
    if (result.error.code.startsWith('VALIDATION_')) {
      return 400; // Bad Request
    }
    if (result.error.code.startsWith('AUTHENTICATION_')) {
      return 401; // Unauthorized
    }
    if (result.error.code.startsWith('AUTHORIZATION_')) {
      return 403; // Forbidden
    }
    if (result.error.code === 'NOT_FOUND') {
      return 404; // Not Found
    }
    if (result.error.recoverable) {
      return 503; // Service Unavailable (for retryable errors)
    }
  }
  
  return 500; // Internal Server Error (default)
}

/**
 * Builds HTTP headers for the response.
 */
function buildHeaders(options: ResponseFormatOptions): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Content-Type-Options': 'nosniff'
  };
  
  // Add CORS headers if enabled
  if (options.customHeaders?.['Access-Control-Allow-Origin']) {
    headers['Access-Control-Allow-Origin'] = options.customHeaders['Access-Control-Allow-Origin'];
    headers['Access-Control-Allow-Credentials'] = 'true';
    headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization';
    headers['Access-Control-Allow-Methods'] = 'GET, POST, PUT, DELETE, OPTIONS';
  }
  
  // Add custom headers
  if (options.customHeaders) {
    Object.assign(headers, options.customHeaders);
  }
  
  return headers;
}

/**
 * Formats the response body based on the pipeline result and options.
 */
function formatResponseBody<T>(
  result: PipelineResult<T>,
  options: ResponseFormatOptions
): string {
  const response: any = {
    success: result.success
  };
  
  if (result.success) {
    response.data = result.data;
  } else if (result.error) {
    response.error = {
      code: result.error.code,
      message: result.error.message
    };
    
    if (options.includeErrorDetails) {
      if (result.error.context) {
        response.error.context = sanitizeErrorContext(result.error.context);
      }
      if (result.error.cause) {
        response.error.cause = {
          message: result.error.cause.message,
          name: result.error.cause.name
        };
      }
    }
  }
  
  if (options.includeMetadata && result.metadata) {
    response.metadata = {
      executionTime: result.metadata.executionTime,
      pipeCount: result.metadata.pipeCount,
      timestamp: result.metadata.timestamp
    };
  }
  
  const jsonString = options.prettyPrint
    ? JSON.stringify(response, null, 2)
    : JSON.stringify(response);
  
  return jsonString;
}

/**
 * Sanitizes error context to remove sensitive information.
 */
function sanitizeErrorContext(context: Record<string, any>): Record<string, any> {
  const sanitized: Record<string, any> = { ...context };
  
  // Remove potentially sensitive fields
  const sensitiveFields = [
    'password', 'token', 'secret', 'key', 'credential',
    'authorization', 'cookie', 'session'
  ];
  
  for (const field of sensitiveFields) {
    if (sanitized[field] !== undefined) {
      sanitized[field] = '[REDACTED]';
    }
  }
  
  // Recursively sanitize nested objects
  for (const [key, value] of Object.entries(sanitized)) {
    if (value && typeof value === 'object' && !Array.isArray(value) && !(value instanceof Date)) {
      sanitized[key] = sanitizeErrorContext(value);
    }
  }
  
  return sanitized;
}

/**
 * Creates a pipe that logs response details before returning them.
 * 
 * @param logger - Optional custom logger function
 * @returns A pipe that logs responses
 * 
 * @example
 * ```typescript
 * const loggingResponsePipe = createLoggingResponsePipe((level, message, data) => {
 *   console.log(`[${level}] ${message}`, data);
 * });
 * ```
 */
export function createLoggingResponsePipe<T>(
  logger?: (level: string, message: string, data: any) => void
): IPipe<T, T> {
  const log = logger || ((level, message, data) => {
    console.log(`[Response ${level}] ${message}`, data);
  });
  
  return {
    name: 'response-logger',
    description: 'Logs response details before returning them',
    
    async execute(response: T): Promise<T> {
      try {
        const responseType = typeof response;
        const responseSize = JSON.stringify(response).length;
        
        log('INFO', `Response prepared`, {
          type: responseType,
          size: responseSize,
          timestamp: new Date().toISOString()
        });
        
        // Log additional details for error responses
        if (response && typeof response === 'object' && 'success' in response) {
          const anyResponse = response as any;
          if (!anyResponse.success && anyResponse.error) {
            log('WARN', `Error response generated`, {
              errorCode: anyResponse.error.code,
              errorMessage: anyResponse.error.message
            });
          }
        }
      } catch (loggingError) {
        // Don't let logging errors break the response
        console.warn('Failed to log response:', loggingError);
      }
      
      return response;
    }
  };
}