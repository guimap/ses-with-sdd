/**
 * Transformation pipes for data manipulation and conversion.
 * 
 * These pipes demonstrate how to transform data between different formats,
 * apply business logic transformations, and prepare data for downstream processing.
 * 
 * @module pipes/transformation
 */

import { IPipe, PipelineError } from '../interfaces';

/**
 * User data before transformation.
 */
export interface RawUserData {
  firstName: string;
  lastName: string;
  birthDate: string; // ISO date string
  rawPreferences: string; // JSON string
}

/**
 * User data after transformation.
 */
export interface TransformedUserData {
  fullName: string;
  age: number;
  preferences: Record<string, any>;
  metadata: {
    transformationDate: string;
    sourceFormat: string;
  };
}

/**
 * Transforms raw user data into a structured format.
 * 
 * This pipe demonstrates:
 * - Data parsing and conversion
 * - Business logic calculations (age from birth date)
 * - JSON parsing with error handling
 * - Metadata enrichment
 * 
 * @example
 * ```typescript
 * const userTransformationPipe = createUserTransformationPipe();
 * const result = await userTransformationPipe.execute({
 *   firstName: 'John',
 *   lastName: 'Doe',
 *   birthDate: '1990-01-01',
 *   rawPreferences: '{"theme": "dark", "notifications": true}'
 * });
 * ```
 */
export function createUserTransformationPipe(): IPipe<RawUserData, TransformedUserData> {
  return {
    name: 'user-transformation',
    description: 'Transforms raw user data into structured format with calculated fields',
    
    async execute(input: RawUserData): Promise<TransformedUserData> {
      try {
        // Calculate age from birth date
        const birthDate = new Date(input.birthDate);
        const today = new Date();
        let age = today.getFullYear() - birthDate.getFullYear();
        const monthDiff = today.getMonth() - birthDate.getMonth();
        
        if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
          age--;
        }

        // Parse preferences JSON
        let preferences: Record<string, any> = {};
        try {
          preferences = JSON.parse(input.rawPreferences);
        } catch (parseError) {
          // Use empty object if parsing fails
          preferences = {};
        }

        // Transform data
        return {
          fullName: `${input.firstName} ${input.lastName}`.trim(),
          age,
          preferences,
          metadata: {
            transformationDate: new Date().toISOString(),
            sourceFormat: 'raw-user-data'
          }
        };
      } catch (error) {
        const pipelineError: PipelineError = {
          name: 'TransformationError',
          message: 'Failed to transform user data',
          code: 'TRANSFORMATION_FAILED',
          timestamp: new Date(),
          recoverable: false,
          cause: error instanceof Error ? error : new Error(String(error)),
          context: { input }
        };
        throw pipelineError;
      }
    }
  };
}

/**
 * Converts data to a different case format (camelCase, snake_case, etc.).
 * 
 * @param fromCase - Source case format ('camel', 'snake', 'kebab', 'pascal')
 * @param toCase - Target case format ('camel', 'snake', 'kebab', 'pascal')
 * @returns A pipe that converts object keys between case formats
 * 
 * @example
 * ```typescript
 * const snakeToCamelPipe = createCaseConversionPipe('snake', 'camel');
 * ```
 */
export function createCaseConversionPipe(
  fromCase: 'camel' | 'snake' | 'kebab' | 'pascal',
  toCase: 'camel' | 'snake' | 'kebab' | 'pascal'
): IPipe<Record<string, any>, Record<string, any>> {
  return {
    name: `case-conversion-${fromCase}-to-${toCase}`,
    description: `Converts object keys from ${fromCase} case to ${toCase} case`,
    
    async execute(input: Record<string, any>): Promise<Record<string, any>> {
      const result: Record<string, any> = {};
      
      for (const [key, value] of Object.entries(input)) {
        const convertedKey = convertCase(key, fromCase, toCase);
        result[convertedKey] = value;
      }
      
      return result;
    }
  };
}

/**
 * Helper function to convert between case formats.
 */
