test('basic async rejection', async () => {
  const failingPromise = Promise.reject(new Error('Test error'));
  await expect(failingPromise).rejects.toThrow();
});

test('basic async rejection with message', async () => {
  const failingPromise = Promise.reject(new Error('Test error'));
  await expect(failingPromise).rejects.toThrow('Test error');
});