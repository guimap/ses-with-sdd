/**
 * Jest setup file for Lambda Pipeline tests.
 * 
 * This file runs before each test file and sets up global test configuration.
 */

// Increase timeout for async tests
jest.setTimeout(10000);

// Global test utilities
global.console = {
  ...console,
  // Mock console methods if needed
  log: jest.fn(),
  error: jest.fn(),
  warn: jest.fn(),
  info: jest.fn(),
  debug: jest.fn(),
};

// Clean up mocks after each test
afterEach(() => {
  jest.clearAllMocks();
});