/**
 * Interceptor system for pipeline pipes.
 * 
 * Provides fine-grained control over individual pipe execution with
 * pre-execution, post-execution, and error interceptors that can
 * modify data, cancel execution, or transform errors.
 * 
 * @module middleware/interceptors
 */

import { IMiddleware, IPipe } from '../interfaces';

/**
 * Interceptor function for pre-execution phase.
 * Can modify input or cancel execution.
 */
export type PreExecuteInterceptor<TInput = any> = (
  input: TInput,
  pipe: IPipe<any, any>
) => TInput | { cancel: true; reason?: string } | void;

/**
 * Interceptor function for post-execution phase.
 * Can modify output or throw errors based on output.
 */
export type PostExecuteInterceptor<TOutput = any> = (
  output: TOutput,
  pipe: IPipe<any, any>,
  executionTime: number
) => TOutput | void;

/**
 * Interceptor function for error handling phase.
 * Can transform errors or decide if pipeline should continue.
 */
export type ErrorInterceptor = (
  error: Error,
  pipe: IPipe<any, any>,
  input: any
) => Error | { continue: true; transformedError?: Error } | void;

/**
 * Configuration for pipe-specific interceptors.
 */
export interface PipeInterceptorConfig<TInput = any, TOutput = any> {
  /**
   * Pre-execution interceptors for this pipe.
   * Executed in order before the pipe's execute method.
   */
  preExecute?: PreExecuteInterceptor<TInput>[];
  
  /**
   * Post-execution interceptors for this pipe.
   * Executed in reverse order after the pipe's execute method.
   */
  postExecute?: PostExecuteInterceptor<TOutput>[];
  
  /**
   * Error interceptors for this pipe.
   * Executed when the pipe throws an error.
   */
  onError?: ErrorInterceptor[];
  
  /**
   * Whether interceptors should be inherited by nested pipes.
   * @default false
   */
  inheritToNestedPipes?: boolean;
  
  /**
   * Context object passed to all interceptors.
   */
  context?: Record<string, any>;
}

/**
 * Registry for managing pipe-specific interceptors.
 */
export class InterceptorRegistry {
  private interceptors = new Map<string, PipeInterceptorConfig>();
  
  /**
   * Registers interceptors for a specific pipe.
   * 
   * @param pipeName - Name of the pipe (or pipe instance)
   * @param config - Interceptor configuration
   */
  register(pipeName: string | IPipe, config: PipeInterceptorConfig): void {
    const name = typeof pipeName === 'string' ? pipeName : pipeName.name || 'anonymous';
    this.interceptors.set(name, config);
  }
  
  /**
   * Gets interceptors for a specific pipe.
   * 
   * @param pipe - The pipe instance
   * @returns Interceptor configuration or undefined
   */
  get(pipe: IPipe): PipeInterceptorConfig | undefined {
    const name = pipe.name || 'anonymous';
    return this.interceptors.get(name);
  }
  
  /**
   * Checks if a pipe has registered interceptors.
   * 
   * @param pipe - The pipe instance
   * @returns True if interceptors are registered
   */
  has(pipe: IPipe): boolean {
    const name = pipe.name || 'anonymous';
    return this.interceptors.has(name);
  }
  
  /**
   * Removes interceptors for a specific pipe.
   * 
   * @param pipeName - Name of the pipe (or pipe instance)
   */
  remove(pipeName: string | IPipe): void {
    const name = typeof pipeName === 'string' ? pipeName : pipeName.name || 'anonymous';
    this.interceptors.delete(name);
  }
  
  /**
   * Clears all registered interceptors.
   */
  clear(): void {
    this.interceptors.clear();
  }
}

/**
 * Creates an interceptor middleware that uses the provided registry.
 * 
 * @example
 * ```typescript
 * const registry = new InterceptorRegistry();
 * 
 * registry.register('validation-pipe', {
 *   preExecute: [
 *     (input, pipe) => {
 *       console.log(`Validating input for ${pipe.name}`);
 *       return input;
 *     }
 *   ],
 *   postExecute: [
 *     (output, pipe, time) => {
 *       console.log(`Validation completed in ${time}ms`);
 *       return output;
 *     }
 *   ]
 * });
 * 
 * const interceptorMiddleware = createInterceptorMiddleware(registry);
 * pipeline.addMiddleware(interceptorMiddleware);
 * ```
 * 
 * @param registry - Interceptor registry to use
 * @returns An interceptor middleware instance
 */
