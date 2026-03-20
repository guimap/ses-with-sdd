/**
 * Middleware composition system for pipeline pipes.
 * 
 * Provides utilities for composing multiple middlewares with proper
 * execution order, dependency resolution, and conditional execution.
 * 
 * @module middleware/composition
 */

import { IMiddleware, IPipe } from '../interfaces';

/**
 * Configuration for middleware composition.
 */
export interface MiddlewareCompositionConfig {
  /**
   * Execution order strategy.
   * - 'forward': Execute in registration order (pre) and reverse (post)
   * - 'dependency': Execute based on declared dependencies
   * - 'custom': Use custom ordering function
   * @default 'forward'
   */
  order?: 'forward' | 'dependency' | 'custom';
  
  /**
   * Custom ordering function.
   * Only used when order is 'custom'.
   */
  customOrder?: (middlewares: IMiddleware[]) => IMiddleware[];
  
  /**
   * Whether to stop execution on first error in pre-execute phase.
   * @default false
   */
  stopOnPreError?: boolean;
  
  /**
   * Whether to stop execution on first error in post-execute phase.
   * @default false
   */
  stopOnPostError?: boolean;
  
  /**
   * Context object shared across all composed middlewares.
   */
  sharedContext?: Record<string, any>;
}

/**
 * Middleware with dependency information.
 */
export interface MiddlewareWithDeps extends IMiddleware {
  /**
   * Unique identifier for the middleware.
   */
  id?: string;
  
  /**
   * Dependencies (middleware IDs) that must execute before this middleware.
   */
  dependsOn?: string[];
  
  /**
   * Whether this middleware is required.
   * @default true
   */
  required?: boolean;
  
  /**
   * Condition for executing this middleware.
   */
  condition?: (input: any, pipe: IPipe<any, any>) => boolean;
}

/**
 * Validates middleware dependencies and detects cycles.
 * 
 * @param middlewares - Array of middlewares with dependencies
 * @throws {Error} If there are dependency cycles or missing dependencies
 */
function validateDependencies(middlewares: MiddlewareWithDeps[]): void {
  const middlewareMap = new Map<string, MiddlewareWithDeps>();
  const graph = new Map<string, string[]>();
  
  // Build graph and map
  for (const mw of middlewares) {
    if (mw.id) {
      middlewareMap.set(mw.id, mw);
      graph.set(mw.id, mw.dependsOn || []);
    }
  }
  
  // Check for missing dependencies
  for (const [id, deps] of graph.entries()) {
    for (const dep of deps) {
      if (!middlewareMap.has(dep)) {
        throw new Error(`Middleware "${id}" depends on missing middleware "${dep}"`);
      }
    }
  }
  
  // Check for cycles using DFS
  const visited = new Set<string>();
  const recursionStack = new Set<string>();
  
  function hasCycle(node: string): boolean {
    if (recursionStack.has(node)) return true;
    if (visited.has(node)) return false;
    
    visited.add(node);
    recursionStack.add(node);
    
    const neighbors = graph.get(node) || [];
    for (const neighbor of neighbors) {
      if (hasCycle(neighbor)) {
        return true;
      }
    }
    
    recursionStack.delete(node);
    return false;
  }
  
  for (const node of graph.keys()) {
    if (hasCycle(node)) {
      throw new Error(`Circular dependency detected in middleware graph`);
    }
  }
}

/**
 * Topologically sorts middlewares based on dependencies.
 * 
 * @param middlewares - Array of middlewares with dependencies
 * @returns Sorted array of middlewares
 */
