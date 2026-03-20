import { createUserValidationPipe } from '../validation';

describe('Debug Validation Pipe', () => {
  it('should handle invalid email format', async () => {
    const pipe = createUserValidationPipe();
    const input = {
      email: 'invalid-email',
      name: 'Test User'
    };
    
    await expect(pipe.execute(input)).rejects.toThrow();
  });

  it('should accept valid input', async () => {
    const pipe = createUserValidationPipe();
    const input = {
      email: 'test@example.com',
      name: 'Test User'
    };
    
    const result = await pipe.execute(input);
    expect(result.isValid).toBe(true);
    expect(result.validationErrors).toHaveLength(0);
  });
});