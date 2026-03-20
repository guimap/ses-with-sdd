import { createUserValidationPipe } from '../validation';

async function debugTest() {
  const pipe = createUserValidationPipe();
  const input = {
    email: 'invalid-email',
    name: 'Test User'
  };
  
  try {
    const result = await pipe.execute(input);
    console.log('Result:', result);
    console.log('Is valid?', result.isValid);
    console.log('Errors:', result.validationErrors);
  } catch (error) {
    console.log('Error thrown:', error);
    console.log('Error code:', (error as any).code);
  }
}

debugTest();