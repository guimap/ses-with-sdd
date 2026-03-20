/**
 * Validation pipes for input data validation.
 * 
 * These pipes demonstrate how to validate input data before processing,
 * ensuring data quality and preventing downstream errors.
 * 
 * @module pipes/validation
 */

import { IPipe, PipelineError, createPipelineError } from '../interfaces';

/**
 * Input data for user validation.
 */
export interface UserInput {
  email: string;
  name: string;
  age?: number;
  preferences?: Record<string, any>;
}

/**
 * Validated user data after validation.
 */
export interface ValidatedUser {
  email: string;
  name: string;
  age: number;
  preferences: Record<string, any>;
  isValid: boolean;
  validationErrors: string[];
}

/**
 * Validates user input data.
 * 
 * This pipe demonstrates:
 * - Input validation with type checking
 * - Business rule validation
 * - Error handling with detailed error messages
 * - Transformation of optional fields to required defaults
 * 
 * @example
 * ```typescript
 * const userValidationPipe = createUserValidationPipe();
 * const result = await userValidationPipe.execute({
 *   email: 'user@example.com',
 *   name: 'John Doe'
 * });
 * ```
 */
export function createUserValidationPipe(): IPipe<UserInput, ValidatedUser> {
  return {
    name: 'user-validation',
    description: 'Validates user input data including email format, name length, and age range',
    
    async execute(input: UserInput): Promise<ValidatedUser> {
      const errors: string[] = [];
      const validatedData: ValidatedUser = {
        email: input.email.trim(),
        name: input.name.trim(),
        age: input.age || 18, // Default age if not provided
        preferences: input.preferences || {},
        isValid: true,
        validationErrors: []
      };

      // Email validation
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(validatedData.email)) {
        errors.push('Invalid email format');
      }

      // Name validation
      if (validatedData.name.length < 2) {
        errors.push('Name must be at least 2 characters long');
      }
      if (validatedData.name.length > 100) {
        errors.push('Name cannot exceed 100 characters');
      }

      // Age validation
      if (validatedData.age < 0) {
        errors.push('Age cannot be negative');
      }
      if (validatedData.age > 150) {
        errors.push('Age cannot exceed 150');
      }

      // Preferences validation (if provided)
      if (input.preferences && typeof input.preferences !== 'object') {
        errors.push('Preferences must be an object');
      }

      if (errors.length > 0) {
        // Throw a structured error for invalid input
        throw createPipelineError(
          'VALIDATION_FAILED',
          `User validation failed with ${errors.length} error(s)`,
          {
            context: {
              input,
              validationErrors: errors
            },
            recoverable: false
          }
        );
      }

      validatedData.validationErrors = [];
      return validatedData;
    }
  };
}

/**
 * Validates numeric input within a specified range.
 * 
 * @param min - Minimum allowed value (inclusive)
 * @param max - Maximum allowed value (inclusive)
 * @param fieldName - Name of the field being validated
 * @returns A pipe that validates numeric input
 * 
 * @example
 * ```typescript
 * const ageValidationPipe = createNumericValidationPipe(0, 150, 'age');
 * ```
 */
export function createNumericValidationPipe(
  min: number,
  max: number,
  fieldName: string = 'value'
): IPipe<number, number> {
  return {
    name: `numeric-validation-${fieldName}`,
    description: `Validates that ${fieldName} is between ${min} and ${max}`,
    
    async execute(input: number): Promise<number> {
      if (typeof input !== 'number' || isNaN(input)) {
        const error = new Error(`${fieldName} must be a valid number`);
        error.name = 'ValidationError';
        (error as any).code = 'INVALID_NUMBER';
        (error as any).timestamp = new Date();
        (error as any).recoverable = false;
        (error as any).context = { input, fieldName };
        throw error;
      }

      if (input < min || input > max) {
        const error = new Error(`${fieldName} must be between ${min} and ${max}`);
        error.name = 'ValidationError';
        (error as any).code = 'OUT_OF_RANGE';
        (error as any).timestamp = new Date();
        (error as any).recoverable = false;
        (error as any).context = { input, min, max, fieldName };
        throw error;
      }

      return input;
    }
  };
}

/**
 * Validates string input against a regex pattern.
 * 
 * @param pattern - Regex pattern to match
 * @param errorMessage - Custom error message if validation fails
 * @param fieldName - Name of the field being validated
 * @returns A pipe that validates string input
 * 
 * @example
 * ```typescript
 * const emailValidationPipe = createStringValidationPipe(
 *   /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
 *   'Invalid email format',
 *   'email'
 * );
 * ```
 */
export function createStringValidationPipe(
  pattern: RegExp,
  errorMessage: string,
  fieldName: string = 'value'
): IPipe<string, string> {
  return {
    name: `string-validation-${fieldName}`,
    description: `Validates ${fieldName} against regex pattern`,
    
    async execute(input: string): Promise<string> {
      const trimmed = input.trim();
      
      if (!pattern.test(trimmed)) {
        throw createPipelineError(
          'INVALID_NUMBER',
          `${fieldName} must be a valid number`,
          {
            context: { input, fieldName },
            recoverable: false
          }
        );
      }

      return trimmed;
    }
  };
}

/**
 * Validates that required fields are present in an object.
 * 
 * @param requiredFields - Array of field names that must be present
 * @param objectName - Name of the object being validated
 * @returns A pipe that validates object structure
 * 
 * @example
 * ```typescript
 * const userObjectValidationPipe = createRequiredFieldsValidationPipe(
 *   ['email', 'name'],
 *   'user'
 * );
 * ```
 */
export function createRequiredFieldsValidationPipe<T extends Record<string, any>>(
  requiredFields: string[],
  objectName: string = 'object'
): IPipe<T, T> {
  return {
    name: `required-fields-validation-${objectName}`,
    description: `Validates that ${objectName} has all required fields: ${requiredFields.join(', ')}`,
    
    async execute(input: T): Promise<T> {
      const missingFields: string[] = [];
      
      for (const field of requiredFields) {
        if (input[field] === undefined || input[field] === null || input[field] === '') {
          missingFields.push(field);
        }
      }

      if (missingFields.length > 0) {
        const error: PipelineError = {
          name: 'ValidationError',
          message: `${objectName} is missing required fields: ${missingFields.join(', ')}`,
          code: 'MISSING_REQUIRED_FIELDS',
          timestamp: new Date(),
          recoverable: false,
          context: { input, missingFields, requiredFields, objectName }
        };
        throw error;
      }

      return input;
    }
  };
}