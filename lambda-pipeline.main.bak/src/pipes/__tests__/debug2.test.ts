import { createUserPersistencePipe } from '../persistence';

async function debugTest() {
  const pipe = createUserPersistencePipe({ tableName: 'users' });
  const input = {
    email: '', // Empty email - should fail
    name: 'Test User',
    age: 30,
    preferences: {}
  };
  
  try {
    const result = await pipe.execute(input);
    console.log('Result:', result);
  } catch (error) {
    console.log('Error thrown:', error);
    console.log('Error code:', (error as any).code);
  }
}

debugTest();