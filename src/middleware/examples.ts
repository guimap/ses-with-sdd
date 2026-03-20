/**
 * Examples demonstrating the middleware system usage.
 * 
 * @module middleware/examples
 */

import { IPipe } from '../interfaces';
import {
  createLoggingMiddleware,
  createValidationMiddleware,
  createTransformationMiddleware,
  createZodValidationMiddleware,
  createMetadataMiddleware,
  globalInterceptorRegistry,
  globalInterceptorMiddleware,
  composeMiddlewares,
  createConditionalMiddleware,
  createPipeSpecificMiddleware,
  createEventTypeMiddleware
} from './index';
import { z } from 'zod';

/**
 * Example 1: Basic middleware usage
 */
export function exampleBasicMiddleware(): void {
  console.log('=== Example 1: Basic Middleware Usage ===');
  
  // Create a simple pipe
  const uppercasePipe: IPipe<string, string> = {
    name: 'uppercase-pipe',
    async execute(input: string): Promise<string> {
      return input.toUpperCase();
    }
  };
  
  // Create logging middleware
  const loggingMiddleware = createLoggingMiddleware({
    logInput: true,
    logOutput: true,
    logExecutionTime: true
  });
  
  // Create validation middleware using Zod
  const stringSchema = z.string().min(1).max(100);
  const validationMiddleware = createZodValidationMiddleware(stringSchema);
  
  // Create transformation middleware
  const transformationMiddleware = createTransformationMiddleware({
    inputTransformer: (input: string) => input.trim(),
    outputTransformer: (output: string) => `Result: ${output}`
  });
  
  // Note: In a real pipeline, you would add these middlewares to the pipeline
  // pipeline.addMiddleware(loggingMiddleware);
  // pipeline.addMiddleware(validationMiddleware);
  // pipeline.addMiddleware(transformationMiddleware);
  
  console.log('Middlewares created successfully');
  console.log('1. Logging middleware: logs input/output/execution time');
  console.log('2. Validation middleware: validates input/output using Zod schema');
  console.log('3. Transformation middleware: trims input and formats output');
}

/**
 * Example 2: Composing multiple middlewares
 */
export function exampleMiddlewareComposition(): void {
  console.log('\n=== Example 2: Middleware Composition ===');
  
  // Create individual middlewares
  const loggingMiddleware = createLoggingMiddleware({
    logLevel: 'info'
  });
  
  const metadataMiddleware = createMetadataMiddleware({
    requestId: () => `req_${Date.now()}`,
    timestamp: () => new Date().toISOString()
  });
  
  // Compose them into a single middleware
  const composedMiddleware = composeMiddlewares([
    loggingMiddleware,
    metadataMiddleware
  ], {
    order: 'forward',
    stopOnPreError: true
  });
  
  console.log('Composed middleware created with:');
  console.log('1. Logging middleware (info level)');
  console.log('2. Metadata middleware (adds requestId and timestamp)');
  console.log('Execution order: forward (pre) / reverse (post)');
}

/**
 * Example 3: Conditional middleware
 */
export function exampleConditionalMiddleware(): void {
  console.log('\n=== Example 3: Conditional Middleware ===');
  
  const devLoggingMiddleware = createLoggingMiddleware({
    logInput: true,
    logOutput: true
  });
  
  // Only execute in development environment
  const conditionalMiddleware = createConditionalMiddleware(
    () => process.env.NODE_ENV === 'development',
    devLoggingMiddleware
  );
  
  // Only execute for specific pipe names
  const pipeSpecificMiddleware = createPipeSpecificMiddleware(
    ['validation-pipe', 'transformation-pipe'],
    devLoggingMiddleware
  );
  
  // Only execute for API Gateway events
  const eventTypeMiddleware = createEventTypeMiddleware(
    'api-gateway',
    devLoggingMiddleware
  );
  
  console.log('Conditional middlewares created:');
  console.log('1. Development environment only');
  console.log('2. Specific pipe names only');
  console.log('3. API Gateway events only');
}

/**
 * Example 4: Interceptor system
 */
