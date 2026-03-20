# Exemplo Avançado - Handler SQS com Processamento em Lote

Este exemplo mostra como criar um handler Lambda para processar mensagens SQS com suporte a batch processing, retry e dead letter queue.

## 🎯 Cenário

Processar pedidos de e-commerce recebidos via SQS:
- Cada mensagem contém um pedido
- Validar o pedido
- Processar pagamento
- Atualizar estoque
- Enviar confirmação por email
- Suportar processamento em lote (até 10 mensagens por vez)
- Implementar retry automático para falhas temporárias
- Enviar falhas permanentes para DLQ

## 📁 Estrutura

```
sqs-example/
├── src/
│   ├── handlers/
│   │   └── order-processor.ts
│   ├── pipes/
│   │   └── order-pipes.ts
│   ├── types/
│   │   └── order.types.ts
│   └── index.ts
└── package.json
```

## 🚀 Passo 1: Definir Tipos

```typescript
// src/types/order.types.ts

/**
 * Mensagem SQS contendo pedido
 */
export interface SqsOrderMessage {
  messageId: string
  receiptHandle: string
  body: OrderData
  attributes: Record<string, string>
}

/**
 * Dados do pedido
 */
export interface OrderData {
  orderId: string
  customerId: string
  items: OrderItem[]
  totalAmount: number
  shippingAddress: Address
  paymentMethod: 'credit_card' | 'pix' | 'boleto'
}

export interface OrderItem {
  productId: string
  quantity: number
  unitPrice: number
}

export interface Address {
  street: string
  number: string
  city: string
  state: string
  zipCode: string
}

/**
 * Resultado do processamento
 */
export interface OrderProcessingResult {
  orderId: string
  status: 'processed' | 'failed'
  processingTime: number
  errors?: string[]
  metadata: {
    paymentProcessed: boolean
    inventoryUpdated: boolean
    emailSent: boolean
  }
}

/**
 * Resposta do handler SQS
 */
export interface SqsBatchResponse {
  batchItemFailures: Array<{
    itemIdentifier: string
  }>
}
```

## 🚀 Passo 2: Criar Pipes Especializadas

```typescript
// src/pipes/order-pipes.ts

import { IPipe } from '@seu-usuario/lambda-pipeline'
import { 
  SqsOrderMessage, 
  OrderData, 
  OrderProcessingResult 
} from '../types/order.types'

/**
 * Pipe: Parse e valida mensagem SQS
 */
export const parseSqsMessage: IPipe<SqsOrderMessage, OrderData> = async (message) => {
  console.log(`Processando mensagem ${message.messageId}`)
  
  try {
    // Valida estrutura básica
    if (!message.body || typeof message.body !== 'object') {
      throw new Error('Mensagem SQS inválida: body ausente ou mal formatado')
    }
    
    const order = message.body
    
    // Validações de negócio
    if (!order.orderId) {
      throw new Error('orderId é obrigatório')
    }
    
    if (!order.items || order.items.length === 0) {
      throw new Error('Pedido deve conter pelo menos um item')
    }
    
    if (order.totalAmount <= 0) {
      throw new Error('totalAmount deve ser maior que zero')
    }
    
    return order
  } catch (error) {
    console.error(`Erro ao parsear mensagem ${message.messageId}:`, error)
    throw error
  }
}

/**
 * Pipe: Processa pagamento
 */
export const processPayment: IPipe<OrderData, OrderData> = async (order) => {
  console.log(`Processando pagamento para pedido ${order.orderId}`)
  
  // Simula chamada a gateway de pagamento
  await new Promise(resolve => setTimeout(resolve, 100))
  
  // Simula diferentes cenários baseado no método de pagamento
  const successRate = {
    credit_card: 0.95,
    pix: 0.98,
    boleto: 0.99
  }
  
  const rate = successRate[order.paymentMethod] || 0.95
  
  if (Math.random() > rate) {
    throw new Error(`Falha no processamento do pagamento via ${order.paymentMethod}`)
  }
  
  console.log(`Pagamento processado com sucesso para pedido ${order.orderId}`)
  return order
}

/**
 * Pipe: Atualiza estoque
 */
export const updateInventory: IPipe<OrderData, OrderData> = async (order) => {
  console.log(`Atualizando estoque para pedido ${order.orderId}`)
  
  // Simula atualização de estoque
  await new Promise(resolve => setTimeout(resolve, 150))
  
  // Verifica disponibilidade de cada item
  for (const item of order.items) {
    // Simula verificação de estoque
    if (item.quantity > 100) {
      throw new Error(`Estoque insuficiente para produto ${item.productId}`)
    }
  }
  
  console.log(`Estoque atualizado para pedido ${order.orderId}`)
  return order
}

/**
 * Pipe: Envia email de confirmação
 */
export const sendConfirmationEmail: IPipe<OrderData, OrderProcessingResult> = async (order) => {
  console.log(`Enviando email para pedido ${order.orderId}`)
  
  const startTime = Date.now()
  
  // Simula envio de email
  await new Promise(resolve => setTimeout(resolve, 200))
  
  // Simula falha ocasional no envio de email
  if (Math.random() > 0.9) {
    console.warn(`Falha no envio de email para pedido ${order.orderId}`)
    // Não lança erro - email não é crítico para o processamento
  }
  
  const processingTime = Date.now() - startTime
  
  return {
    orderId: order.orderId,
    status: 'processed',
    processingTime,
    metadata: {
      paymentProcessed: true,
      inventoryUpdated: true,
      emailSent: Math.random() > 0.9 ? false : true
    }
  }
}

/**
 * Pipe: Trata erros e formata resultado
 */
export const handleProcessingError: IPipe<Error, OrderProcessingResult> = async (error, context) => {
  console.error(`Erro no processamento:`, error)
  
  // Extrai orderId do contexto se disponível
  const orderId = context?.orderId || 'unknown'
  
  return {
    orderId,
    status: 'failed',
    processingTime: 0,
    errors: [error.message],
    metadata: {
      paymentProcessed: false,
      inventoryUpdated: false,
      emailSent: false
    }
  }
}
```

