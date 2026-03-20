// Template para criação de nova Lambda Function com Pipeline
// Copie este arquivo e adapte para sua necessidade

import {
  Pipeline,
  IPipe,
  createLambdaHandler,
  loggingMiddleware,
  validationMiddleware,
  retryMiddleware,
  metricsMiddleware
} from '../src'
import { z } from 'zod' // ou sua biblioteca de validação preferida

// ============================================================================
// 1. DEFINIÇÃO DE TIPOS
// ============================================================================

/**
 * Input do seu handler
 * @interface InputType
 */
export interface InputType {
  // Defina os campos do input aqui
  id?: string
  data: Record<string, any>
  metadata?: {
    source: string
    timestamp: string
  }
}

/**
 * Output do seu pipeline
 * @interface OutputType
 */
export interface OutputType {
  // Defina os campos do output aqui
  success: boolean
  result: any
  processingTime: number
  metadata: Record<string, any>
}

/**
 * Resposta formatada para AWS
 * @interface AwsResponse
 */
export interface AwsResponse {
  statusCode: number
  body: string
  headers?: Record<string, string>
}

// ============================================================================
// 2. SCHEMAS DE VALIDAÇÃO (opcional)
// ============================================================================

/**
 * Schema de validação com Zod
 * @constant inputSchema
 */
export const inputSchema = z.object({
  id: z.string().optional(),
  data: z.record(z.any()),
  metadata: z.object({
    source: z.string(),
    timestamp: z.string().datetime()
  }).optional()
})

// ============================================================================
// 3. PIPES IMPLEMENTATION
// ============================================================================

/**
 * Pipe 1: Validação e parse do input
 * @function validateAndParsePipe
 */
export const validateAndParsePipe: IPipe<any, InputType> = async (rawInput) => {
  console.log('Validando e parseando input')
  
  // Implemente sua lógica de validação aqui
  // Pode usar o schema definido acima
  
  return {
    id: rawInput.id || `gen_${Date.now()}`,
    data: rawInput.data || {},
    metadata: rawInput.metadata
  }
}

/**
 * Pipe 2: Processamento de negócio
 * @function businessLogicPipe
 */
export const businessLogicPipe: IPipe<InputType, Partial<OutputType>> = async (input) => {
  console.log(`Executando lógica de negócio para ${input.id}`)
  
  const startTime = Date.now()
  
  // Implemente sua lógica de negócio aqui
  // Exemplo: transformação de dados, cálculos, etc.
  
  const result = {
    // Sua lógica aqui
    processed: true,
    inputId: input.id,
    dataSize: Object.keys(input.data).length
  }
  
  const processingTime = Date.now() - startTime
  
  return {
    success: true,
    result,
    processingTime,
    metadata: {
      ...input.metadata,
      processedAt: new Date().toISOString()
    }
  }
}

/**
 * Pipe 3: Integração com serviços externos
 * @function externalServicePipe
 */
export const externalServicePipe: IPipe<Partial<OutputType>, OutputType> = async (input) => {
  console.log('Integrando com serviços externos')
  
  // Exemplo: chamada a API externa, banco de dados, etc.
  // Use retryMiddleware para resiliência
  
  try {
    // Simulação de chamada externa
    await new Promise(resolve => setTimeout(resolve, 100))
    
    return {
      ...input,
      metadata: {
        ...input.metadata,
        externalServiceCalled: true,
        externalServiceStatus: 'success'
      }
    } as OutputType
  } catch (error) {
    console.error('Erro em serviço externo:', error)
    throw error
  }
}

/**
 * Pipe 4: Formatação da resposta
 * @function formatResponsePipe
 */
export const formatResponsePipe: IPipe<OutputType, AwsResponse> = async (output) => {
  console.log('Formatando resposta')
  
  // Determine status code baseado no resultado
  const statusCode = output.success ? 200 : 500
  
  return {
    statusCode,
    body: JSON.stringify({
      success: output.success,
      data: output.result,
      metadata: output.metadata,
      timestamp: new Date().toISOString()
    }),
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Credentials': 'true'
    }
  }
}

/**
 * Pipe de tratamento de erro
 * @function errorHandlerPipe
 */
export const errorHandlerPipe: IPipe<Error, AwsResponse> = async (error) => {
  console.error('Erro no pipeline:', error)
  
  // Classifique o erro para determinar status code apropriado
  let statusCode = 500
  let errorMessage = 'Internal server error'
  
  if (error.message.includes('validation') || error.message.includes('invalid')) {
    statusCode = 400
    errorMessage = error.message
  } else if (error.message.includes('not found')) {
    statusCode = 404
    errorMessage = error.message
  } else if (error.message.includes('unauthorized') || error.message.includes('forbidden')) {
    statusCode = 403
    errorMessage = error.message
  }
  
  return {
    statusCode,
    body: JSON.stringify({
      success: false,
      error: errorMessage,
      timestamp: new Date().toISOString()
    }),
    headers: {
      'Content-Type': 'application/json'
    }
  }
}

// ============================================================================
// 4. PIPELINE CONSTRUCTION
// ============================================================================

/**
 * Criação do pipeline principal
 * @function createMainPipeline
 */
export const createMainPipeline = () => {
  return new Pipeline<any, AwsResponse>()
    // Middleware para logging
    .use(loggingMiddleware({
      logInput: process.env.NODE_ENV !== 'production',
      logOutput: process.env.NODE_ENV !== 'production',
      logErrors: true
    }))
    
    // Middleware para validação (opcional)
    // .use(validationMiddleware(inputSchema))
    
    // Middleware para retry em falhas temporárias
    .use(retryMiddleware({
      maxAttempts: 3,
      delayMs: 1000,
      retryableErrors: [/timeout/i, /network/i, /temporary/i]
    }))
    
    // Middleware para métricas
    .use(metricsMiddleware({
      namespace: 'MyApp',
      dimensions: {
        Service: 'MyLambda',
        Environment: process.env.NODE_ENV || 'development'
      }
    }))
    
    // Adiciona as pipes em sequência
    .addPipe(validateAndParsePipe)
    .addPipe(businessLogicPipe)
    .addPipe(externalServicePipe)
    .addPipe(formatResponsePipe)
    
    // Handler de erro global
    .addErrorHandler(errorHandlerPipe)
}

