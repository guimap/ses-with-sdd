/**
 * Core interfaces and types for the Lambda Pipeline structure.
 * 
 * This module defines the foundational contracts that enable type-safe,
 * composable pipeline architecture for AWS Lambda functions.
 * 
 * @module interfaces
 */

/**
 * Represents a processing unit in a pipeline that transforms input of type TInput
 * to output of type TOutput.
 * 
 * @template TInput - The type of input data the pipe accepts
 * @template TOutput - The type of output data the pipe produces
 * 
 * @example
 * ```typescript
 * const validationPipe: IPipe<UserInput, ValidatedUser> = {
 *   name: 'user-validation',
 *   description: 'Validates user input data',
 *   async execute(input: UserInput): Promise<ValidatedUser> {
 *     // Validation logic here
 *     return validatedUser;
 *   }
 * };
 * ```
 */
export interface IPipe<TInput = any, TOutput = any> {
  /**
   * Processes the input data and returns transformed output.
   * 
   * @param input - The input data to process
   * @returns Promise resolving to the transformed output
   * @throws {PipelineError} If processing fails
   */
  execute(input: TInput): Promise<TOutput>;

  /**
   * Optional name for identifying the pipe in logs and metrics.
   */
  name?: string;

  /**
   * Optional description of the pipe's purpose and behavior.
   */
  description?: string;
}

/**
 * Standardized error structure for pipeline failures.
 * 
 * Provides consistent error handling across all pipeline components
 * with detailed context for debugging and monitoring.
 */
export interface PipelineError extends Error {
  /**
   * Unique error code for programmatic handling.
   */
  code: string;

  /**
   * Human-readable error message.
   */
  message: string;

  /**
   * Original error that caused this pipeline error, if any.
   */
  cause?: Error;

  /**
   * Additional context data about the error.
   */
  context?: Record<string, any>;

  /**
   * Timestamp when the error occurred.
   */
  timestamp: Date;

  /**
   * Name of the pipe where the error occurred.
   */
  pipeName?: string;

  /**
   * Whether the error is recoverable.
   */
  recoverable: boolean;
}

/**
 * Metadata about pipeline execution for observability and debugging.
 */
export interface PipelineMetadata {
  /**
   * Total execution time in milliseconds.
   */
  executionTime: number;

  /**
   * Number of pipes that were executed.
   */
  pipeCount: number;

  /**
   * ISO timestamp when execution completed.
   */
  timestamp: string;

  /**
   * Optional unique identifier for the pipeline instance.
   */
  pipelineId?: string;

  /**
   * Individual execution times for each pipe.
   */
  pipeExecutionTimes?: Array<{
    pipeName: string;
    executionTime: number;
  }>;

  /**
   * Memory usage statistics.
   */
  memoryUsage?: {
    heapUsed: number;
    heapTotal: number;
    external: number;
  };
}

/**
 * Standardized result structure for all pipeline executions.
 * 
 * Provides consistent output format regardless of success or failure,
 * enabling uniform handling by different AWS event handlers.
 * 
 * @template T - The type of successful output data
 */
export interface PipelineResult<T = any> {
  /**
   * Whether the pipeline execution was successful.
   */
  success: boolean;

  /**
   * The output data from successful execution.
   * Only present when `success` is `true`.
   */
  data?: T;

  /**
   * Error details if execution failed.
   * Only present when `success` is `false`.
   */
  error?: PipelineError;

  /**
   * Execution metadata for observability.
   */
  metadata: PipelineMetadata;
}

/**
 * Base interface for pipeline middleware/interceptors.
 * 
 * Middleware can intercept pipeline execution before, after, or on error,
 * enabling cross-cutting concerns like logging, validation, and metrics.
 * 
 * @template TInput - The type of input data
 * @template TOutput - The type of output data
 */
export interface IMiddleware<TInput = any, TOutput = any> {
  /**
   * Called before pipe execution.
   * 
   * @param input - The input data
   * @param pipe - The pipe about to execute
   * @returns Potentially modified input or void
   */
  beforeExecute?(input: TInput, pipe: IPipe<any, any>): TInput | void;

  /**
   * Called after successful pipe execution.
   * 
   * @param output - The output data
   * @param pipe - The pipe that executed
   * @param executionTime - Time taken for execution in ms
   * @returns Potentially modified output or void
   */
  afterExecute?(output: any, pipe: IPipe<any, any>, executionTime: number): any | void;

  /**
   * Called when a pipe execution fails.
   * 
   * @param error - The error that occurred
   * @param pipe - The pipe that failed
   * @param input - The input data that caused the failure
   * @returns Potentially modified error or void
   */
  onError?(error: Error, pipe: IPipe<any, any>, input: any): Error | void;
}

