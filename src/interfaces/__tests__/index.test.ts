/**
 * Tests for the core pipeline interfaces.
 * 
 * @module interfaces/__tests__/index.test
 */

import {
  IPipe,
  PipelineError,
  PipelineMetadata,
  PipelineResult,
  IMiddleware,
  IPipeline,
  ILambdaHandlerFactory,
  APIGatewayProxyEvent,
  APIGatewayProxyResult,
  SQSEvent,
  SQSHandlerResult,
  S3Event,
  S3HandlerResult,
  createPipelineError,
  PipelineErrorCodes,
  isPipelineError,
  createSuccessResult,
  createErrorResult,
  createPipeFromAsyncFunction,
  createPipeFromSyncFunction,
  PipeInput,
  PipeOutput,
} from '../index';

describe('Core Interfaces', () => {
  describe('IPipe', () => {
    it('should define the IPipe interface structure', () => {
      const pipe: IPipe<string, number> = {
        name: 'test-pipe',
        description: 'A test pipe',
        async execute(input: string): Promise<number> {
          return parseInt(input, 10);
        },
      };

      expect(pipe.name).toBe('test-pipe');
      expect(pipe.description).toBe('A test pipe');
      expect(typeof pipe.execute).toBe('function');
    });

    it('should allow pipes without name and description', () => {
      const pipe: IPipe<string, number> = {
        async execute(input: string): Promise<number> {
          return parseInt(input, 10);
        },
      };

      expect(pipe.name).toBeUndefined();
      expect(pipe.description).toBeUndefined();
      expect(typeof pipe.execute).toBe('function');
    });
  });

  describe('PipelineError', () => {
    it('should extend Error with additional properties', () => {
      const error: PipelineError = {
        name: 'PipelineError',
        message: 'Test error',
        code: 'TEST_ERROR',
        timestamp: new Date(),
        recoverable: false,
      } as PipelineError;

      // Set up Error properties
      Object.setPrototypeOf(error, Error.prototype);
      if (Error.captureStackTrace) {
        Error.captureStackTrace(error);
      }

      expect(error).toBeInstanceOf(Error);
      expect(error.name).toBe('PipelineError');
      expect(error.message).toBe('Test error');
      expect(error.code).toBe('TEST_ERROR');
      expect(error.timestamp).toBeInstanceOf(Date);
      expect(error.recoverable).toBe(false);
    });

    it('should support optional properties', () => {
      const cause = new Error('Original error');
      const error: PipelineError = {
        name: 'PipelineError',
        message: 'Test error with context',
        code: 'TEST_ERROR',
        timestamp: new Date(),
        recoverable: true,
        cause,
        context: { field: 'test', value: 123 },
        pipeName: 'test-pipe',
      } as PipelineError;

      Object.setPrototypeOf(error, Error.prototype);

      expect(error.cause).toBe(cause);
      expect(error.context).toEqual({ field: 'test', value: 123 });
      expect(error.pipeName).toBe('test-pipe');
      expect(error.recoverable).toBe(true);
    });
  });

  describe('PipelineMetadata', () => {
    it('should define required metadata properties', () => {
      const metadata: PipelineMetadata = {
        executionTime: 100,
        pipeCount: 3,
        timestamp: '2024-01-01T00:00:00.000Z',
      };

      expect(metadata.executionTime).toBe(100);
      expect(metadata.pipeCount).toBe(3);
      expect(metadata.timestamp).toBe('2024-01-01T00:00:00.000Z');
    });

    it('should support optional properties', () => {
      const metadata: PipelineMetadata = {
        executionTime: 150,
        pipeCount: 5,
        timestamp: '2024-01-01T00:00:00.000Z',
        pipelineId: 'test-pipeline-123',
        pipeExecutionTimes: [
          { pipeName: 'pipe-1', executionTime: 50 },
          { pipeName: 'pipe-2', executionTime: 100 },
        ],
        memoryUsage: {
          heapUsed: 1024 * 1024,
          heapTotal: 2048 * 1024,
          external: 512 * 1024,
        },
      };

      expect(metadata.pipelineId).toBe('test-pipeline-123');
      expect(metadata.pipeExecutionTimes).toHaveLength(2);
      expect(metadata.memoryUsage).toBeDefined();
      expect(metadata.memoryUsage?.heapUsed).toBe(1024 * 1024);
    });
  });

  describe('PipelineResult', () => {
    it('should define success result structure', () => {
      const metadata: PipelineMetadata = {
        executionTime: 100,
        pipeCount: 3,
        timestamp: '2024-01-01T00:00:00.000Z',
      };

      const result: PipelineResult<string> = {
        success: true,
        data: 'test-data',
        error: undefined,
        metadata,
      };

      expect(result.success).toBe(true);
      expect(result.data).toBe('test-data');
      expect(result.error).toBeUndefined();
      expect(result.metadata).toBe(metadata);
    });

    it('should define error result structure', () => {
      const metadata: PipelineMetadata = {
        executionTime: 50,
        pipeCount: 1,
        timestamp: '2024-01-01T00:00:00.000Z',
      };

      const error: PipelineError = {
        name: 'PipelineError',
        message: 'Test error',
        code: 'TEST_ERROR',
        timestamp: new Date(),
        recoverable: false,
      } as PipelineError;

      Object.setPrototypeOf(error, Error.prototype);

      const result: PipelineResult = {
        success: false,
        data: undefined,
        error,
        metadata,
      };

      expect(result.success).toBe(false);
      expect(result.data).toBeUndefined();
      expect(result.error).toBe(error);
      expect(result.metadata).toBe(metadata);
    });
  });

  describe('IMiddleware', () => {
    it('should define middleware interface structure', () => {
      const middleware: IMiddleware<string, number> = {
        beforeExecute(input: string, pipe: IPipe<any, any>): string | void {
          return `prefixed-${input}`;
        },
        afterExecute(output: number, pipe: IPipe<any, any>, executionTime: number): number | void {
          return output * 2;
        },
        onError(error: Error, pipe: IPipe<any, any>, input: any): Error | void {
          const pipelineError = error as PipelineError;
          pipelineError.context = { ...pipelineError.context, middlewareHandled: true };
          return pipelineError;
        },
      };

      expect(typeof middleware.beforeExecute).toBe('function');
      expect(typeof middleware.afterExecute).toBe('function');
      expect(typeof middleware.onError).toBe('function');
    });

    it('should allow partial middleware implementation', () => {
      const middleware: IMiddleware = {
        beforeExecute(input: any): any {
          return input;
        },
      };

      expect(typeof middleware.beforeExecute).toBe('function');
      expect(middleware.afterExecute).toBeUndefined();
      expect(middleware.onError).toBeUndefined();
    });
  });

  describe('IPipeline', () => {
    it('should define pipeline interface structure', () => {
      // This is a mock implementation for testing the interface
      const pipeline: IPipeline<string, number> = {
        addPipe<TPipeOutput>(pipe: IPipe<any, TPipeOutput>): IPipeline<string, TPipeOutput> {
          return pipeline as any;
        },
        async execute(input: string): Promise<PipelineResult<number>> {
          return {
            success: true,
            data: 123,
            metadata: {
              executionTime: 100,
              pipeCount: 1,
              timestamp: new Date().toISOString(),
            },
          };
        },
      };

      expect(typeof pipeline.addPipe).toBe('function');
      expect(typeof pipeline.execute).toBe('function');
    });
  });

  describe('ILambdaHandlerFactory', () => {
    it('should define handler factory interface structure', () => {
      // Mock implementation
      const factory: ILambdaHandlerFactory = {
        createApiGatewayHandler<TInput, TOutput>(
          pipeline: IPipeline<TInput, TOutput>
        ): (event: any) => Promise<any> {
          return async (event: any) => ({ statusCode: 200, body: '{}' });
        },
        createSqsHandler<TInput, TOutput>(
          pipeline: IPipeline<TInput, TOutput>
        ): (event: any) => Promise<any> {
          return async (event: any) => ({ batchItemFailures: [] });
        },
        createS3Handler<TInput, TOutput>(
          pipeline: IPipeline<TInput, TOutput>
        ): (event: any) => Promise<any> {
          return async (event: any) => ({ processedObjects: [] });
        },
      };

      expect(typeof factory.createApiGatewayHandler).toBe('function');
      expect(typeof factory.createSqsHandler).toBe('function');
      expect(typeof factory.createS3Handler).toBe('function');
    });
  });

  describe('AWS Event Types', () => {
    it('should define APIGatewayProxyEvent structure', () => {
      const event: APIGatewayProxyEvent = {
        body: '{"test": "data"}',
        headers: { 'Content-Type': 'application/json' },
        httpMethod: 'POST',
        path: '/test',
        queryStringParameters: { param: 'value' },
        pathParameters: { id: '123' },
        stageVariables: { stage: 'dev' },
        requestContext: {
          accountId: '123456789012',
          apiId: 'api-id',
          protocol: 'HTTP/1.1',
          httpMethod: 'POST',
          path: '/test',
          stage: 'dev',
          requestId: 'request-id',
          requestTime: '19/Mar/2024:00:00:00 +0000',
          requestTimeEpoch: 1710806400000,
        },
        resource: '/test',
        isBase64Encoded: false,
      };

      expect(event.body).toBe('{"test": "data"}');
      expect(event.httpMethod).toBe('POST');
      expect(event.path).toBe('/test');
      expect(event.requestContext.apiId).toBe('api-id');
    });

    it('should define SQSEvent structure', () => {
      const event: SQSEvent = {
        Records: [
          {
            messageId: 'msg-1',
            receiptHandle: 'receipt-1',
            body: '{"test": "data"}',
            attributes: { ApproximateReceiveCount: '1' },
            messageAttributes: { customAttr: { dataType: 'String', stringValue: 'value' } },
            md5OfBody: 'md5-hash',
            eventSource: 'aws:sqs',
            eventSourceARN: 'arn:aws:sqs:region:account:queue',
            awsRegion: 'us-east-1',
          },
        ],
      };

      expect(event.Records).toHaveLength(1);
      expect(event.Records[0].messageId).toBe('msg-1');
      expect(event.Records[0].eventSource).toBe('aws:sqs');
    });

    it('should define S3Event structure', () => {
      const event: S3Event = {
        Records: [
          {
            eventVersion: '2.1',
            eventSource: 'aws:s3',
            awsRegion: 'us-east-1',
            eventTime: '2024-01-01T00:00:00.000Z',
            eventName: 'ObjectCreated:Put',
            userIdentity: { principalId: 'AWS:123456789012' },
            requestParameters: { sourceIPAddress: '127.0.0.1' },
            responseElements: {
              'x-amz-request-id': 'request-id',
              'x-amz-id-2': 'id-2',
            },
            s3: {
              s3SchemaVersion: '1.0',
              configurationId: 'config-id',
              bucket: {
                name: 'test-bucket',
                ownerIdentity: { principalId: 'AWS:123456789012' },
                arn: 'arn:aws:s3:::test-bucket',
              },
              object: {
                key: 'test-object.txt',
                size: 1024,
                eTag: 'etag-hash',
                sequencer: 'sequencer',
              },
            },
          },
        ],
      };

      expect(event.Records).toHaveLength(1);
      expect(event.Records[0].eventSource).toBe('aws:s3');
      expect(event.Records[0].s3.bucket.name).toBe('test-bucket');
      expect(event.Records[0].s3.object.key).toBe('test-object.txt');
    });
  });
});