function convertCase(str: string, from: string, to: string): string {
  // Convert from source case to words array
  let words: string[] = [];
  
  switch (from) {
    case 'camel':
      words = str.split(/(?=[A-Z])/).map(w => w.toLowerCase());
      break;
    case 'snake':
      words = str.split('_').map(w => w.toLowerCase());
      break;
    case 'kebab':
      words = str.split('-').map(w => w.toLowerCase());
      break;
    case 'pascal':
      words = str.split(/(?=[A-Z])/).map(w => w.toLowerCase());
      break;
    default:
      words = [str.toLowerCase()];
  }
  
  // Convert from words array to target case
  switch (to) {
    case 'camel':
      return words.map((w, i) => i === 0 ? w : w.charAt(0).toUpperCase() + w.slice(1)).join('');
    case 'snake':
      return words.join('_');
    case 'kebab':
      return words.join('-');
    case 'pascal':
      return words.map(w => w.charAt(0).toUpperCase() + w.slice(1)).join('');
    default:
      return str;
  }
}

/**
 * Filters object properties based on a whitelist or blacklist.
 * 
 * @param filterType - 'whitelist' to keep only specified properties, 'blacklist' to remove specified properties
 * @param properties - Array of property names to filter
 * @returns A pipe that filters object properties
 * 
 * @example
 * ```typescript
 * // Keep only 'id' and 'name' properties
 * const whitelistPipe = createPropertyFilterPipe('whitelist', ['id', 'name']);
 * 
 * // Remove 'password' and 'token' properties
 * const blacklistPipe = createPropertyFilterPipe('blacklist', ['password', 'token']);
 * ```
 */
export function createPropertyFilterPipe(
  filterType: 'whitelist' | 'blacklist',
  properties: string[]
): IPipe<Record<string, any>, Record<string, any>> {
  return {
    name: `property-filter-${filterType}`,
    description: `${filterType === 'whitelist' ? 'Keeps only' : 'Removes'} properties: ${properties.join(', ')}`,
    
    async execute(input: Record<string, any>): Promise<Record<string, any>> {
      const result: Record<string, any> = {};
      
      for (const [key, value] of Object.entries(input)) {
        const shouldInclude = filterType === 'whitelist' 
          ? properties.includes(key)
          : !properties.includes(key);
        
        if (shouldInclude) {
          result[key] = value;
        }
      }
      
      return result;
    }
  };
}

/**
 * Maps values using a transformation function.
 * 
 * @param mapper - Function that transforms each value
 * @param fieldName - Optional field name for logging
 * @returns A pipe that applies a mapping function to values
 * 
 * @example
 * ```typescript
 * // Convert all string values to uppercase
 * const uppercasePipe = createValueMapperPipe(
 *   (value) => typeof value === 'string' ? value.toUpperCase() : value,
 *   'uppercase'
 * );
 * ```
 */
export function createValueMapperPipe<T>(
  mapper: (value: any, key: string) => T,
  fieldName: string = 'values'
): IPipe<Record<string, any>, Record<string, T>> {
  return {
    name: `value-mapper-${fieldName}`,
    description: `Applies transformation function to ${fieldName}`,
    
    async execute(input: Record<string, any>): Promise<Record<string, T>> {
      const result: Record<string, T> = {};
      
      for (const [key, value] of Object.entries(input)) {
        result[key] = mapper(value, key);
      }
      
      return result;
    }
  };
}

/**
 * Flattens nested objects into a single-level object with dot notation keys.
 * 
 * @param separator - Separator for nested keys (default: '.')
 * @returns A pipe that flattens nested objects
 * 
 * @example
 * ```typescript
 * const flattenPipe = createObjectFlattenPipe();
 * // { user: { name: 'John', address: { city: 'NYC' } } }
 * // becomes { 'user.name': 'John', 'user.address.city': 'NYC' }
 * ```
 */
export function createObjectFlattenPipe(
  separator: string = '.'
): IPipe<Record<string, any>, Record<string, any>> {
  return {
    name: 'object-flatten',
    description: `Flattens nested objects using '${separator}' as separator`,
    
    async execute(input: Record<string, any>): Promise<Record<string, any>> {
      const result: Record<string, any> = {};
      
      function flatten(obj: any, prefix: string = ''): void {
        for (const [key, value] of Object.entries(obj)) {
          const newKey = prefix ? `${prefix}${separator}${key}` : key;
          
          if (value && typeof value === 'object' && !Array.isArray(value) && !(value instanceof Date)) {
            flatten(value, newKey);
          } else {
            result[newKey] = value;
          }
        }
      }
      
      flatten(input);
      return result;
    }
  };
}