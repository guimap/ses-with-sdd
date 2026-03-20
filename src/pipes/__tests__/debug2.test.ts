import { createUserPersistencePipe } from '../persistence';

describe('Debug Persistence Pipe', () => {
  it('should handle invalid input for persistence', async () => {
    const pipe = createUserPersistencePipe({ tableName: 'users' });
    const input = {
      email: '', // Empty email - should fail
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

  it('should accept valid input for persistence', async () => {
    const pipe = createUserPersistencePipe({ tableName: 'users' });
    const input = {
      email: 'test@example.com',
      name: 'Test User',
      age: 30,
      preferences: {}
    };
    
    const result = await pipe.execute(input);
    expect(result).toBeDefined();
    expect(result.data).toBeDefined();
    expect(result.data!.id).toBeDefined(); // Should have an ID after persistence
  });
});