describe('Error Utilities', () => {
  describe('createPipelineError', () => {
    it('should create a PipelineError with basic properties', () => {
      const error = createPipelineError('TEST_ERROR', 'Test error message');

      expect(isPipelineError(error)).toBe(true);
      expect(error.code).toBe('TEST_ERROR');
      expect(error.message).toBe('Test error message');
      expect(error.name).toBe('PipelineError');
      expect(error.timestamp).toBeInstanceOf(Date);
      expect(error.recoverable).toBe(false);
    });

    it('should create a PipelineError with all optional properties', () => {
      const cause = new Error('Original error');
      const error = createPipelineError('VALIDATION_FAILED', 'Validation failed', {
        cause,
        context: { field: 'email', value: 'invalid' },
        pipeName: 'validation-pipe',
        recoverable: true,
      });

      expect(error.cause).toBe(cause);
      expect(error.context).toEqual({ field: 'email', value: 'invalid' });
      expect(error.pipeName).toBe('validation-pipe');
      expect(error.recoverable).toBe(true);
      expect(error.stack).toContain('Caused by:');
    });
  });

  describe('PipelineErrorCodes', () => {
    it('should define all common error codes', () => {
      expect(PipelineErrorCodes.VALIDATION_FAILED).toBe('VALIDATION_FAILED');
      expect(PipelineErrorCodes.INVALID_INPUT).toBe('INVALID_INPUT');
      expect(PipelineErrorCodes.TRANSFORMATION_FAILED).toBe('TRANSFORMATION_FAILED');
      expect(PipelineErrorCodes.EXTERNAL_SERVICE_ERROR).toBe('EXTERNAL_SERVICE_ERROR');
      expect(PipelineErrorCodes.PIPE_EXECUTION_FAILED).toBe('PIPE_EXECUTION_FAILED');
      expect(PipelineErrorCodes.UNEXPECTED_ERROR).toBe('UNEXPECTED_ERROR');
    });
  });

  describe('isPipelineError', () => {
    it('should return true for PipelineError instances', () => {
      const error = createPipelineError('TEST_ERROR', 'Test error');
      expect(isPipelineError(error)).toBe(true);
    });

    it('should return false for regular Error instances', () => {
      const error = new Error('Regular error');
      expect(isPipelineError(error)).toBe(false);
    });

    it('should return false for non-error objects', () => {
      expect(isPipelineError({})).toBe(false);
      expect(isPipelineError(null)).toBe(false);
      expect(isPipelineError(undefined)).toBe(false);
      expect(isPipelineError('string')).toBe(false);
      expect(isPipelineError(123)).toBe(false);
    });
  });

  describe('createSuccessResult', () => {
    it('should create a success result with data', () => {
      const metadata = {
        executionTime: 100,
        pipeCount: 3,
      };
      const result = createSuccessResult('test-data', metadata);

      expect(result.success).toBe(true);
      expect(result.data).toBe('test-data');
      expect(result.error).toBeUndefined();
      expect(result.metadata.executionTime).toBe(100);
      expect(result.metadata.pipeCount).toBe(3);
      expect(result.metadata.timestamp).toBeDefined();
    });

    it('should allow overriding timestamp', () => {
      const customTimestamp = '2024-01-01T00:00:00.000Z';
      const result = createSuccessResult('data', {
        executionTime: 50,
        pipeCount: 1,
        timestamp: customTimestamp,
      });

      expect(result.metadata.timestamp).toBe(customTimestamp);
    });
  });

  describe('createErrorResult', () => {
    it('should create an error result with error', () => {
      const error = createPipelineError('TEST_ERROR', 'Test error');
      const metadata = {
        executionTime: 50,
        pipeCount: 1,
      };
      const result = createErrorResult(error, metadata);

      expect(result.success).toBe(false);
      expect(result.data).toBeUndefined();
      expect(result.error).toBe(error);
      expect(result.metadata.executionTime).toBe(50);
      expect(result.metadata.pipeCount).toBe(1);
      expect(result.metadata.timestamp).toBeDefined();
    });
  });
});

