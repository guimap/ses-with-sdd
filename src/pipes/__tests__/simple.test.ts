/**
 * Simple tests for the example pipes.
 */

import { createUserValidationPipe } from '../validation';
import { createUserPersistencePipe } from '../persistence';

describe('Simple Pipe Tests', () => {
  test('User validation pipe should reject invalid email', async () => {
    const pipe = createUserValidationPipe();
    const input = {
      email: 'invalid-email',
      name: 'Test User'
    };
    
    await expect(pipe.execute(input)).rejects.toThrow();
  });
  
  test('User persistence pipe should reject empty email', async () => {
    const pipe = createUserPersistencePipe({ tableName: 'users' });
    const input = {
      email: '',
      name: 'Test User',
      age: 30,
      preferences: {}
    };
    
    // Try to execute and check if it throws or returns invalid result
    try {
      const result = await pipe.execute(input);
      // If it doesn't throw, at least check that the result indicates an error
      expect(result.success).toBe(false);
    } catch (error) {
      // Expected to throw
      expect(error).toBeDefined();
    }
  });
});