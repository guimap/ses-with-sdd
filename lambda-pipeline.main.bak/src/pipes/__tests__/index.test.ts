/**
 * Tests for the example pipes.
 * 
 * @module pipes/__tests__
 */

import {
  createUserValidationPipe,
  createNumericValidationPipe,
  createStringValidationPipe,
  createRequiredFieldsValidationPipe,
  UserInput
} from '../validation';
import {
  createUserTransformationPipe,
  createCaseConversionPipe,
  createPropertyFilterPipe,
  createValueMapperPipe,
  createObjectFlattenPipe,
  RawUserData
} from '../transformation';
import {
  createUserEnrichmentPipe,
  createGeolocationEnrichmentPipe,
  createBusinessContextEnrichmentPipe,
  UserForEnrichment
} from '../enrichment';
import {
  createUserPersistencePipe,
  createUserReadPipe,
  createUserDeletePipe,
  createBatchUserPipe,
  UserForPersistence
} from '../persistence';
import {
  createApiGatewayResponsePipe,
  createSqsResponsePipe,
  createS3ResponsePipe,
  createSuccessEnvelopePipe,
  createErrorResponsePipe,
  createLoggingResponsePipe
} from '../response';
import { PipelineResult } from '../../interfaces';

describe('Validation Pipes', () => {
  describe('createUserValidationPipe', () => {
    it('should validate valid user input', async () => {
      const pipe = createUserValidationPipe();
      const input: UserInput = {
        email: 'test@example.com',
        name: 'Test User',
        age: 25,
        preferences: { theme: 'dark' }
      };
      
      const result = await pipe.execute(input);
      
      expect(result.isValid).toBe(true);
      expect(result.validationErrors).toHaveLength(0);
      expect(result.email).toBe('test@example.com/);
      expect(result.name).toBe('Test User/);
    });
    
    it('should reject invalid email format', async () => {
      const pipe = createUserValidationPipe();
      const input: UserInput = {
        email: 'invalid-email',
        name: 'Test User'
      };
      
      await expect(pipe.execute(input)).rejects.toThrow(/'VALIDATION_FAILED/);
    });
    
    it('should reject name that is too short', async () => {
      const pipe = createUserValidationPipe();
      const input: UserInput = {
        email: 'test@example.com',
        name: 'A'
      };
      
      await expect(pipe.execute(input)).rejects.toThrow(/'VALIDATION_FAILED/);
    });
    
    it('should use default age when not provided', async () => {
      const pipe = createUserValidationPipe();
      const input: UserInput = {
        email: 'test@example.com',
        name: 'Test User'
      };
      
      const result = await pipe.execute(input);
      expect(result.age).toBe(18); // Default age
    });
  });
  
  describe('createNumericValidationPipe', () => {
    it('should accept value within range', async () => {
      const pipe = createNumericValidationPipe(0, 100, 'score/);
      const result = await pipe.execute(50);
      expect(result).toBe(50);
    });
    
    it('should reject value below minimum', async () => {
      const pipe = createNumericValidationPipe(0, 100, 'score/);
      await expect(pipe.execute(-10)).rejects.toThrow(/'OUT_OF_RANGE/);
    });
    
    it('should reject value above maximum', async () => {
      const pipe = createNumericValidationPipe(0, 100, 'score/);
      await expect(pipe.execute(150)).rejects.toThrow(/'OUT_OF_RANGE/);
    });
    
    it('should reject non-numeric input', async () => {
      const pipe = createNumericValidationPipe(0, 100, 'score/);
      // Cast to any to test invalid input
      await expect(pipe.execute('not a number' as any)).rejects.toThrow(/'INVALID_NUMBER/);
    });
  });
  
  describe('createStringValidationPipe', () => {
    it('should accept string matching pattern', async () => {
      const pipe = createStringValidationPipe(
        /^[A-Z][a-z]+$/,
        'Must start with uppercase letter',
        'name'
      );
      const result = await pipe.execute('John/);
      expect(result).toBe('John/);
    });
    
    it('should reject string not matching pattern', async () => {
      const pipe = createStringValidationPipe(
        /^[A-Z][a-z]+$/,
        'Must start with uppercase letter',
        'name'
      );
      await expect(pipe.execute('john')).rejects.toThrow(/'INVALID_FORMAT/);
    });
    
    it('should trim input', async () => {
      const pipe = createStringValidationPipe(
        /^test$/,
        'Must be "test"',
        'value'
      );
      const result = await pipe.execute('  test  /);
      expect(result).toBe('test/);
    });
  });
  
  describe('createRequiredFieldsValidationPipe', () => {
    it('should accept object with all required fields', async () => {
      const pipe = createRequiredFieldsValidationPipe(['id', 'name'], 'user/);
      const input = { id: '123', name: 'Test', extra: 'field' };
      const result = await pipe.execute(input);
      expect(result).toEqual(input);
    });
    
    it('should reject object missing required fields', async () => {
      const pipe = createRequiredFieldsValidationPipe(['id', 'name'], 'user/);
      const input = { id: '123' }; // Missing 'name'
      await expect(pipe.execute(input)).rejects.toThrow(/'MISSING_REQUIRED_FIELDS/);
    });
    
    it('should reject empty string as missing field', async () => {
      const pipe = createRequiredFieldsValidationPipe(['name'], 'user/);
      const input = { name: '' };
      await expect(pipe.execute(input)).rejects.toThrow(/'MISSING_REQUIRED_FIELDS/);
    });
  });
});

describe('Transformation Pipes', () => {
  describe('createUserTransformationPipe', () => {
    it('should transform raw user data', async () => {
      const pipe = createUserTransformationPipe();
      const input: RawUserData = {
        firstName: 'John',
        lastName: 'Doe',
        birthDate: '1990-01-01',
        rawPreferences: '{"theme": "dark"}'
      };
      
      const result = await pipe.execute(input);
      
      expect(result.fullName).toBe('John Doe/);
      expect(result.age).toBeGreaterThan(30); // Based on 1990 birth year
      expect(result.preferences).toEqual({ theme: 'dark' });
      expect(result.metadata.sourceFormat).toBe('raw-user-data/);
    });
    
    it('should handle invalid JSON preferences gracefully', async () => {
      const pipe = createUserTransformationPipe();
      const input: RawUserData = {
        firstName: 'John',
        lastName: 'Doe',
        birthDate: '1990-01-01',
        rawPreferences: 'invalid-json'
      };
      
      const result = await pipe.execute(input);
      expect(result.preferences).toEqual({});
    });
  });
  
  describe('createCaseConversionPipe', () => {
    it('should convert camelCase to snake_case', async () => {
      const pipe = createCaseConversionPipe('camel', 'snake/);
      const input = { firstName: 'John', lastName: 'Doe' };
      const result = await pipe.execute(input);
      
      expect(result).toEqual({ first_name: 'John', last_name: 'Doe' });
    });
    
    it('should convert snake_case to camelCase', async () => {
      const pipe = createCaseConversionPipe('snake', 'camel/);
      const input = { first_name: 'John', last_name: 'Doe' };
      const result = await pipe.execute(input);
      
      expect(result).toEqual({ firstName: 'John', lastName: 'Doe' });
    });
    
    it('should handle empty object', async () => {
      const pipe = createCaseConversionPipe('camel', 'snake/);
      const result = await pipe.execute({});
      expect(result).toEqual({});
    });
  });
  
  describe('createPropertyFilterPipe', () => {
    it('should whitelist specified properties', async () => {
      const pipe = createPropertyFilterPipe('whitelist', ['id', 'name']);
      const input = { id: '123', name: 'Test', secret: 'data', extra: 'field' };
      const result = await pipe.execute(input);
      
      expect(result).toEqual({ id: '123', name: 'Test' });
      expect(result.secret).toBeUndefined();
      expect(result.extra).toBeUndefined();
    });
    
    it('should blacklist specified properties', async () => {
      const pipe = createPropertyFilterPipe('blacklist', ['password', 'token']);
      const input = { id: '123', name: 'Test', password: 'secret', token: 'abc' };
      const result = await pipe.execute(input);
      
      expect(result).toEqual({ id: '123', name: 'Test' });
      expect(result.password).toBeUndefined();
      expect(result.token).toBeUndefined();
    });
    
    it('should handle empty filter lists', async () => {
      const whitelistPipe = createPropertyFilterPipe('whitelist', []);
      const blacklistPipe = createPropertyFilterPipe('blacklist', []);
      const input = { a: 1, b: 2 };
      
      expect(await whitelistPipe.execute(input)).toEqual({});
      expect(await blacklistPipe.execute(input)).toEqual(input);
    });
  });
  
  describe('createValueMapperPipe', () => {
    it('should apply mapper function to all values', async () => {
      const pipe = createValueMapperPipe(
        (value) => typeof value === 'string' ? value.toUpperCase() : value,
        'uppercase'
      );
      const input = { name: 'john', age: 30, active: true };
      const result = await pipe.execute(input);
      
      expect(result).toEqual({ name: 'JOHN', age: 30, active: true });
    });
    
    it('should pass key to mapper function', async () => {
      const pipe = createValueMapperPipe(
        (value, key) => `${key}:${value}`,
        'key-value'
      );
      const input = { name: 'John', age: 30 };
      const result = await pipe.execute(input);
      
      expect(result).toEqual({ name: 'name:John', age: 'age:30' });
    });
  });
  
  describe('createObjectFlattenPipe', () => {
    it('should flatten nested objects', async () => {
      const pipe = createObjectFlattenPipe();
      const input = {
        user: {
          name: 'John',
          address: {
            city: 'NYC',
            zip: '10001'
          }
        },
        metadata: {
          created: '2024-01-01'
        }
      };
      
      const result = await pipe.execute(input);
      
      expect(result).toEqual({
        'user.name': 'John',
        'user.address.city': 'NYC',
        'user.address.zip': '10001',
        'metadata.created': '2024-01-01'
      });
    });
    
    it('should use custom separator', async () => {
      const pipe = createObjectFlattenPipe('_/);
      const input = { a: { b: { c: 1 } } };
      const result = await pipe.execute(input);
      
      expect(result).toEqual({ 'a_b_c': 1 });
    });
    
    it('should not flatten arrays or dates', async () => {
      const pipe = createObjectFlattenPipe();
      const date = new Date();
      const input = {
        array: [1, 2, 3],
        date: date,
        nested: { value: 'test' }
      };
      
      const result = await pipe.execute(input);
      
      expect(result['array']).toEqual([1, 2, 3]);
      expect(result['date']).toBe(date);
      expect(result['nested.value']).toBe('test/);
    });
  });
});

describe('Enrichment Pipes', () => {
  describe('createUserEnrichmentPipe', () => {
    it('should enrich user data', async () => {
      const pipe = createUserEnrichmentPipe();
      const input: UserForEnrichment = {
        id: 'user-123',
        email: 'test@example.com',
        name: 'Test User',
        location: 'New York'
      };
      
      const result = await pipe.execute(input);
      
      expect(result.id).toBe('user-123/);
      expect(result.externalData).toBeDefined();
      expect(result.metadata.enrichmentSources).toBeInstanceOf(Array);
      expect(result.metadata.enrichmentTimestamp).toBeDefined();
    });
    
    it('should handle missing location gracefully', async () => {
      const pipe = createUserEnrichmentPipe();
      const input: UserForEnrichment = {
        id: 'user-123',
        email: 'test@example.com',
        name: 'Test User'
        // No location
      };
      
      const result = await pipe.execute(input);
      
      expect(result.externalData.weather).toBeUndefined();
      expect(result.metadata.enrichmentSources).not.toContain('weather-api/);
    });
  });
  
  describe('createGeolocationEnrichmentPipe', () => {
    it('should enrich with geolocation data', async () => {
      const pipe = createGeolocationEnrichmentPipe('ip/);
      const input = { ipAddress: '192.168.1.1' };
      
      const result = await pipe.execute(input);
      
      expect(result.geolocation).toBeDefined();
      expect(result.geolocation.country).toBe('United States/);
      expect(result._enrichment.source).toBe('ip/);
    });
    
    it('should handle missing location data', async () => {
      const pipe = createGeolocationEnrichmentPipe('ip/);
      const input = {}; // No ipAddress
      
      const result = await pipe.execute(input);
      
      expect(result.geolocation).toBeUndefined();
      expect(result._enrichment.geolocation).toBeNull();
      expect(result._enrichment.note).toContain('No location data/);
    });
  });
  
  describe('createBusinessContextEnrichmentPipe', () => {
    it('should enrich with customer context', async () => {
      const pipe = createBusinessContextEnrichmentPipe('customer/);
      const input = { customerId: 'cust-123' };
      
      const result = await pipe.execute(input);
      
      expect(result.businessContext).toBeDefined();
      expect(result.businessContext.type).toBe('customer/);
      expect(result.businessContext.data.tier).toBeDefined();
    });
    
    it('should handle missing identifier', async () => {
      const pipe = createBusinessContextEnrichmentPipe('customer/);
      const input = {}; // No customerId
      
      const result = await pipe.execute(input);
      
      expect(result.businessContext).toBeUndefined();
      expect(result._enrichment.note).toContain('No customer identifier/);
    });
  });
});

describe('Persistence Pipes', () => {
  describe('createUserPersistencePipe', () => {
    it('should persist user data', async () => {
      const pipe = createUserPersistencePipe({ tableName: 'users' });
      const input: UserForPersistence = {
        email: 'test@example.com',
        name: 'Test User',
        age: 30,
        preferences: { theme: 'dark' }
      };
      
      const result = await pipe.execute(input);
      
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data!.id).toBeDefined();
      expect(result.operation).toMatch(/create|update/);
      expect(result.affectedCount).toBe(1);
      expect(result.metadata.table).toBe('users/);
    });
    
    it('should reject invalid user data', async () => {
      const pipe = createUserPersistencePipe({ tableName: 'users' });
      const input: UserForPersistence = {
        email: '', // Empty email
        name: 'Test User',
        age: 30,
        preferences: {}
      };
      
      await expect(pipe.execute(input)).rejects.toThrow(/'INVALID_USER_DATA/);
    });
    
    it('should generate ID if not provided', async () => {
      const pipe = createUserPersistencePipe({ tableName: 'users' });
      const input: UserForPersistence = {
        email: 'test@example.com',
        name: 'Test User',
        age: 30,
        preferences: {}
      };
      
      const result = await pipe.execute(input);
      expect(result.data!.id).toMatch(/^user_[a-f0-9]+$/);
    });
  });
  
  describe('createUserReadPipe', () => {
    it('should read user data', async () => {
      const pipe = createUserReadPipe({ tableName: 'users' });
      const result = await pipe.execute('user-123/);
      
      // Mock implementation returns data 90% of the time
      if (result.success) {
        expect(result.data).toBeDefined();
        expect(result.data!.id).toBe('user-123/);
        expect(result.affectedCount).toBe(1);
      } else {
        expect(result.affectedCount).toBe(0);
      }
    });
    
    it('should reject empty user ID', async () => {
      const pipe = createUserReadPipe({ tableName: 'users' });
      await expect(pipe.execute('')).rejects.toThrow(/'MISSING_USER_ID/);
    });
  });
  
  describe('createUserDeletePipe', () => {
    it('should delete user data', async () => {
      const pipe = createUserDeletePipe({ tableName: 'users' });
      const result = await pipe.execute('user-123/);
      
      expect(result.operation).toBe('delete/);
      // Mock returns true 80% of the time
      if (result.success) {
        expect(result.affectedCount).toBe(1);
      } else {
        expect(result.affectedCount).toBe(0);
      }
    });
    
    it('should reject empty user ID', async () => {
      const pipe = createUserDeletePipe({ tableName: 'users' });
      await expect(pipe.execute('')).rejects.toThrow(/'MISSING_USER_ID/);
    });
  });
  
  describe('createBatchUserPipe', () => {
    it('should batch create users', async () => {
      const pipe = createBatchUserPipe('create', { tableName: 'users' });
      const users: UserForPersistence[] = [
        { email: 'user1@example.com', name: 'User One', age: 25, preferences: {} },
        { email: 'user2@example.com', name: 'User Two', age: 30, preferences: {} }
      ];
      
      const result = await pipe.execute(users);
      
      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(2);
      expect(result.operation).toBe('create/);
      expect(result.affectedCount).toBe(2);
      expect(result.metadata).toHaveProperty('batchSize', 2);
    });
    
    it('should reject empty users array', async () => {
      const pipe = createBatchUserPipe('create', { tableName: 'users' });
      await expect(pipe.execute([])).rejects.toThrow(/'INVALID_USERS_ARRAY/);
    });
    
    it('should reject invalid user in batch', async () => {
      const pipe = createBatchUserPipe('create', { tableName: 'users' });
      const users: UserForPersistence[] = [
        { email: 'user1@example.com', name: 'User One', age: 25, preferences: {} },
        { email: '', name: 'Invalid User', age: 30, preferences: {} } // Empty email
      ];
      
      await expect(pipe.execute(users)).rejects.toThrow(/'INVALID_USER_IN_BATCH/);
    });
  });
});

describe('Response Pipes', () => {
  describe('createApiGatewayResponsePipe', () => {
    it('should format successful result', async () => {
      const pipe = createApiGatewayResponsePipe();
      const result: PipelineResult<{ message: string }> = {
        success: true,
        data: { message: 'Hello' },
        metadata: {
          executionTime: 100,
          pipeCount: 3,
          timestamp: '2024-03-19T12:00:00Z'
        }
      };
      
      const response = await pipe.execute(result);
      
      expect(response.statusCode).toBe(200);
      expect(response.headers['Content-Type']).toBe('application/json/);
      expect(JSON.parse(response.body)).toEqual({
        success: true,
        data: { message: 'Hello' },
        metadata: {
          executionTime: 100,
          pipeCount: 3,
          timestamp: '2024-03-19T12:00:00Z'
        }
      });
    });
    
    it('should format error result', async () => {
      const pipe = createApiGatewayResponsePipe({ includeErrorDetails: true });
      const result: PipelineResult = {
        success: false,
        error: {
          name: 'ValidationError',
          message: 'Invalid input',
          code: 'VALIDATION_FAILED',
          timestamp: new Date('2024-03-19T12:00:00Z'),
          recoverable: false,
          context: { field: 'email' }
        },
        metadata: {
          executionTime: 50,
          pipeCount: 1,
          timestamp: '2024-03-19T12:00:00Z'
        }
      };
      
      const response = await pipe.execute(result);
      
      expect(response.statusCode).toBe(400); // VALIDATION_FAILED maps to 400
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.error.code).toBe('VALIDATION_FAILED/);
      expect(body.error.context).toEqual({ field: 'email' });
    });
    
    it('should use custom status code mapping', async () => {
      const pipe = createApiGatewayResponsePipe({
        statusCodeMapping: { 'VALIDATION_FAILED': 422 }
      });
      const result: PipelineResult = {
        success: false,
        error: {
          name: 'ValidationError',
          message: 'Invalid input',
          code: 'VALIDATION_FAILED',
          timestamp: new Date(),
          recoverable: false
        },
        metadata: {
          executionTime: 50,
          pipeCount: 1,
          timestamp: new Date().toISOString()
        }
      };
      
      const response = await pipe.execute(result);
      expect(response.statusCode).toBe(422); // Custom mapping
    });
  });
  
  describe('createSqsResponsePipe', () => {
    it('should format batch response with failures', async () => {
      const pipe = createSqsResponsePipe();
      const results: PipelineResult[] = [
        { success: true, metadata: { executionTime: 10, pipeCount: 1, timestamp: '' } },
        { success: false, error: { 
          name: 'Error', 
          message: 'Failed', 
          code: 'ERROR', 
          timestamp: new Date(), 
          recoverable: false 
        }, metadata: { executionTime: 10, pipeCount: 1, timestamp: '' } }
      ];
      
      const response = await pipe.execute(results);
      
      expect(response.batchItemFailures).toHaveLength(1);
      expect(response.batchItemFailures[0].itemIdentifier).toBe('message_1/);
    });
    
    it('should return empty array when all succeed', async () => {
      const pipe = createSqsResponsePipe();
      const results: PipelineResult[] = [
        { success: true, metadata: { executionTime: 10, pipeCount: 1, timestamp: '' } },
        { success: true, metadata: { executionTime: 10, pipeCount: 1, timestamp: '' } }
      ];
      
      const response = await pipe.execute(results);
      expect(response.batchItemFailures).toHaveLength(0);
    });
  });
  
  describe('createS3ResponsePipe', () => {
    it('should format S3 processing response', async () => {
      const pipe = createS3ResponsePipe('my-bucket/);
      const processedObjects = [
        { 
          key: 'file1.txt', 
          result: { 
            success: true, 
            metadata: { executionTime: 10, pipeCount: 1, timestamp: '' } 
          } 
        },
        { 
          key: 'file2.txt', 
          result: { 
            success: false, 
            error: { 
              name: 'Error', 
              message: 'Processing failed', 
              code: 'ERROR', 
              timestamp: new Date(), 
              recoverable: false 
            }, 
            metadata: { executionTime: 10, pipeCount: 1, timestamp: '' } 
          } 
        }
      ];
      
      const response = await pipe.execute(processedObjects);
      
      expect(response.processedObjects).toHaveLength(2);
      expect(response.processedObjects[0]).toEqual({
        bucket: 'my-bucket',
        key: 'file1.txt',
        status: 'success'
      });
      expect(response.processedObjects[1]).toEqual({
        bucket: 'my-bucket',
        key: 'file2.txt',
        status: 'error',
        error: 'Processing failed'
      });
    });
  });
  
  describe('createSuccessEnvelopePipe', () => {
    it('should wrap data in success envelope', async () => {
      const pipe = createSuccessEnvelopePipe({ includeMetadata: true });
      const data = { message: 'Hello', value: 42 };
      
      const result = await pipe.execute(data);
      
      expect(result.success).toBe(true);
      expect(result.data).toEqual(data);
      expect(result.metadata).toBeDefined();
      expect(result.metadata.timestamp).toBeDefined();
    });
    
    it('should not include metadata when disabled', async () => {
      const pipe = createSuccessEnvelopePipe({ includeMetadata: false });
      const data = { message: 'Hello' };
      
      const result = await pipe.execute(data);
      
      expect(result.success).toBe(true);
      expect(result.data).toEqual(data);
      expect(result.metadata).toBeUndefined();
    });
  });
  
  describe('createErrorResponsePipe', () => {
    it('should format error response', async () => {
      const pipe = createErrorResponsePipe({ includeErrorDetails: true });
      const error = {
        name: 'ValidationError',
        message: 'Invalid input',
        code: 'VALIDATION_FAILED',
        timestamp: new Date('2024-03-19T12:00:00Z'),
        recoverable: false,
        context: { field: 'email' },
        cause: new Error('Original error')
      };
      
      const result = await pipe.execute(error);
      
      expect(result.success).toBe(false);
      expect(result.error.code).toBe('VALIDATION_FAILED/);
      expect(result.error.message).toBe('Invalid input/);
      expect(result.error.context).toEqual({ field: 'email' });
      expect(result.error.cause).toBeDefined();
    });
    
    it('should sanitize error details in production', async () => {
      // Simulate production environment
      const originalNodeEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';
      
      try {
        const pipe = createErrorResponsePipe();
        const error = {
          name: 'ValidationError',
          message: 'Invalid input',
          code: 'VALIDATION_FAILED',
          timestamp: new Date(),
          recoverable: false,
          context: { 
            field: 'email',
            password: 'secret123' // Should be redacted
          }
        };
        
        const result = await pipe.execute(error);
        
        expect(result.error.code).toBe('VALIDATION_FAILED/);
        expect(result.error.message).toBe('Invalid input/);
        expect(result.error.context).toBeUndefined(); // Not included in production
        expect(result.error.cause).toBeUndefined();
      } finally {
        process.env.NODE_ENV = originalNodeEnv;
      }
    });
  });
  
  describe('createLoggingResponsePipe', () => {
    it('should log response and return it unchanged', async () => {
      const logs: Array<[string, string, any]> = [];
      const logger = (level: string, message: string, data: any) => {
        logs.push([level, message, data]);
      };
      
      const pipe = createLoggingResponsePipe(logger);
      const response = { success: true, data: { message: 'Hello' } };
      
      const result = await pipe.execute(response);
      
      expect(result).toEqual(response);
      expect(logs).toHaveLength(1);
      expect(logs[0][0]).toBe('INFO/);
      expect(logs[0][1]).toContain('Response prepared/);
    });
    
    it('should log error responses as WARN', async () => {
      const logs: Array<[string, string, any]> = [];
      const logger = (level: string, message: string, data: any) => {
        logs.push([level, message, data]);
      };
      
      const pipe = createLoggingResponsePipe(logger);
      const response = { 
        success: false, 
        error: { code: 'ERROR', message: 'Failed' } 
      };
      
      await pipe.execute(response);
      
      const warnLog = logs.find(log => log[0] === 'WARN/);
      expect(warnLog).toBeDefined();
      expect(warnLog![1]).toContain('Error response/);
    });
    
    it('should not fail on logging errors', async () => {
      const logger = () => {
        throw new Error('Logger failed/);
      };
      
      const pipe = createLoggingResponsePipe(logger);
      const response = { success: true, data: {} };
      
      // Should not throw
      const result = await pipe.execute(response);
      expect(result).toEqual(response);
    });
  });
});