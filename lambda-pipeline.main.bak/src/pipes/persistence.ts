/**
 * Persistence pipes for data storage and retrieval.
 * 
 * These pipes demonstrate how to interact with databases and other storage systems,
 * including create, read, update, delete (CRUD) operations with proper error handling.
 * 
 * @module pipes/persistence
 */

import { IPipe, PipelineError } from '../interfaces';

/**
 * User data for database persistence.
 */
export interface UserForPersistence {
  id?: string;
  email: string;
  name: string;
  age: number;
  preferences: Record<string, any>;
  metadata?: {
    createdAt?: string;
    updatedAt?: string;
    version?: number;
  };
}

/**
 * Database operation result.
 */
export interface PersistenceResult<T = any> {
  success: boolean;
  data?: T;
  operation: 'create' | 'read' | 'update' | 'delete' | 'upsert';
  affectedCount: number;
  metadata: {
    executionTime: number;
    timestamp: string;
    database?: string;
    table?: string;
    batchSize?: number;
  };
}

/**
 * Database configuration for persistence pipes.
 */
export interface DatabaseConfig {
  connectionString?: string;
  tableName: string;
  primaryKey?: string;
  timeoutMs?: number;
  maxRetries?: number;
}

/**
 * Default database configuration.
 */
const DEFAULT_DB_CONFIG: DatabaseConfig = {
  tableName: 'users',
  primaryKey: 'id',
  timeoutMs: 5000,
  maxRetries: 3
};

/**
 * Creates a pipe for saving user data to a database.
 * 
 * This pipe demonstrates:
 * - Database connection and disconnection
 * - Data validation before persistence
 * - Conflict resolution (upsert behavior)
 * - Transaction management
 * - Retry logic for transient failures
 * 
 * @param config - Database configuration
 * @returns A pipe that persists user data
 * 
 * @example
 * ```typescript
 * const userPersistencePipe = createUserPersistencePipe({
 *   tableName: 'users',
 *   timeoutMs: 10000
 * });
 * ```
 */
export function createUserPersistencePipe(
  config: Partial<DatabaseConfig> = {}
): IPipe<UserForPersistence, PersistenceResult<UserForPersistence>> {
  const fullConfig: DatabaseConfig = { ...DEFAULT_DB_CONFIG, ...config };
  
  return {
    name: 'user-persistence',
    description: `Persists user data to ${fullConfig.tableName} table`,
    
    async execute(input: UserForPersistence): Promise<PersistenceResult<UserForPersistence>> {
      const startTime = Date.now();
      
      try {
        // Validate input data
        if (!input.email || !input.name || input.email.trim() === '' || input.name.trim() === '') {
          const error: PipelineError = {
            name: 'ValidationError',
            message: 'User data missing required fields (email, name)',
            code: 'INVALID_USER_DATA',
            timestamp: new Date(),
            recoverable: false,
            context: { input }
          };
          throw error;
        }
        
        // Generate ID if not provided
        const userWithId = {
          ...input,
          id: input.id || generateUserId(input.email),
          metadata: {
            ...input.metadata,
            updatedAt: new Date().toISOString(),
            createdAt: input.metadata?.createdAt || new Date().toISOString(),
            version: (input.metadata?.version || 0) + 1
          }
        };
        
        // Simulate database operation with retry logic
        const result = await withRetry(
          () => simulateDatabaseUpsert(userWithId, fullConfig),
          fullConfig.maxRetries!
        );
        
        const executionTime = Date.now() - startTime;
        
        return {
          success: true,
          data: userWithId,
          operation: result.existed ? 'update' : 'create',
          affectedCount: 1,
          metadata: {
            executionTime,
            timestamp: new Date().toISOString(),
            database: 'mock-database',
            table: fullConfig.tableName
          }
        };
      } catch (error) {
        const executionTime = Date.now() - startTime;
        
        if (error && typeof error === 'object' && 'code' in error && error.code === 'INVALID_USER_DATA') {
          throw error; // Re-throw validation errors
        }
        
        const persistenceError: PipelineError = {
          name: 'PersistenceError',
          message: 'Failed to persist user data',
          code: 'DATABASE_ERROR',
          timestamp: new Date(),
          recoverable: isRecoverableDatabaseError(error),
          cause: error instanceof Error ? error : new Error(String(error)),
          context: { 
            input, 
            config: fullConfig,
            executionTime 
          }
        };
        throw persistenceError;
      }
    }
  };
}

