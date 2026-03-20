/**
 * Example usage of the pipeline pipes.
 * 
 * This module demonstrates how to use the example pipes in various scenarios,
 * showing best practices and common patterns.
 * 
 * @module pipes/examples
 */

import { IPipe, Pipeline } from '../interfaces';
import {
  createUserValidationPipe,
  createNumericValidationPipe,
  createStringValidationPipe,
  createRequiredFieldsValidationPipe,
  UserInput,
  ValidatedUser
} from './validation';
import {
  createUserTransformationPipe,
  createCaseConversionPipe,
  createPropertyFilterPipe,
  createValueMapperPipe,
  createObjectFlattenPipe,
  RawUserData,
  TransformedUserData
} from './transformation';
import {
  createUserEnrichmentPipe,
  createGeolocationEnrichmentPipe,
  createBusinessContextEnrichmentPipe,
  createCompositeEnrichmentPipe,
  UserForEnrichment,
  EnrichedUser
} from './enrichment';
import {
  createUserPersistencePipe,
  createUserReadPipe,
  createUserDeletePipe,
  createBatchUserPipe,
  UserForPersistence,
  PersistenceResult
} from './persistence';
import {
  createApiGatewayResponsePipe,
  createSqsResponsePipe,
  createS3ResponsePipe,
  createSuccessEnvelopePipe,
  createErrorResponsePipe,
  createDynamicResponsePipe,
  createLoggingResponsePipe,
  ResponseFormatOptions
} from './response';

/**
 * Example 1: Complete user registration pipeline
 * 
 * Demonstrates a full pipeline for user registration:
 * 1. Validate input
 * 2. Transform data
 * 3. Enrich with external data
 * 4. Persist to database
 * 5. Format API response
 */
export async function exampleUserRegistration(): Promise<void> {
  console.log('=== Example 1: User Registration Pipeline ===');
  
  // Create the pipeline
  const pipeline = new Pipeline<UserInput, any>();
  
  // Add pipes in sequence
  pipeline
    .addPipe(createUserValidationPipe())
    .addPipe(createUserTransformationPipe())
    .addPipe(createUserEnrichmentPipe())
    .addPipe(createUserPersistencePipe({ tableName: 'users' }))
    .addPipe(createApiGatewayResponsePipe({
      includeMetadata: true,
      customHeaders: {
        'Access-Control-Allow-Origin': '*'
      }
    }));
  
  // Example input
  const userInput: UserInput = {
    email: 'john.doe@example.com',
    name: 'John Doe',
    age: 30,
    preferences: { theme: 'dark', newsletter: true }
  };
  
  console.log('Input:', userInput);
  
  try {
    const result = await pipeline.execute(userInput);
    console.log('Result:', JSON.stringify(result, null, 2));
  } catch (error) {
    console.error('Pipeline failed:', error);
  }
}

/**
 * Example 2: Data processing pipeline with validation and transformation
 * 
 * Demonstrates data processing with multiple validation and transformation steps.
 */
export async function exampleDataProcessing(): Promise<void> {
  console.log('\n=== Example 2: Data Processing Pipeline ===');
  
  const pipeline = new Pipeline<RawUserData, TransformedUserData>();
  
  pipeline
    .addPipe(createRequiredFieldsValidationPipe(['firstName', 'lastName', 'birthDate'], 'user'))
    .addPipe(createUserTransformationPipe())
    .addPipe(createCaseConversionPipe('camel', 'snake'))
    .addPipe(createPropertyFilterPipe('whitelist', ['full_name', 'age', 'preferences']));
  
  const rawData: RawUserData = {
    firstName: 'Jane',
    lastName: 'Smith',
    birthDate: '1990-05-15',
    rawPreferences: '{"theme": "light", "language": "en"}'
  };
  
  console.log('Input:', rawData);
  
  try {
    const result = await pipeline.execute(rawData);
    console.log('Result:', result);
  } catch (error) {
    console.error('Pipeline failed:', error);
  }
}

/**
 * Example 3: Batch processing with SQS response formatting
 * 
 * Demonstrates batch processing of multiple items with SQS-compatible response.
 */