function topologicalSort(middlewares: MiddlewareWithDeps[]): IMiddleware[] {
  const middlewareMap = new Map<string, MiddlewareWithDeps>();
  const graph = new Map<string, string[]>();
  const inDegree = new Map<string, number>();
  
  // Initialize data structures
  for (const mw of middlewares) {
    if (mw.id) {
      middlewareMap.set(mw.id, mw);
      graph.set(mw.id, mw.dependsOn || []);
      inDegree.set(mw.id, 0);
    }
  }
  
  // Calculate in-degrees
  for (const [id, deps] of graph.entries()) {
    for (const dep of deps) {
      inDegree.set(dep, (inDegree.get(dep) || 0) + 1);
    }
  }
  
  // Find nodes with zero in-degree
  const queue: string[] = [];
  for (const [id, degree] of inDegree.entries()) {
    if (degree === 0) {
      queue.push(id);
    }
  }
  
  // Perform topological sort
  const sortedIds: string[] = [];
  while (queue.length > 0) {
    const id = queue.shift()!;
    sortedIds.push(id);
    
    for (const neighbor of graph.get(id) || []) {
      inDegree.set(neighbor, inDegree.get(neighbor)! - 1);
      if (inDegree.get(neighbor) === 0) {
        queue.push(neighbor);
      }
    }
  }
  
  // Check if all nodes were processed
  if (sortedIds.length !== middlewareMap.size) {
    throw new Error('Graph has cycles or missing nodes');
  }
  
  // Convert IDs back to middlewares
  const sortedMiddlewares: IMiddleware[] = [];
  for (const id of sortedIds) {
    sortedMiddlewares.push(middlewareMap.get(id)!);
  }
  
  // Add middlewares without IDs at the end
  for (const mw of middlewares) {
    if (!mw.id) {
      sortedMiddlewares.push(mw);
    }
  }
  
  return sortedMiddlewares;
}

/**
 * Composes multiple middlewares into a single middleware.
 * 
 * @example
 * ```typescript
 * const composed = composeMiddlewares([
 *   loggingMiddleware,
 *   validationMiddleware,
 *   transformationMiddleware
 * ], {
 *   order: 'dependency',
 *   stopOnPreError: true
 * });
 * 
 * pipeline.addMiddleware(composed);
 * ```
 * 
 * @param middlewares - Array of middlewares to compose
 * @param config - Composition configuration
 * @returns A single composed middleware
 */
export function composeMiddlewares(
  middlewares: (IMiddleware | MiddlewareWithDeps)[],
  config: MiddlewareCompositionConfig = {}
): IMiddleware {
  const {
    order = 'forward',
    customOrder,
    stopOnPreError = false,
    stopOnPostError = false,
    sharedContext = {}
  } = config;
  
  // Filter out undefined/null middlewares
  const validMiddlewares = middlewares.filter((mw): mw is IMiddleware | MiddlewareWithDeps => 
    mw !== null && mw !== undefined
  );
  
  // Apply ordering
  let orderedMiddlewares: IMiddleware[];
  
  switch (order) {
    case 'dependency':
      // Validate and sort by dependencies
      validateDependencies(validMiddlewares as MiddlewareWithDeps[]);
      orderedMiddlewares = topologicalSort(validMiddlewares as MiddlewareWithDeps[]);
      break;
      
    case 'custom':
      if (!customOrder) {
        throw new Error('customOrder function is required when order is "custom"');
      }
      orderedMiddlewares = customOrder(validMiddlewares);
      break;
      
    case 'forward':
    default:
      orderedMiddlewares = validMiddlewares;
      break;
  }
  
  return {
    beforeExecute(input: any, pipe: IPipe<any, any>): any | void {
      let currentInput = input;
      let lastError: Error | undefined;
      
      for (const middleware of orderedMiddlewares) {
        // Check condition for middleware with dependencies
        const mwWithDeps = middleware as MiddlewareWithDeps;
        if (mwWithDeps.condition && !mwWithDeps.condition(currentInput, pipe)) {
          continue;
        }
        
        if (middleware.beforeExecute) {
          try {
            const result = middleware.beforeExecute(currentInput, pipe);
            if (result !== undefined) {
              currentInput = result;
            }
          } catch (error) {
            lastError = error instanceof Error ? error : new Error(String(error));
            
            if (stopOnPreError) {
              throw lastError;
            }
            
            // Continue with next middleware, but preserve the error
            // The error will be thrown at the end if not handled
          }
        }
      }
      
      if (lastError && !stopOnPreError) {
        throw lastError;
      }
      
      return currentInput;
    },
    
    afterExecute(output: any, pipe: IPipe<any, any>, executionTime: number): any | void {
      let currentOutput = output;
      let lastError: Error | undefined;
      
      // Execute in reverse order for post-execution
      for (let i = orderedMiddlewares.length - 1; i >= 0; i--) {
        const middleware = orderedMiddlewares[i];
        
        // Check condition for middleware with dependencies
        const mwWithDeps = middleware as MiddlewareWithDeps;
        if (mwWithDeps.condition && !mwWithDeps.condition(currentOutput, pipe)) {
          continue;
        }
        
        if (middleware.afterExecute) {
          try {
            const result = middleware.afterExecute(currentOutput, pipe, executionTime);
            if (result !== undefined) {
              currentOutput = result;
            }
          } catch (error) {
            lastError = error instanceof Error ? error : new Error(String(error));
            
            if (stopOnPostError) {
              throw lastError;
            }
            
            // Continue with next middleware
          }
        }
      }
      
      if (lastError && !stopOnPostError) {
        throw lastError;
      }
      
      return currentOutput;
    },
    
    onError(error: Error, pipe: IPipe<any, any>, input: any): Error | void {
      let currentError = error;
      let errorHandled = false;
      
      // Execute error handlers in forward order
      for (const middleware of orderedMiddlewares) {
        if (middleware.onError) {
          try {
            const result = middleware.onError(currentError, pipe, input);
            if (result instanceof Error) {
              currentError = result;
            } else if (result !== undefined) {
              // Middleware handled the error
              errorHandled = true;
              break;
            }
          } catch (handlerError) {
            // If error handler itself throws, log it but continue with next handler
            console.error('Error handler failed:', handlerError);
          }
        }
      }
      
      if (errorHandled) {
        // Return the (potentially transformed) error to indicate it was handled
        return currentError;
      }
      
      // Re-throw if no handler dealt with it
      throw currentError;
    }
  };
}