/**
 * Creates a pipe for reading user data from a database.
 * 
 * @param config - Database configuration
 * @returns A pipe that reads user data
 * 
 * @example
 * ```typescript
 * const userReadPipe = createUserReadPipe({
 *   tableName: 'users'
 * });
 * ```
 */
export function createUserReadPipe(
  config: Partial<DatabaseConfig> = {}
): IPipe<string, PersistenceResult<UserForPersistence>> {
  const fullConfig: DatabaseConfig = { ...DEFAULT_DB_CONFIG, ...config };
  
  return {
    name: 'user-read',
    description: `Reads user data from ${fullConfig.tableName} table by ID`,
    
    async execute(userId: string): Promise<PersistenceResult<UserForPersistence>> {
      const startTime = Date.now();
      
      try {
        if (!userId) {
          const error: PipelineError = {
            name: 'ValidationError',
            message: 'User ID is required',
            code: 'MISSING_USER_ID',
            timestamp: new Date(),
            recoverable: false,
            context: { userId }
          };
          throw error;
        }
        
        // Simulate database read
        const userData = await withRetry(
          () => simulateDatabaseRead(userId, fullConfig),
          fullConfig.maxRetries!
        );
        
        const executionTime = Date.now() - startTime;
        
        if (!userData) {
          return {
            success: false,
            operation: 'read',
            affectedCount: 0,
            metadata: {
              executionTime,
              timestamp: new Date().toISOString(),
              database: 'mock-database',
              table: fullConfig.tableName
            }
          };
        }
        
        return {
          success: true,
          data: userData,
          operation: 'read',
          affectedCount: 1,
          metadata: {
            executionTime,
            timestamp: new Date().toISOString(),
            database: 'mock-database',
            table: fullConfig.tableName
          }
        };
      } catch (error) {
        const executionTime = Date.now() - startTime;
        
        const persistenceError: PipelineError = {
          name: 'PersistenceError',
          message: 'Failed to read user data',
          code: 'DATABASE_READ_ERROR',
          timestamp: new Date(),
          recoverable: isRecoverableDatabaseError(error),
          cause: error instanceof Error ? error : new Error(String(error)),
          context: { 
            userId, 
            config: fullConfig,
            executionTime 
          }
        };
        throw persistenceError;
      }
    }
  };
}

/**
 * Creates a pipe for deleting user data from a database.
 * 
 * @param config - Database configuration
 * @returns A pipe that deletes user data
 * 
 * @example
 * ```typescript
 * const userDeletePipe = createUserDeletePipe({
 *   tableName: 'users'
 * });
 * ```
 */
export function createUserDeletePipe(
  config: Partial<DatabaseConfig> = {}
): IPipe<string, PersistenceResult> {
  const fullConfig: DatabaseConfig = { ...DEFAULT_DB_CONFIG, ...config };
  
  return {
    name: 'user-delete',
    description: `Deletes user data from ${fullConfig.tableName} table by ID`,
    
    async execute(userId: string): Promise<PersistenceResult> {
      const startTime = Date.now();
      
      try {
        if (!userId) {
          const error: PipelineError = {
            name: 'ValidationError',
            message: 'User ID is required',
            code: 'MISSING_USER_ID',
            timestamp: new Date(),
            recoverable: false,
            context: { userId }
          };
          throw error;
        }
        
        // Simulate database delete
        const deleted = await withRetry(
          () => simulateDatabaseDelete(userId, fullConfig),
          fullConfig.maxRetries!
        );
        
        const executionTime = Date.now() - startTime;
        
        return {
          success: deleted,
          operation: 'delete',
          affectedCount: deleted ? 1 : 0,
          metadata: {
            executionTime,
            timestamp: new Date().toISOString(),
            database: 'mock-database',
            table: fullConfig.tableName
          }
        };
      } catch (error) {
        const executionTime = Date.now() - startTime;
        
        const persistenceError: PipelineError = {
          name: 'PersistenceError',
          message: 'Failed to delete user data',
          code: 'DATABASE_DELETE_ERROR',
          timestamp: new Date(),
          recoverable: isRecoverableDatabaseError(error),
          cause: error instanceof Error ? error : new Error(String(error)),
          context: { 
            userId, 
            config: fullConfig,
            executionTime 
          }
        };
        throw persistenceError;
      }
    }
  };
}

