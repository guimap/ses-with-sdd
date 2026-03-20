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
    
    // A validação atual verifica se email é falsy (string vazia é falsy)
    // então deve lançar erro
    try {
      await pipe.execute(input);
      // Se não lançou erro, falha o teste
      throw new Error('Expected error was not thrown');
    } catch (error: any) {
      // Verifica se é o erro esperado
      expect(error).toBeDefined();
      expect(error.code).toBe('INVALID_USER_DATA');
    }
  });
});