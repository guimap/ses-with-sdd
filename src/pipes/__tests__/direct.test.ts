import { createUserValidationPipe } from '../validation';

describe('Direct Pipe Test', () => {
  it('should throw error for invalid email', async () => {
    const pipe = createUserValidationPipe();
    const input = {
      email: 'invalid-email',
      name: 'Test User'
    };
    
    await expect(pipe.execute(input)).rejects.toThrow();
  });

  it('should accept valid email', async () => {
    const pipe = createUserValidationPipe();
    const input = {
      email: 'test@example.com',
      name: 'Test User'
    };
    
    const result = await pipe.execute(input);
    expect(result.isValid).toBe(true);
  });
});