/**
 * Creates a conditional middleware that only executes under certain conditions.
 * 
 * @example
 * ```typescript
 * const devMiddleware = createConditionalMiddleware(
 *   (input, pipe) => process.env.NODE_ENV === 'development',
 *   loggingMiddleware
 * );
 * ```
 * 
 * @param condition - Function that returns true if middleware should execute
 * @param middleware - The middleware to conditionally execute
 * @returns A conditional middleware
 */
export function createConditionalMiddleware(
  condition: (input: any, pipe: IPipe<any, any>) => boolean,
  middleware: IMiddleware
): IMiddleware {
  return {
    beforeExecute(input: any, pipe: IPipe<any, any>): any | void {
      if (condition(input, pipe) && middleware.beforeExecute) {
        return middleware.beforeExecute(input, pipe);
      }
      return;
    },
    
    afterExecute(output: any, pipe: IPipe<any, any>, executionTime: number): any | void {
      if (condition(output, pipe) && middleware.afterExecute) {
        return middleware.afterExecute(output, pipe, executionTime);
      }
      return;
    },
    
    onError(error: Error, pipe: IPipe<any, any>, input: any): Error | void {
      if (condition(input, pipe) && middleware.onError) {
        return middleware.onError(error, pipe, input);
      }
      return;
    }
  };
}

/**
 * Creates a middleware that executes only for specific pipe names.
 * 
 * @example
 * ```typescript
 * const validationPipeMiddleware = createPipeSpecificMiddleware(
 *   ['validation-pipe', 'user-validation'],
 *   loggingMiddleware
 * );
 * ```
 * 
 * @param pipeNames - Array of pipe names to target
 * @param middleware - The middleware to execute
 * @returns A pipe-specific middleware
 */
export function createPipeSpecificMiddleware(
  pipeNames: string[],
  middleware: IMiddleware
): IMiddleware {
  return createConditionalMiddleware(
    (_, pipe) => pipeNames.includes(pipe.name || ''),
    middleware
  );
}

/**
 * Creates a middleware that executes only for specific event types.
 * 
 * @example
 * ```typescript
 * const apiGatewayMiddleware = createEventTypeMiddleware(
 *   'api-gateway',
 *   transformationMiddleware
 * );
 * ```
 * 
 * @param eventType - Event type to target (e.g., 'api-gateway', 'sqs', 's3')
 * @param middleware - The middleware to execute
 * @returns An event-type-specific middleware
 */
export function createEventTypeMiddleware(
  eventType: string,
  middleware: IMiddleware
): IMiddleware {
  return createConditionalMiddleware(
    (input) => {
      // Check input structure for event type hints
      if (input && typeof input === 'object') {
        if (eventType === 'api-gateway' && ('httpMethod' in input || 'requestContext' in input)) {
          return true;
        }
        if (eventType === 'sqs' && ('Records' in input && Array.isArray(input.Records))) {
          return true;
        }
        if (eventType === 's3' && ('Records' in input && Array.isArray(input.Records))) {
          const firstRecord = input.Records[0];
          return firstRecord && 's3' in firstRecord;
        }
      }
      return false;
    },
    middleware
  );
}