export async function exampleBatchProcessing(): Promise<void> {
  console.log('\n=== Example 3: Batch Processing Pipeline ===');
  
  // Process multiple users in parallel (simulated)
  const userInputs: UserInput[] = [
    { email: 'user1@example.com', name: 'User One', age: 25 },
    { email: 'user2@example.com', name: 'User Two', age: 30 },
    { email: 'invalid-email', name: 'User Three', age: 35 } // This will fail validation
  ];
  
  const pipeline = new Pipeline<UserInput, any>();
  pipeline
    .addPipe(createUserValidationPipe())
    .addPipe(createUserPersistencePipe({ tableName: 'users' }));
  
  console.log('Processing', userInputs.length, 'users...');
  
  // Process each user (in a real SQS scenario, this would be batch processing)
  const results = await Promise.allSettled(
    userInputs.map(input => pipeline.execute(input))
  );
  
  // Format as SQS batch response
  const sqsFormatter = createSqsResponsePipe();
  const sqsResponse = await sqsFormatter.execute(
    results.map((result, index) => ({
      success: result.status === 'fulfilled' ? result.value.success : false,
      error: result.status === 'rejected' 
        ? { message: result.reason.message }
        : result.value.error
    }))
  );
  
  console.log('SQS Response:', sqsResponse);
}

/**
 * Example 4: Enrichment pipeline with fallback handling
 * 
 * Demonstrates data enrichment with multiple sources and graceful degradation.
 */
export async function exampleEnrichmentPipeline(): Promise<void> {
  console.log('\n=== Example 4: Enrichment Pipeline ===');
  
  const user: UserForEnrichment = {
    id: 'user-123',
    email: 'jane@example.com',
    name: 'Jane Smith',
    location: 'New York'
  };
  
  // Create a composite enrichment pipe
  const enrichmentPipe = createCompositeEnrichmentPipe([
    createGeolocationEnrichmentPipe('address'),
    createBusinessContextEnrichmentPipe('customer')
  ]);
  
  const pipeline = new Pipeline<UserForEnrichment, EnrichedUser>();
  pipeline
    .addPipe(createUserValidationPipe())
    .addPipe(enrichmentPipe)
    .addPipe(createLoggingResponsePipe());
  
  console.log('Input:', user);
  
  try {
    const result = await pipeline.execute(user);
    console.log('Enriched result:', JSON.stringify(result, null, 2));
  } catch (error) {
    console.error('Enrichment failed:', error);
  }
}

/**
 * Example 5: Error handling and response formatting
 * 
 * Demonstrates comprehensive error handling and user-friendly response formatting.
 */
export async function exampleErrorHandling(): Promise<void> {
  console.log('\n=== Example 5: Error Handling Pipeline ===');
  
  const pipeline = new Pipeline<any, any>();
  
  // This pipe will fail due to invalid input
  pipeline
    .addPipe(createNumericValidationPipe(0, 100, 'score'))
    .addPipe(createSuccessEnvelopePipe({ includeMetadata: true }))
    .addPipe(createApiGatewayResponsePipe({
      includeErrorDetails: true,
      statusCodeMapping: {
        'OUT_OF_RANGE': 422 // Unprocessable Entity
      }
    }));
  
  const invalidInput = 150; // Outside valid range (0-100)
  
  console.log('Input (invalid):', invalidInput);
  
  try {
    const result = await pipeline.execute(invalidInput);
    console.log('Error response:', JSON.stringify(result, null, 2));
  } catch (error) {
    console.error('Pipeline failed completely:', error);
  }
}

/**
 * Example 6: Dynamic response formatting based on context
 * 
 * Demonstrates how to format responses differently based on the request context.
 */