// ============================================================================
// 5. LAMBDA HANDLER
// ============================================================================

/**
 * Pipeline principal
 * @constant mainPipeline
 */
const mainPipeline = createMainPipeline()

/**
 * Handler Lambda para API Gateway
 * @constant apiGatewayHandler
 */
export const apiGatewayHandler = createLambdaHandler({
  pipeline: mainPipeline,
  eventType: 'api-gateway',
  config: {
    timeout: 30,
    enableLogging: true,
    enableMetrics: true,
    parseEvent: (event) => {
      // Parser customizado para API Gateway
      try {
        const body = event.body ? JSON.parse(event.body) : {}
        return {
          ...body,
          metadata: {
            source: 'api-gateway',
            timestamp: new Date().toISOString(),
            path: event.requestContext?.path,
            method: event.requestContext?.httpMethod
          }
        }
      } catch (error) {
        throw new Error(`Invalid JSON in request body: ${error.message}`)
      }
    }
  }
})

/**
 * Handler Lambda para SQS
 * @constant sqsHandler
 */
export const sqsHandler = createLambdaHandler({
  pipeline: mainPipeline,
  eventType: 'sqs',
  config: {
    timeout: 60,
    batchSize: 10,
    enableLogging: true,
    parseEvent: (event) => {
      // Parser para SQS
      return event.Records.map(record => ({
        ...JSON.parse(record.body),
        metadata: {
          source: 'sqs',
          timestamp: new Date().toISOString(),
          messageId: record.messageId
        }
      }))
    }
  }
})

/**
 * Handler Lambda para S3
 * @constant s3Handler
 */
export const s3Handler = createLambdaHandler({
  pipeline: mainPipeline,
  eventType: 's3',
  config: {
    timeout: 60,
    enableLogging: true,
    parseEvent: (event) => {
      // Parser para S3
      return event.Records.map(record => ({
        bucket: record.s3.bucket.name,
        key: record.s3.object.key,
        size: record.s3.object.size,
        metadata: {
          source: 's3',
          timestamp: new Date().toISOString(),
          eventName: record.eventName
        }
      }))
    }
  }
})

// ============================================================================
// 6. EXPORTS PRINCIPAIS
// ============================================================================

/**
 * Handler principal (API Gateway por padrão)
 * Exporte este para sua Lambda Function
 */
export const handler = apiGatewayHandler

/**
 * Exporte todos os handlers se necessário
 */
export const handlers = {
  apiGateway: apiGatewayHandler,
  sqs: sqsHandler,
  s3: s3Handler
}

/**
 * Exporte o pipeline para testes
 */
export { mainPipeline }

/**
 * Exporte pipes individuais para reuso
 */
export const pipes = {
  validateAndParse: validateAndParsePipe,
  businessLogic: businessLogicPipe,
  externalService: externalServicePipe,
  formatResponse: formatResponsePipe,
  errorHandler: errorHandlerPipe
}

// ============================================================================
// 7. TESTES (exemplo)
// ============================================================================

/**
 * Teste básico do pipeline
 * Execute: npx ts-node templates/new-lambda-template.ts
 */
if (require.main === module) {
  async function testPipeline() {
    console.log('Testando pipeline...')
    
    const testInput = {
      data: { test: 'value' },
      metadata: {
        source: 'test',
        timestamp: new Date().toISOString()
      }
    }
    
    try {
      const result = await mainPipeline.execute(testInput)
      console.log('✅ Teste bem sucedido!')
      console.log('Resultado:', JSON.stringify(result, null, 2))
    } catch (error) {
      console.error('❌ Teste falhou:', error)
    }
  }
  
  testPipeline()
}

// ============================================================================
// 8. INSTRUÇÕES DE USO
// ============================================================================

/*
INSTRUÇÕES PARA USAR ESTE TEMPLATE:

1. COPIE O ARQUIVO:
   cp templates/new-lambda-template.ts src/handlers/meu-handler.ts

2. ADAPTE OS TIPOS:
   - Altere InputType, OutputType, AwsResponse
   - Atualize os schemas de validação se necessário

3. IMPLEMENTE AS PIPES:
   - validateAndParsePipe: Validação e limpeza do input
   - businessLogicPipe: Lógica principal de negócio
   - externalServicePipe: Integrações externas
   - formatResponsePipe: Formatação da resposta
   - errorHandlerPipe: Tratamento de erros

4. CONFIGURE O PIPELINE:
   - Adicione/remova middleware conforme necessidade
   - Ajuste a ordem das pipes
   - Configure timeout e outras opções

5. ESCOLHA O HANDLER:
   - Use apiGatewayHandler para APIs REST
   - Use sqsHandler para filas SQS
   - Use s3Handler para eventos S3
   - Ou crie seu próprio parser

6. TESTE:
   - Execute o teste no final do arquivo
   - Crie testes unitários para cada pipe
   - Teste o pipeline completo

7. DEPLOY:
   - Exporte o handler correto
   - Configure a Lambda na AWS
   - Teste em ambiente de staging

DICAS:
- Mantenha as pipes pequenas e focadas
- Use middleware para cross-cutting concerns
- Adicione logging adequado
- Implemente métricas para monitoramento
- Trate todos os erros apropriadamente
*/