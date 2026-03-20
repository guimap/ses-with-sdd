/**
 * Validation middleware for pipeline pipes.
 * 
 * Provides input and output validation using Zod schemas or custom validation
 * functions, with configurable error handling and transformation.
 * 
 * @module middleware/validation
 */

import { IMiddleware, IPipe } from '../interfaces';
import { z, ZodSchema } from 'zod';

/**
 * Validation result indicating success or failure.
 */
export interface ValidationResult<T = any> {
  /**
   * Whether validation succeeded.
   */
  success: boolean;
  
  /**
   * Validated data (if successful).
   */
  data?: T;
  
  /**
   * Validation errors (if failed).
   */
  errors?: Array<{
    path: string;
    message: string;
    code?: string;
  }>;
}

/**
 * Validation function signature.
 */
export type Validator<T = any> = (data: T) => ValidationResult<T>;

/**
 * Configuration options for validation middleware.
 */
export interface ValidationMiddlewareConfig<TInput = any, TOutput = any> {
  /**
   * Input validation schema or function.
   */
  inputValidator?: ZodSchema<TInput> | Validator<TInput>;
  
  /**
   * Output validation schema or function.
   */
  outputValidator?: ZodSchema<TOutput> | Validator<TOutput>;
  
  /**
   * Whether to throw an error on validation failure.
   * @default true
   */
  throwOnError?: boolean;
  
  /**
   * Custom error factory for validation failures.
   * @param errors - Validation errors
   * @param data - The data that failed validation
   * @returns Error to throw
   */
  errorFactory?: (errors: ValidationResult['errors'], data: any) => Error;
  
  /**
   * Whether to transform data using Zod schema on successful validation.
   * Only applies when using Zod schemas.
   * @default true
   */
  transformData?: boolean;
  
  /**
   * Whether to strip unknown fields when using Zod schemas.
   * @default true
   */
  stripUnknown?: boolean;
}

/**
 * Default error factory for validation failures.
 */
const defaultErrorFactory = (errors: ValidationResult['errors'], data: any): Error => {
  const errorMessages = errors?.map(err => 
    `${err.path ? `Path "${err.path}": ` : ''}${err.message}`
  ).join('; ') || 'Validation failed';
  
  const error = new Error(`Validation error: ${errorMessages}`);
  (error as any).validationErrors = errors;
  (error as any).validationData = data;
  error.name = 'ValidationError';
  
  return error;
};

/**
 * Converts a Zod schema to a validator function.
 */
function zodToValidator<T>(schema: ZodSchema<T>): Validator<T> {
  return (data: T): ValidationResult<T> => {
    const result = schema.safeParse(data);
    
    if (result.success) {
      return {
        success: true,
        data: result.data
      };
    }
    
    return {
      success: false,
      errors: result.error.errors.map(err => ({
        path: err.path.join('.'),
        message: err.message,
        code: err.code
      }))
    };
  };
}

/**
 * Creates a validation middleware with the specified configuration.
 * 
 * @example
 * ```typescript
 * import { z } from 'zod';
 * 
 * const userSchema = z.object({
 *   id: z.string().uuid(),
 *   name: z.string().min(1),
 *   email: z.string().email()
 * });
 * 
 * const validationMiddleware = createValidationMiddleware({
 *   inputValidator: userSchema,
 *   outputValidator: (data) => {
 *     // Custom validation logic
 *     if (!data.id) {
 *       return { success: false, errors: [{ path: 'id', message: 'Required' }] };
 *     }
 *     return { success: true, data };
 *   }
 * });
 * 
 * pipeline.addMiddleware(validationMiddleware);
 * ```
 * 
 * @param config - Configuration options for the validation middleware
 * @returns A validation middleware instance
 */
export function createValidationMiddleware<TInput = any, TOutput = any>(
  config: ValidationMiddlewareConfig<TInput, TOutput> = {}
): IMiddleware<TInput, TOutput> {
  const {
    inputValidator,
    outputValidator,
    throwOnError = true,
    errorFactory = defaultErrorFactory,
    transformData = true,
    stripUnknown = true
  } = config;
  
  // Convert Zod schemas to validator functions
  const inputValidatorFn = inputValidator
    ? (inputValidator instanceof z.ZodSchema ? zodToValidator(inputValidator) : inputValidator)
    : undefined;
    
  const outputValidatorFn = outputValidator
    ? (outputValidator instanceof z.ZodSchema ? zodToValidator(outputValidator) : outputValidator)
    : undefined;
  
  return {
    beforeExecute(input: TInput, pipe: IPipe<any, any>): TInput | void {
      if (!inputValidatorFn) return;
      
      const result = inputValidatorFn(input);
      
      if (!result.success) {
        const error = errorFactory(result.errors, input);
        
        if (throwOnError) {
          throw error;
        }
        
        // If not throwing, we could return transformed input
        // but validation failed, so we return the original
        return input;
      }
      
      // Return validated (and potentially transformed) data
      return result.data;
    },
    
    afterExecute(output: any, pipe: IPipe<any, any>): any | void {
      if (!outputValidatorFn) return;
      
      const result = outputValidatorFn(output);
      
      if (!result.success) {
        const error = errorFactory(result.errors, output);
        
        if (throwOnError) {
          throw error;
        }
        
        // If not throwing, return the original output
        return output;
      }
      
      // Return validated (and potentially transformed) data
      return result.data;
    }
  };
}

/**
 * Creates a validation middleware from a Zod schema for both input and output.
 * 
 * @example
 * ```typescript
 * import { z } from 'zod';
 * 
 * const userSchema = z.object({
 *   id: z.string().uuid(),
 *   name: z.string().min(1)
 * });
 * 
 * const userValidationMiddleware = createZodValidationMiddleware(userSchema);
 * pipeline.addMiddleware(userValidationMiddleware);
 * ```
 * 
 * @param schema - Zod schema for validation
 * @param config - Additional configuration options
 * @returns A validation middleware instance
 */
export function createZodValidationMiddleware<T = any>(
  schema: ZodSchema<T>,
  config: Omit<ValidationMiddlewareConfig<T, T>, 'inputValidator' | 'outputValidator'> = {}
): IMiddleware<T, T> {
  return createValidationMiddleware({
    inputValidator: schema,
    outputValidator: schema,
    ...config
  });
}