/**
 * Middleware system for the Lambda Pipeline framework.
 * 
 * This module provides middleware/interceptor functionality for pipeline pipes,
 * enabling cross-cutting concerns like logging, validation, transformation,
 * and error handling in a composable, type-safe manner.
 * 
 * @module middleware
 */

export * from './logging';
export * from './validation';
export * from './transformation';
export * from './interceptors';
export * from './composition';