export function exampleInterceptorSystem(): void {
  console.log('\n=== Example 4: Interceptor System ===');
  
  // Register interceptors for specific pipes
  globalInterceptorRegistry.register('validation-pipe', {
    preExecute: [
      (input, pipe) => {
        console.log(`[Interceptor] Before validation: ${pipe.name}`);
        return { ...input, validatedAt: new Date().toISOString() };
      }
    ],
    postExecute: [
      (output, pipe, time) => {
        console.log(`[Interceptor] Validation completed in ${time}ms`);
        return output;
      }
    ],
    onError: [
      (error, pipe, input) => {
        console.log(`[Interceptor] Validation error: ${error.message}`);
        // Transform error
        const transformedError = new Error(`Validation failed: ${error.message}`);
        (transformedError as any).originalError = error;
        return transformedError;
      }
    ]
  });
  
  console.log('Global interceptor registry configured for "validation-pipe"');
  console.log('Includes: pre-execute, post-execute, and error interceptors');
}

/**
 * Example 5: Complete middleware pipeline
 */
export function exampleCompletePipeline(): void {
  console.log('\n=== Example 5: Complete Middleware Pipeline ===');
  
  // User schema for validation
  const userSchema = z.object({
    id: z.string().uuid(),
    name: z.string().min(1).max(100),
    email: z.string().email(),
    age: z.number().min(0).max(150).optional()
  });
  
  // Create all middlewares
  const middlewares = [
    // 1. Logging (development only)
    createConditionalMiddleware(
      () => process.env.NODE_ENV === 'development',
      createLoggingMiddleware({ logLevel: 'info' })
    ),
    
    // 2. Metadata
    createMetadataMiddleware({
      requestId: () => `req_${Date.now()}`,
      timestamp: () => new Date().toISOString(),
      environment: process.env.NODE_ENV || 'unknown'
    }),
    
    // 3. Validation
    createZodValidationMiddleware(userSchema, {
      throwOnError: true,
      stripUnknown: true
    }),
    
    // 4. Transformation
    createTransformationMiddleware({
      inputTransformer: (input: any) => ({
        ...input,
        name: input.name.trim(),
        email: input.email.toLowerCase()
      }),
      outputTransformer: (output: any) => ({
        success: true,
        data: output,
        metadata: {
          processedAt: new Date().toISOString()
        }
      })
    }),
    
    // 5. Global interceptors
    globalInterceptorMiddleware
  ];
  
  // Compose with dependency ordering
  const middlewareWithDeps = [
    {
      ...middlewares[0],
      id: 'logging',
      dependsOn: []
    },
    {
      ...middlewares[1],
      id: 'metadata',
      dependsOn: ['logging']
    },
    {
      ...middlewares[2],
      id: 'validation',
      dependsOn: ['metadata']
    },
    {
      ...middlewares[3],
      id: 'transformation',
      dependsOn: ['validation']
    },
    {
      ...middlewares[4],
      id: 'interceptors',
      dependsOn: ['transformation']
    }
  ];
  
  const composed = composeMiddlewares(middlewareWithDeps, {
    order: 'dependency'
  });
  
  console.log('Complete middleware pipeline composed with:');
  console.log('1. Conditional logging (dev only)');
  console.log('2. Metadata enrichment');
  console.log('3. Zod validation');
  console.log('4. Data transformation');
  console.log('5. Global interceptors');
  console.log('Execution order based on dependencies');
}

/**
 * Run all examples
 */
export function runAllExamples(): void {
  console.log('Running middleware examples...\n');
  
  exampleBasicMiddleware();
  exampleMiddlewareComposition();
  exampleConditionalMiddleware();
  exampleInterceptorSystem();
  exampleCompletePipeline();
  
  console.log('\n=== All examples completed ===');
  console.log('\nUsage in a real pipeline:');
  console.log(`
import { Pipeline } from '../core/pipeline';
import { composedMiddleware } from './middleware/examples';

const pipeline = new Pipeline();
pipeline.addMiddleware(composedMiddleware);

// Add your pipes
pipeline.addPipe(...);

// Execute
const result = await pipeline.execute(input);
  `);
}

// Run examples if this file is executed directly
if (require.main === module) {
  runAllExamples();
}