## 🚀 Passo 3: Criar Handler SQS com Batch Processing

```typescript
// src/handlers/order-processor.ts

import { 
  createLambdaHandler, 
  Pipeline,
  loggingMiddleware,
  retryMiddleware,
  circuitBreakerMiddleware 
} from '@seu-usuario/lambda-pipeline'
import {
  parseSqsMessage,
  processPayment,
  updateInventory,
  sendConfirmationEmail,
  handleProcessingError
} from '../pipes/order-pipes'
import { SqsOrderMessage, OrderProcessingResult, SqsBatchResponse } from '../types/order.types'

/**
 * Pipeline para processamento individual de pedido
 */
const orderProcessingPipeline = new Pipeline<SqsOrderMessage, OrderProcessingResult>()
  .use(loggingMiddleware({
    logInput: true,
    logOutput: true,
    logErrors: true
  }))
  .use(retryMiddleware({
    maxAttempts: 3,
    delayMs: 1000,
    retryableErrors: [/estoque/i, /pagamento/i] // Regex para erros retentáveis
  }))
  .use(circuitBreakerMiddleware({
    failureThreshold: 5,
    resetTimeout: 60000,
    halfOpenMaxAttempts: 3
  }))
  .addPipe(parseSqsMessage)
  .addPipe(processPayment)
  .addPipe(updateInventory)
  .addPipe(sendConfirmationEmail)
  .addErrorHandler(handleProcessingError)

/**
 * Processa um lote de mensagens SQS
 */
async function processBatch(messages: SqsOrderMessage[]): Promise<SqsBatchResponse> {
  const batchItemFailures: Array<{ itemIdentifier: string }> = []
  
  // Processa cada mensagem em paralelo (com limite de concorrência)
  const concurrencyLimit = 5
  const results = await Promise.allSettled(
    messages.map(async (message, index) => {
      // Limita concorrência
      if (index >= concurrencyLimit) {
        await new Promise(resolve => setTimeout(resolve, index * 10))
      }
      
      try {
        const result = await orderProcessingPipeline.execute(message)
        
        if (result.status === 'failed') {
          console.error(`Pedido ${result.orderId} falhou:`, result.errors)
          batchItemFailures.push({
            itemIdentifier: message.messageId
          })
        } else {
          console.log(`Pedido ${result.orderId} processado em ${result.processingTime}ms`)
        }
        
        return result
      } catch (error) {
        console.error(`Erro fatal processando mensagem ${message.messageId}:`, error)
        batchItemFailures.push({
          itemIdentifier: message.messageId
        })
        throw error
      }
    })
  )
  
  // Log de resumo do batch
  const succeeded = results.filter(r => r.status === 'fulfilled').length
  const failed = results.filter(r => r.status === 'rejected').length
  
  console.log(`Batch processado: ${succeeded} sucesso, ${failed} falhas`)
  
  return { batchItemFailures }
}

/**
 * Handler Lambda para SQS
 */
export const handler = createLambdaHandler({
  eventType: 'sqs',
  config: {
    timeout: 60, // 60 segundos para processar batch
    enableLogging: true,
    enableMetrics: true,
    parseEvent: (event) => {
      // Converte evento SQS para array de mensagens
      const messages: SqsOrderMessage[] = event.Records.map(record => ({
        messageId: record.messageId,
        receiptHandle: record.receiptHandle,
        body: JSON.parse(record.body),
        attributes: record.attributes || {}
      }))
      
      return messages
    },
    formatResponse: (processingResults: SqsBatchResponse) => {
      // Formata resposta para SQS Batch Response
      return processingResults
    }
  },
  
  // Handler customizado para batch processing
  customHandler: async (parsedEvent: SqsOrderMessage[]) => {
    return processBatch(parsedEvent)
  }
})
```