/**
 * Creates a pipe for batch operations on user data.
 * 
 * @param operation - Batch operation type
 * @param config - Database configuration
 * @returns A pipe that performs batch operations
 * 
 * @example
 * ```typescript
 * const batchCreatePipe = createBatchUserPipe('create', {
 *   tableName: 'users'
 * });
 * ```
 */
export function createBatchUserPipe(
  operation: 'create' | 'update' | 'delete',
  config: Partial<DatabaseConfig> = {}
): IPipe<UserForPersistence[], PersistenceResult<UserForPersistence[]>> {
  const fullConfig: DatabaseConfig = { ...DEFAULT_DB_CONFIG, ...config };
  
  return {
    name: `batch-user-${operation}`,
    description: `Performs batch ${operation} operations on ${fullConfig.tableName} table`,
    
    async execute(users: UserForPersistence[]): Promise<PersistenceResult<UserForPersistence[]>> {
      const startTime = Date.now();
      
      try {
        if (!Array.isArray(users) || users.length === 0) {
          const error: PipelineError = {
            name: 'ValidationError',
            message: 'Users array is required and cannot be empty',
            code: 'INVALID_USERS_ARRAY',
            timestamp: new Date(),
            recoverable: false,
            context: { usersCount: users?.length || 0 }
          };
          throw error;
        }
        
        // Validate each user
        for (const user of users) {
          if (!user.email || !user.name) {
            const error: PipelineError = {
              name: 'ValidationError',
              message: `User missing required fields (email: ${user.email}, name: ${user.name})`,
              code: 'INVALID_USER_IN_BATCH',
              timestamp: new Date(),
              recoverable: false,
              context: { user }
            };
            throw error;
          }
        }
        
        // Prepare users with IDs and metadata
        const preparedUsers = users.map(user => ({
          ...user,
          id: user.id || generateUserId(user.email),
          metadata: {
            ...user.metadata,
            updatedAt: new Date().toISOString(),
            createdAt: user.metadata?.createdAt || new Date().toISOString(),
            version: (user.metadata?.version || 0) + 1
          }
        }));
        
        // Simulate batch database operation
        const result = await withRetry(
          () => simulateBatchDatabaseOperation(preparedUsers, operation, fullConfig),
          fullConfig.maxRetries!
        );
        
        const executionTime = Date.now() - startTime;
        
        return {
          success: true,
          data: preparedUsers,
          operation,
          affectedCount: preparedUsers.length,
          metadata: {
            executionTime,
            timestamp: new Date().toISOString(),
            database: 'mock-database',
            table: fullConfig.tableName,
            batchSize: preparedUsers.length
          }
        };
      } catch (error) {
        const executionTime = Date.now() - startTime;
        
        if (error && typeof error === 'object' && 'code' in error && 
            (error.code === 'INVALID_USER_DATA' || error.code === 'INVALID_USER_IN_BATCH')) {
          throw error;
        }
        
        const persistenceError: PipelineError = {
          name: 'PersistenceError',
          message: `Failed to perform batch ${operation} operation`,
          code: `BATCH_${operation.toUpperCase()}_ERROR`,
          timestamp: new Date(),
          recoverable: isRecoverableDatabaseError(error),
          cause: error instanceof Error ? error : new Error(String(error)),
          context: { 
            usersCount: users.length,
            operation,
            config: fullConfig,
            executionTime 
          }
        };
        throw persistenceError;
      }
    }
  };
}