describe('Type Utilities', () => {
  describe('createPipeFromAsyncFunction', () => {
    it('should create a pipe from an async function', async () => {
      const asyncFn = async (input: string) => parseInt(input, 10);
      const pipe = createPipeFromAsyncFunction(asyncFn, 'parse-int', 'Parses string to int');

      expect(pipe.name).toBe('parse-int');
      expect(pipe.description).toBe('Parses string to int');
      
      const result = await pipe.execute('123');
      expect(result).toBe(123);
    });
  });

  describe('createPipeFromSyncFunction', () => {
    it('should create a pipe from a sync function', async () => {
      const syncFn = (input: string) => input.toUpperCase();
      const pipe = createPipeFromSyncFunction(syncFn, 'uppercase', 'Converts to uppercase');

      expect(pipe.name).toBe('uppercase');
      expect(pipe.description).toBe('Converts to uppercase');
      
      const result = await pipe.execute('hello');
      expect(result).toBe('HELLO');
    });
  });

  describe('Type inference utilities', () => {
    it('should infer pipe input and output types', () => {
      const pipe: IPipe<string, number> = {
        async execute(input: string): Promise<number> {
          return parseInt(input, 10);
        },
      };

      // These are type-level tests, so we just verify the types exist
      type InputType = PipeInput<typeof pipe>;
      type OutputType = PipeOutput<typeof pipe>;

      // Runtime assertion that the types are used correctly
      expect(typeof pipe.execute).toBe('function');
    });
  });
});