/**
 * Interface for the main pipeline that orchestrates pipe execution.
 * 
 * @template TInput - The type of input data
 * @template TOutput - The type of output data
 */
export interface IPipeline<TInput = any, TOutput = any> {
  /**
   * Adds a pipe to the pipeline.
   * 
   * @param pipe - The pipe to add
   * @returns The pipeline instance for chaining
   * @throws {TypeError} If pipe types are incompatible
   */
  addPipe<TPipeOutput>(pipe: IPipe<any, TPipeOutput>): IPipeline<TInput, TPipeOutput>;

  /**
   * Executes the pipeline with the given input.
   * 
   * @param input - The input data to process
   * @returns Promise resolving to the pipeline result
   */
  execute(input: TInput): Promise<PipelineResult<TOutput>>;
}

/**
 * Interface for creating AWS Lambda handlers from pipelines.
 */
export interface ILambdaHandlerFactory {
  /**
   * Creates an API Gateway proxy handler from a pipeline.
   * 
   * @param pipeline - The pipeline to wrap
   * @returns AWS Lambda handler for API Gateway events
   */
  createApiGatewayHandler<TInput, TOutput>(
    pipeline: IPipeline<TInput, TOutput>
  ): (event: APIGatewayProxyEvent) => Promise<APIGatewayProxyResult>;

  /**
   * Creates an SQS event handler from a pipeline.
   * 
   * @param pipeline - The pipeline to wrap
   * @returns AWS Lambda handler for SQS events
   */
  createSqsHandler<TInput, TOutput>(
    pipeline: IPipeline<TInput, TOutput>
  ): (event: SQSEvent) => Promise<SQSHandlerResult>;

  /**
   * Creates an S3 event handler from a pipeline.
   * 
   * @param pipeline - The pipeline to wrap
   * @returns AWS Lambda handler for S3 events
   */
  createS3Handler<TInput, TOutput>(
    pipeline: IPipeline<TInput, TOutput>
  ): (event: S3Event) => Promise<S3HandlerResult>;
}

// AWS Event Types
// These are simplified versions for the pipeline context

/**
 * Simplified API Gateway Proxy Event for pipeline processing.
 */
export interface APIGatewayProxyEvent {
  body: string | null;
  headers: Record<string, string>;
  httpMethod: string;
  path: string;
  queryStringParameters: Record<string, string> | null;
  pathParameters: Record<string, string> | null;
  stageVariables: Record<string, string> | null;
  requestContext: {
    accountId: string;
    apiId: string;
    protocol: string;
    httpMethod: string;
    path: string;
    stage: string;
    requestId: string;
    requestTime: string;
    requestTimeEpoch: number;
  };
  resource: string;
  isBase64Encoded: boolean;
}

/**
 * Simplified API Gateway Proxy Result for pipeline responses.
 */
export interface APIGatewayProxyResult {
  statusCode: number;
  headers?: Record<string, string>;
  body: string;
  isBase64Encoded?: boolean;
}

/**
 * Simplified SQS Event for pipeline processing.
 */
export interface SQSEvent {
  Records: Array<{
    messageId: string;
    receiptHandle: string;
    body: string;
    attributes: Record<string, string>;
    messageAttributes: Record<string, any>;
    md5OfBody: string;
    eventSource: string;
    eventSourceARN: string;
    awsRegion: string;
  }>;
}

/**
 * SQS Handler Result with batch item failures support.
 */
export interface SQSHandlerResult {
  batchItemFailures: Array<{
    itemIdentifier: string;
  }>;
}

/**
 * Simplified S3 Event for pipeline processing.
 */
export interface S3Event {
  Records: Array<{
    eventVersion: string;
    eventSource: string;
    awsRegion: string;
    eventTime: string;
    eventName: string;
    userIdentity: {
      principalId: string;
    };
    requestParameters: {
      sourceIPAddress: string;
    };
    responseElements: {
      'x-amz-request-id': string;
      'x-amz-id-2': string;
    };
    s3: {
      s3SchemaVersion: string;
      configurationId: string;
      bucket: {
        name: string;
        ownerIdentity: {
          principalId: string;
        };
        arn: string;
      };
      object: {
        key: string;
        size: number;
        eTag: string;
        versionId?: string;
        sequencer: string;
      };
    };
  }>;
}

/**
 * S3 Handler Result with processing status.
 */
export interface S3HandlerResult {
  processedObjects: Array<{
    bucket: string;
    key: string;
    status: 'success' | 'error';
    error?: string;
  }>;
}

// Re-export utility types and functions
export * from './error';
export * from './types';