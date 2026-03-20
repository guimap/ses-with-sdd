/**
 * Simple tests without Jest mocks.
 */

// Temporarily disable console mocks
const originalConsole = { ...console };

import { createUserValidationPipe } from '../validation';

describe('Simple Pipe Tests', () => {
  beforeAll(() => {
    // Restore original console for these tests
    global.console = originalConsole;
  });
  
  afterAll(() => {
    // Restore mocks
    jest.resetModules();
  });
  
  test('User validation pipe should reject invalid email', async () => {
    const pipe = createUserValidationPipe();
    const input = {
      email: 'invalid-email',
      name: 'Test User'
    };
    
    await expect(pipe.execute(input)).rejects.toThrow();
  });
});