export async function exampleDynamicFormatting(): Promise<void> {
  console.log('\n=== Example 6: Dynamic Response Formatting ===');
  
  const dynamicFormatter = createDynamicResponsePipe(
    {
      'api-gateway': createApiGatewayResponsePipe(),
      'sqs': createSqsResponsePipe(),
      's3': createS3ResponsePipe('my-bucket')
    },
    createSuccessEnvelopePipe() // Default formatter
  );
  
  // Example 1: API Gateway response
  const apiResult = {
    type: 'api-gateway',
    data: {
      success: true,
      data: { message: 'Hello API Gateway!' },
      metadata: { timestamp: new Date().toISOString() }
    }
  };
  
  console.log('API Gateway formatting:');
  const apiResponse = await dynamicFormatter.execute(apiResult);
  console.log(JSON.stringify(apiResponse, null, 2));
  
  // Example 2: SQS response
  const sqsResult = {
    type: 'sqs',
    data: [
      { success: true },
      { success: false, error: { message: 'Processing failed' } }
    ]
  };
  
  console.log('\nSQS formatting:');
  const sqsResponse = await dynamicFormatter.execute(sqsResult);
  console.log(JSON.stringify(sqsResponse, null, 2));
}

/**
 * Example 7: Complete CRUD operations pipeline
 * 
 * Demonstrates a full CRUD (Create, Read, Update, Delete) operations pipeline.
 */
export async function exampleCrudOperations(): Promise<void> {
  console.log('\n=== Example 7: CRUD Operations ===');
  
  // Create operation
  console.log('1. Create User:');
  const createPipe = createUserPersistencePipe({ tableName: 'users' });
  const createResult = await createPipe.execute({
    email: 'new.user@example.com',
    name: 'New User',
    age: 28,
    preferences: { theme: 'auto' }
  });
  console.log('Create result:', createResult);
  
  if (createResult.success && createResult.data) {
    const userId = createResult.data.id!;
    
    // Read operation
    console.log('\n2. Read User:');
    const readPipe = createUserReadPipe({ tableName: 'users' });
    const readResult = await readPipe.execute(userId);
    console.log('Read result:', readResult);
    
    // Delete operation
    console.log('\n3. Delete User:');
    const deletePipe = createUserDeletePipe({ tableName: 'users' });
    const deleteResult = await deletePipe.execute(userId);
    console.log('Delete result:', deleteResult);
  }
}

/**
 * Example 8: Complex transformation chain
 * 
 * Demonstrates a complex chain of data transformations.
 */
export async function exampleComplexTransformation(): Promise<void> {
  console.log('\n=== Example 8: Complex Transformation Chain ===');
  
  const pipeline = new Pipeline<Record<string, any>, Record<string, any>>();
  
  pipeline
    .addPipe(createPropertyFilterPipe('blacklist', ['password', 'token', 'secretKey']))
    .addPipe(createValueMapperPipe(
      (value) => {
        if (typeof value === 'string') {
          return value.trim().toUpperCase();
        }
        if (typeof value === 'number') {
          return value * 1.1; // Add 10%
        }
        return value;
      },
      'value-normalization'
    ))
    .addPipe(createObjectFlattenPipe('.'))
    .addPipe(createCaseConversionPipe('camel', 'snake'));
  
  const complexData = {
    userProfile: {
      firstName: '  john  ',
      lastName: 'doe  ',
      age: 30,
      secretKey: 'should-be-removed',
      preferences: {
        theme: 'dark',
        notifications: true
      }
    },
    metadata: {
      createdAt: '2024-01-01',
      updatedAt: '2024-03-19'
    }
  };
  
  console.log('Input:', JSON.stringify(complexData, null, 2));
  
  try {
    const result = await pipeline.execute(complexData);
    console.log('Transformed result:', JSON.stringify(result, null, 2));
  } catch (error) {
    console.error('Transformation failed:', error);
  }
}

/**
 * Run all examples.
 */
export async function runAllExamples(): Promise<void> {
  console.log('Running all pipe examples...\n');
  
  try {
    await exampleUserRegistration();
    await exampleDataProcessing();
    await exampleBatchProcessing();
    await exampleEnrichmentPipeline();
    await exampleErrorHandling();
    await exampleDynamicFormatting();
    await exampleCrudOperations();
    await exampleComplexTransformation();
    
    console.log('\n✅ All examples completed successfully!');
  } catch (error) {
    console.error('\n❌ Examples failed:', error);
  }
}

// Export individual examples for selective execution
export {
  exampleUserRegistration,
  exampleDataProcessing,
  exampleBatchProcessing,
  exampleEnrichmentPipeline,
  exampleErrorHandling,
  exampleDynamicFormatting,
  exampleCrudOperations,
  exampleComplexTransformation,
  runAllExamples
};