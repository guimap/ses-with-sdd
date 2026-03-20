import { createUserValidationPipe } from '../validation';

async function testDirect() {
  const pipe = createUserValidationPipe();
  const input = {
    email: 'invalid-email',
    name: 'Test User'
  };
  
  console.log('Testing pipe with invalid email...');
  
  try {
    const result = await pipe.execute(input);
    console.log('Pipe returned result (should have thrown):', result);
    return false;
  } catch (error) {
    console.log('Pipe threw error (expected):', error);
    console.log('Error code:', (error as any).code);
    return true;
  }
}

// Run test
testDirect().then(success => {
  console.log('Test', success ? 'PASSED' : 'FAILED');
  process.exit(success ? 0 : 1);
}).catch(err => {
  console.error('Test error:', err);
  process.exit(1);
});