export function createInterceptorMiddleware(
  registry: InterceptorRegistry
): IMiddleware {
  return {
    beforeExecute(input: any, pipe: IPipe<any, any>): any | void {
      const config = registry.get(pipe);
      if (!config?.preExecute?.length) return;
      
      let currentInput = input;
      
      for (const interceptor of config.preExecute) {
        const result = interceptor(currentInput, pipe);
        
        if (result && typeof result === 'object' && 'cancel' in result) {
          // Execution cancelled
          throw new Error(
            `Pipe execution cancelled by pre-execute interceptor: ${result.reason || 'No reason provided'}`
          );
        }
        
        if (result !== undefined) {
          currentInput = result;
        }
      }
      
      return currentInput;
    },
    
    afterExecute(output: any, pipe: IPipe<any, any>, executionTime: number): any | void {
      const config = registry.get(pipe);
      if (!config?.postExecute?.length) return;
      
      let currentOutput = output;
      
      // Execute in reverse order (like middleware composition)
      for (let i = config.postExecute.length - 1; i >= 0; i--) {
        const interceptor = config.postExecute[i];
        const result = interceptor(currentOutput, pipe, executionTime);
        
        if (result !== undefined) {
          currentOutput = result;
        }
      }
      
      return currentOutput;
    },
    
    onError(error: Error, pipe: IPipe<any, any>, input: any): Error | void {
      const config = registry.get(pipe);
      if (!config?.onError?.length) return;
      
      let currentError = error;
      let shouldContinue = false;
      
      for (const interceptor of config.onError) {
        const result = interceptor(currentError, pipe, input);
        
        if (result && typeof result === 'object' && 'continue' in result) {
          // Error handled, pipeline should continue
          shouldContinue = true;
          if (result.transformedError) {
            currentError = result.transformedError;
          }
          break;
        }
        
        if (result instanceof Error) {
          currentError = result;
        }
      }
      
      if (shouldContinue) {
        // Return the transformed error to be handled by the pipeline
        return currentError;
      }
      
      // Re-throw the (potentially transformed) error
      throw currentError;
    }
  };
}

/**
 * Creates a conditional interceptor that only executes under certain conditions.
 * 
 * @example
 * ```typescript
 * const devOnlyInterceptor = createConditionalInterceptor(
 *   (input, pipe) => process.env.NODE_ENV === 'development',
 *   {
 *     preExecute: [
 *       (input, pipe) => {
 *         console.log(`[DEV] Executing ${pipe.name}`);
 *         return input;
 *       }
 *     ]
 *   }
 * );
 * ```
 * 
 * @param condition - Function that returns true if interceptors should execute
 * @param config - Interceptor configuration
 * @returns A conditional interceptor configuration
 */
export function createConditionalInterceptor(
  condition: (input: any, pipe: IPipe<any, any>) => boolean,
  config: PipeInterceptorConfig
): PipeInterceptorConfig {
  return {
    preExecute: config.preExecute?.map(interceptor => (input, pipe) => {
      if (condition(input, pipe)) {
        return interceptor(input, pipe);
      }
      return input;
    }),
    
    postExecute: config.postExecute?.map(interceptor => (output, pipe, time) => {
      if (condition(output, pipe)) {
        return interceptor(output, pipe, time);
      }
      return output;
    }),
    
    onError: config.onError?.map(interceptor => (error, pipe, input) => {
      if (condition(input, pipe)) {
        return interceptor(error, pipe, input);
      }
      return error;
    }),
    
    inheritToNestedPipes: config.inheritToNestedPipes,
    context: config.context
  };
}

/**
 * Global interceptor registry instance.
 */
export const globalInterceptorRegistry = new InterceptorRegistry();

/**
 * Global interceptor middleware using the global registry.
 * 
 * @example
 * ```typescript
 * import { globalInterceptorMiddleware } from './middleware/interceptors';
 * 
 * pipeline.addMiddleware(globalInterceptorMiddleware);
 * 
 * // Later, register interceptors for specific pipes
 * globalInterceptorRegistry.register('my-pipe', {
 *   preExecute: [(input) => ({ ...input, timestamp: Date.now() })]
 * });
 * ```
 */
export const globalInterceptorMiddleware = createInterceptorMiddleware(globalInterceptorRegistry);