## 🚀 Passo 4: Configuração do SQS

### 1. Fila Principal (orders.fifo)

```json
{
  "QueueName": "orders.fifo",
  "Attributes": {
    "FifoQueue": "true",
    "ContentBasedDeduplication": "true",
    "VisibilityTimeout": "300",
    "MessageRetentionPeriod": "1209600",
    "ReceiveMessageWaitTimeSeconds": "20"
  }
}
```

### 2. Dead Letter Queue (orders-dlq.fifo)

```json
{
  "QueueName": "orders-dlq.fifo",
  "Attributes": {
    "FifoQueue": "true",
    "MessageRetentionPeriod": "1209600"
  }
}
```

### 3. Configuração do Redrive Policy

```json
{
  "redrivePolicy": {
    "deadLetterTargetArn": "arn:aws:sqs:us-east-1:123456789012:orders-dlq.fifo",
    "maxReceiveCount": "3"
  }
}
```

## 🚀 Passo 5: Testar Localmente

### 1. Criar Mock de Evento SQS

```typescript
// test-sqs.ts
import { handler } from './src/handlers/order-processor'

const mockSqsEvent = {
  Records: [
    {
      messageId: 'msg-001',
      receiptHandle: 'receipt-001',
      body: JSON.stringify({
        orderId: 'ORD-001',
        customerId: 'CUST-001',
        items: [
          { productId: 'PROD-001', quantity: 2, unitPrice: 29.99 }
        ],
        totalAmount: 59.98,
        shippingAddress: {
          street: 'Rua das Flores',
          number: '123',
          city: 'São Paulo',
          state: 'SP',
          zipCode: '01234-567'
        },
        paymentMethod: 'credit_card'
      }),
      attributes: {
        ApproximateReceiveCount: '1',
        SentTimestamp: '1678901234567'
      }
    },
    {
      messageId: 'msg-002',
      receiptHandle: 'receipt-002',
      body: JSON.stringify({
        orderId: 'ORD-002',
        customerId: 'CUST-002',
        items: [
          { productId: 'PROD-002', quantity: 1, unitPrice: 99.99 }
        ],
        totalAmount: 99.99,
        shippingAddress: {
          street: 'Av. Paulista',
          number: '1000',
          city: 'São Paulo',
          state: 'SP',
          zipCode: '01310-100'
        },
        paymentMethod: 'pix'
      }),
      attributes: {
        ApproximateReceiveCount: '1',
        SentTimestamp: '1678901234568'
      }
    }
  ]
}

async function test() {
  console.log('Testando handler SQS com batch processing...')
  
  try {
    const result = await handler(mockSqsEvent as any)
    console.log('✅ Batch processado!')
    console.log('Resultado:', JSON.stringify(result, null, 2))
    
    if (result.batchItemFailures.length > 0) {
      console.log(`⚠️  ${result.batchItemFailures.length} mensagens falharam`)
    }
  } catch (error) {
    console.error('❌ Erro:', error)
  }
}

test()
```

