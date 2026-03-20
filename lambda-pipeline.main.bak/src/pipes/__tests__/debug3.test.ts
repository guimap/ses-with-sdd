// Test with a simple pipe that throws
const simplePipe = {
  name: 'test-pipe',
  async execute(input: any): Promise<any> {
    throw new Error('Simple error');
  }
};

test('simple pipe rejection', async () => {
  await expect(simplePipe.execute({})).rejects.toThrow();
});

// Test with the actual pipe
import { createUserValidationPipe } from '../validation';

test('actual pipe rejection', async () => {
  const pipe = createUserValidationPipe();
  const input = {
    email: 'invalid-email',
    name: 'Test User'
  };
  
  console.log('Testing actual pipe...');
  
  try {
    const result = await pipe.execute(input);
    console.log('Result (unexpected):', result);
  } catch (error) {
    console.log('Error (expected):', error);
    console.log('Error is instance of Error?', error instanceof Error);
  }
  
  // This should work but doesn't
  await expect(pipe.execute(input)).rejects.toThrow();
});