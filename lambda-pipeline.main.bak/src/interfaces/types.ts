/**
 * Utility types for the Lambda Pipeline structure.
 * 
 * @module interfaces/types
 */

import { IPipe, PipelineResult } from './index';

/**
 * Extracts the input type from an IPipe.
 * 
 * @template T - The pipe type
 * 
 * @example
 * ```typescript
 * type Input = PipeInput<typeof validationPipe>; // UserInput
 * ```
 */
export type PipeInput<T extends IPipe<any, any>> = T extends IPipe<infer I, any> ? I : never;

/**
 * Extracts the output type from an IPipe.
 * 
 * @template T - The pipe type
 * 
 * @example
 * ```typescript
 * type Output = PipeOutput<typeof validationPipe>; // ValidatedUser
 * ```
 */
export type PipeOutput<T extends IPipe<any, any>> = T extends IPipe<any, infer O> ? O : never;

/**
 * Type guard to check if a pipe's output matches another pipe's input.
 * 
 * @template TFirst - The first pipe type
 * @template TSecond - The second pipe type
 */
export type PipesCompatible<TFirst extends IPipe<any, any>, TSecond extends IPipe<any, any>> =
  PipeOutput<TFirst> extends PipeInput<TSecond> ? true : false;

/**
 * Represents a chain of pipes where each pipe's output matches the next pipe's input.
 * 
 * @template TPipes - Tuple of pipe types
 * 
 * @example
 * ```typescript
 * type MyPipeline = PipeChain<[
 *   IPipe<UserInput, ValidatedUser>,
 *   IPipe<ValidatedUser, EnrichedUser>,
 *   IPipe<EnrichedUser, DatabaseUser>
 * ]>;
 * ```
 */
export type PipeChain<TPipes extends IPipe<any, any>[]> = {
  [K in keyof TPipes]: TPipes[K] extends IPipe<any, any> ? TPipes[K] : never;
} & {
  length: TPipes['length'];
};

/**
 * Extracts the final output type from a pipe chain.
 * 
 * @template TPipes - Tuple of pipe types
 */
export type ChainOutput<TPipes extends IPipe<any, any>[]> =
  TPipes extends [...any[], IPipe<any, infer LastOutput>] ? LastOutput : never;

/**
 * Extracts the initial input type from a pipe chain.
 * 
 * @template TPipes - Tuple of pipe types
 */
export type ChainInput<TPipes extends IPipe<any, any>[]> =
  TPipes extends [IPipe<infer FirstInput, any>, ...any[]] ? FirstInput : never;

/**
 * Configuration options for pipeline execution.
 */
export interface PipelineOptions {
  /**
   * Whether to enable detailed logging.
   */
  enableLogging?: boolean;

  /**
   * Whether to collect execution metrics.
   */
  collectMetrics?: boolean;

  /**
   * Timeout in milliseconds for the entire pipeline.
   */
  timeoutMs?: number;

  /**
   * Whether to continue execution on recoverable errors.
   */
  continueOnRecoverableError?: boolean;

  /**
   * Maximum number of retries for recoverable errors.
   */
  maxRetries?: number;

  /**
   * Custom pipeline identifier for tracing.
   */
  pipelineId?: string;
}

/**
 * Configuration for AWS Lambda handler creation.
 */
export interface HandlerConfig {
  /**
   * Whether to enable CORS headers for API Gateway responses.
   */
  enableCors?: boolean;

  /**
   * Custom CORS origin.
   */
  corsOrigin?: string;

  /**
   * Whether to parse request body as JSON automatically.
   */
  parseJsonBody?: boolean;

  /**
   * Custom error mapping for HTTP status codes.
   */
  errorStatusMapping?: Record<string, number>;

  /**
   * Whether to include execution metadata in responses.
   */
  includeMetadata?: boolean;

  /**
   * Custom headers to include in all responses.
   */
  defaultHeaders?: Record<string, string>;
}

/**
 * Type for async functions that can be used as pipes.
 */
export type AsyncPipeFunction<TInput, TOutput> = (input: TInput) => Promise<TOutput>;

/**
 * Type for sync functions that can be wrapped as async pipes.
 */
export type SyncPipeFunction<TInput, TOutput> = (input: TInput) => TOutput;

/**
 * Creates a pipe from an async function.
 * 
 * @param fn - The async function
 * @param name - Optional pipe name
 * @param description - Optional pipe description
 * @returns An IPipe wrapping the function
 */
export function createPipeFromAsyncFunction<TInput, TOutput>(
  fn: AsyncPipeFunction<TInput, TOutput>,
  name?: string,
  description?: string
): IPipe<TInput, TOutput> {
  return {
    name,
    description,
    execute: fn,
  };
}

/**
 * Creates a pipe from a sync function.
 * 
 * @param fn - The sync function
 * @param name - Optional pipe name
 * @param description - Optional pipe description
 * @returns An IPipe wrapping the function
 */
export function createPipeFromSyncFunction<TInput, TOutput>(
  fn: SyncPipeFunction<TInput, TOutput>,
  name?: string,
  description?: string
): IPipe<TInput, TOutput> {
  return {
    name,
    description,
    async execute(input: TInput): Promise<TOutput> {
      return fn(input);
    },
  };
}

/**
 * Type for middleware configuration.
 */
export interface MiddlewareConfig<TInput = any, TOutput = any> {
  /**
   * Middleware to apply before pipe execution.
   */
  before?: Array<(input: TInput, pipe: IPipe<any, any>) => TInput | void>;

  /**
   * Middleware to apply after successful pipe execution.
   */
  after?: Array<(output: any, pipe: IPipe<any, any>, executionTime: number) => any | void>;

  /**
   * Middleware to apply on pipe execution error.
   */
  onError?: Array<(error: Error, pipe: IPipe<any, any>, input: any) => Error | void>;
}

/**
 * Type for event parser functions.
 */
export type EventParser<TEvent, TOutput> = (event: TEvent) => Promise<TOutput> | TOutput;

/**
 * Type for response formatter functions.
 */
export type ResponseFormatter<TInput, TResponse> = (result: PipelineResult<TInput>) => Promise<TResponse> | TResponse;