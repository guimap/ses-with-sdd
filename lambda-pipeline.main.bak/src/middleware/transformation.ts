/**
 * Transformation middleware for pipeline pipes.
 * 
 * Provides data transformation capabilities for input and output,
 * enabling data normalization, enrichment, and format conversion.
 * 
 * @module middleware/transformation
 */

import { IMiddleware, IPipe } from '../interfaces';

/**
 * Transformation function signature.
 */
export type Transformer<T = any, R = any> = (data: T) => R;

/**
 * Configuration options for transformation middleware.
 */
export interface TransformationMiddlewareConfig<TInput = any, TOutput = any> {
  /**
   * Input transformation function.
   * Transforms input before pipe execution.
   */
  inputTransformer?: Transformer<TInput, TInput>;
  
  /**
   * Output transformation function.
   * Transforms output after pipe execution.
   */
  outputTransformer?: Transformer<TOutput, TOutput>;
  
  /**
   * Whether to apply transformation only on successful execution.
   * @default true
   */
  transformOnSuccessOnly?: boolean;
  
  /**
   * Error transformation function.
   * Transforms errors before they are thrown.
   */
  errorTransformer?: Transformer<Error, Error>;
  
  /**
   * Context object passed to transformation functions.
   */
  context?: Record<string, any>;
}

/**
 * Creates a transformation middleware with the specified configuration.
 * 
 * @example
 * ```typescript
 * const transformationMiddleware = createTransformationMiddleware({
 *   inputTransformer: (input) => {
 *     // Normalize input data
 *     return {
 *       ...input,
 *       timestamp: new Date().toISOString()
 *     };
 *   },
 *   outputTransformer: (output) => {
 *     // Format output data
 *     return {
 *       success: true,
 *       data: output
 *     };
 *   }
 * });
 * 
 * pipeline.addMiddleware(transformationMiddleware);
 * ```
 * 
 * @param config - Configuration options for the transformation middleware
 * @returns A transformation middleware instance
 */
export function createTransformationMiddleware<TInput = any, TOutput = any>(
  config: TransformationMiddlewareConfig<TInput, TOutput> = {}
): IMiddleware<TInput, TOutput> {
  const {
    inputTransformer,
    outputTransformer,
    transformOnSuccessOnly = true,
    errorTransformer,
    context = {}
  } = config;
  
  return {
    beforeExecute(input: TInput, pipe: IPipe<any, any>): TInput | void {
      if (!inputTransformer) return;
      
      try {
        return inputTransformer(input);
      } catch (error) {
        // If transformation fails, we could either:
        // 1. Throw the error (fail fast)
        // 2. Return original input (continue with untransformed data)
        // 3. Transform the error
        
        const transformationError = new Error(
          `Input transformation failed for pipe "${pipe.name || 'anonymous'}": ${error instanceof Error ? error.message : String(error)}`
        );
        (transformationError as any).cause = error;
        (transformationError as any).context = context;
        
        throw transformationError;
      }
    },
    
    afterExecute(output: any, pipe: IPipe<any, any>): any | void {
      if (!outputTransformer) return;
      
      // Only transform if successful or if we're transforming regardless of success
      if (transformOnSuccessOnly || output !== undefined) {
        try {
          return outputTransformer(output);
        } catch (error) {
          const transformationError = new Error(
            `Output transformation failed for pipe "${pipe.name || 'anonymous'}": ${error instanceof Error ? error.message : String(error)}`
          );
          (transformationError as any).cause = error;
          (transformationError as any).context = context;
          
          throw transformationError;
        }
      }
      
      return output;
    },
    
    onError(error: Error, pipe: IPipe<any, any>, input: any): Error | void {
      if (!errorTransformer) return;
      
      try {
        const transformedError = errorTransformer(error);
        
        // Preserve original error as cause if not already present
        if (transformedError !== error && !(transformedError as any).cause) {
          (transformedError as any).cause = error;
        }
        
        // Add context information
        if (!(transformedError as any).context) {
          (transformedError as any).context = {
            pipeName: pipe.name || 'anonymous',
            input,
            ...context
          };
        }
        
        return transformedError;
      } catch (transformationError) {
        // If error transformation fails, return the original error
        console.error('Error transformation failed:', transformationError);
        return error;
      }
    }
  };
}

/**
 * Creates a transformation middleware that maps input/output using a mapper function.
 * 
 * @example
 * ```typescript
 * const userMapper = (data) => ({
 *   id: data.userId,
 *   fullName: `${data.firstName} ${data.lastName}`,
 *   email: data.emailAddress.toLowerCase()
 * });
 * 
 * const mappingMiddleware = createMappingMiddleware(userMapper);
 * pipeline.addMiddleware(mappingMiddleware);
 * ```
 * 
 * @param mapper - Function that maps input to output
 * @param config - Additional configuration options
 * @returns A transformation middleware instance
 */
export function createMappingMiddleware<TInput = any, TOutput = any>(
  mapper: Transformer<TInput, TOutput>,
  config: Omit<TransformationMiddlewareConfig<TInput, TOutput>, 'inputTransformer' | 'outputTransformer'> = {}
): IMiddleware<TInput, TOutput> {
  return createTransformationMiddleware({
    inputTransformer: mapper,
    ...config
  });
}

/**
 * Creates a transformation middleware that adds metadata to input/output.
 * 
 * @example
 * ```typescript
 * const metadataMiddleware = createMetadataMiddleware({
 *   timestamp: () => new Date().toISOString(),
 *   requestId: () => crypto.randomUUID(),
 *   environment: process.env.NODE_ENV
 * });
 * 
 * pipeline.addMiddleware(metadataMiddleware);
 * ```
 * 
 * @param metadata - Metadata to add (can be values or functions)
 * @param config - Additional configuration options
 * @returns A transformation middleware instance
 */
export function createMetadataMiddleware(
  metadata: Record<string, any | (() => any)>,
  config: Omit<TransformationMiddlewareConfig, 'inputTransformer' | 'outputTransformer'> = {}
): IMiddleware {
  const inputTransformer = (input: any): any => {
    if (input && typeof input === 'object') {
      const enriched = { ...input };
      
      for (const [key, value] of Object.entries(metadata)) {
        if (!(key in enriched)) {
          enriched[key] = typeof value === 'function' ? value() : value;
        }
      }
      
      return enriched;
    }
    
    return input;
  };
  
  const outputTransformer = (output: any): any => {
    if (output && typeof output === 'object') {
      const enriched = { ...output };
      
      for (const [key, value] of Object.entries(metadata)) {
        if (!(key in enriched)) {
          enriched[key] = typeof value === 'function' ? value() : value;
        }
      }
      
      return enriched;
    }
    
    return output;
  };
  
  return createTransformationMiddleware({
    inputTransformer,
    outputTransformer,
    ...config
  });
}