### 2. Executar Teste

```bash
npx ts-node test-sqs.ts
```

## 🚀 Passo 6: Configurar Lambda

### 1. Configuração Básica

```bash
aws lambda create-function \
  --function-name order-processor \
  --runtime nodejs18.x \
  --handler dist/handlers/order-processor.handler \
  --role arn:aws:iam::123456789012:role/lambda-sqs-role \
  --timeout 60 \
  --memory-size 512 \
  --environment Variables="{LOG_LEVEL=info,NODE_ENV=production}"
```

### 2. Trigger SQS

```bash
aws lambda create-event-source-mapping \
  --function-name order-processor \
  --event-source-arn arn:aws:sqs:us-east-1:123456789012:orders.fifo \
  --batch-size 10 \
  --maximum-batching-window-in-seconds 10 \
  --function-response-types "ReportBatchItemFailures"
```

## 🚀 Passo 7: Monitoramento e Métricas

### 1. CloudWatch Metrics

```typescript
// Adicione ao seu handler
import { metricsMiddleware } from '@seu-usuario/lambda-pipeline'

const orderProcessingPipeline = new Pipeline()
  .use(metricsMiddleware({
    namespace: 'ECommerce',
    dimensions: {
      Service: 'OrderProcessor',
      Environment: process.env.NODE_ENV || 'development'
    },
    metrics: ['ProcessingTime', 'SuccessRate', 'BatchSize']
  }))
  // ... resto do pipeline
```

### 2. Logs Estruturados

```typescript
import { structuredLoggingMiddleware } from '@seu-usuario/lambda-pipeline'

const orderProcessingPipeline = new Pipeline()
  .use(structuredLoggingMiddleware({
    include: ['orderId', 'customerId', 'totalAmount', 'processingTime'],
    exclude: ['creditCardNumber', 'cvv'] // Dados sensíveis
  }))
  // ... resto do pipeline
```

## 🎯 Melhores Práticas

### 1. Idempotência
```typescript
// Use messageId ou orderId para garantir idempotência
const processedOrders = new Set<string>()

export const idempotencyCheck: IPipe<SqsOrderMessage, SqsOrderMessage> = async (message) => {
  if (processedOrders.has(message.messageId)) {
    throw new Error(`Mensagem ${message.messageId} já processada`)
  }
  processedOrders.add(message.messageId)
  return message
}
```

### 2. Backpressure
```typescript
// Limite a taxa de processamento
const processingSemaphore = new Semaphore(5) // Máximo 5 processamentos concorrentes

async function processWithBackpressure(message: SqsOrderMessage) {
  await processingSemaphore.acquire()
  try {
    return await orderProcessingPipeline.execute(message)
  } finally {
    processingSemaphore.release()
  }
}
```

### 3. Circuit Breaker
```typescript
// Já incluído no exemplo via middleware
.use(circuitBreakerMiddleware({
  failureThreshold: 5,
  resetTimeout: 60000,
  halfOpenMaxAttempts: 3
}))
```

## 📊 Métricas de Sucesso

- **Throughput**: 100-1000 mensagens/minuto
- **Latência**: < 500ms por mensagem
- **Success Rate**: > 99.5%
- **DLQ Rate**: < 0.5%
- **Concurrency**: 5-10 execuções paralelas

## 🔍 Solução de Problemas

### Problema: Mensagens ficam presas na fila
**Solução**: Ajuste `VisibilityTimeout` e `maxReceiveCount`

### Problema: Alta latência
**Solução**: 
- Aumente `memory-size` da Lambda
- Otimize pipes com maior custo
- Use processamento paralelo dentro do batch

### Problema: Erros intermitentes
**Solução**:
- Implemente `retryMiddleware`
- Use `circuitBreakerMiddleware`
- Adicione logging detalhado

---

**Pronto para produção!** Este handler está preparado para processar milhares de pedidos por hora com resiliência e monitoramento completo.