// Helper functions

/**
 * Generates a deterministic user ID from email.
 */
function generateUserId(email: string): string {
  // Simple hash function for demo purposes
  let hash = 0;
  for (let i = 0; i < email.length; i++) {
    hash = ((hash << 5) - hash) + email.charCodeAt(i);
    hash |= 0; // Convert to 32bit integer
  }
  return `user_${Math.abs(hash).toString(16)}`;
}

/**
 * Retry wrapper for database operations.
 */
async function withRetry<T>(
  operation: () => Promise<T>,
  maxRetries: number,
  delayMs: number = 100
): Promise<T> {
  let lastError: Error;
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      
      if (attempt === maxRetries || !isRecoverableDatabaseError(error)) {
        break;
      }
      
      // Exponential backoff
      const backoffDelay = delayMs * Math.pow(2, attempt - 1);
      await new Promise(resolve => setTimeout(resolve, backoffDelay));
    }
  }
  
  throw lastError!;
}

/**
 * Determines if a database error is recoverable (transient).
 */
function isRecoverableDatabaseError(error: any): boolean {
  // In a real implementation, this would check for specific error codes
  // like connection timeouts, deadlocks, etc.
  const errorMessage = error?.message?.toLowerCase() || '';
  return errorMessage.includes('timeout') ||
         errorMessage.includes('connection') ||
         errorMessage.includes('deadlock') ||
         errorMessage.includes('temporary');
}

// Mock database operations

/**
 * Simulates a database upsert operation.
 */
async function simulateDatabaseUpsert(
  user: UserForPersistence,
  config: DatabaseConfig
): Promise<{ existed: boolean }> {
  // Simulate database latency
  await new Promise(resolve => setTimeout(resolve, 50 + Math.random() * 100));
  
  // Simulate occasional failures
  if (Math.random() < 0.05) { // 5% failure rate
    throw new Error('Database connection timeout');
  }
  
  // Mock success
  return { existed: Math.random() < 0.5 };
}

/**
 * Simulates a database read operation.
 */
async function simulateDatabaseRead(
  userId: string,
  config: DatabaseConfig
): Promise<UserForPersistence | null> {
  await new Promise(resolve => setTimeout(resolve, 30 + Math.random() * 70));
  
  if (Math.random() < 0.1) { // 10% chance of not found
    return null;
  }
  
  // Mock user data
  return {
    id: userId,
    email: `user${userId.substring(5)}@example.com`,
    name: `User ${userId.substring(5)}`,
    age: 25 + Math.floor(Math.random() * 20),
    preferences: { theme: 'dark', notifications: true },
    metadata: {
      createdAt: new Date(Date.now() - 86400000 * 30).toISOString(), // 30 days ago
      updatedAt: new Date().toISOString(),
      version: 1
    }
  };
}

/**
 * Simulates a database delete operation.
 */
async function simulateDatabaseDelete(
  userId: string,
  config: DatabaseConfig
): Promise<boolean> {
  await new Promise(resolve => setTimeout(resolve, 40 + Math.random() * 80));
  
  // Simulate occasional failures
  if (Math.random() < 0.08) { // 8% failure rate
    throw new Error('Database constraint violation');
  }
  
  // 80% chance of successful deletion
  return Math.random() < 0.8;
}

/**
 * Simulates a batch database operation.
 */
async function simulateBatchDatabaseOperation(
  users: UserForPersistence[],
  operation: string,
  config: DatabaseConfig
): Promise<void> {
  await new Promise(resolve => setTimeout(resolve, 100 + users.length * 10));
  
  // Simulate occasional partial failures
  if (Math.random() < 0.03) { // 3% failure rate
    throw new Error('Batch operation failed due to database constraints');
  }
}