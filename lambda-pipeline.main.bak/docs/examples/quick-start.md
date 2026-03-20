# Início Rápido - Criando seu Primeiro Handler Lambda

Este guia mostra como criar seu primeiro handler Lambda usando a estrutura de pipeline em menos de 10 minutos.

## 🎯 Objetivo

Criar uma Lambda Function que:
1. Recebe um evento HTTP (API Gateway)
2. Valida o input
3. Processa os dados
4. Retorna uma resposta formatada

## 📁 Estrutura do Projeto

```
meu-projeto/
├── src/
│   ├── handlers/
│   │   └── user-handler.ts
│   ├── pipes/
│   │   └── user-pipes.ts
│   ├── types/
│   │   └── user.types.ts
│   └── index.ts
└── package.json
```

## 🚀 Passo 1: Definir os Tipos

```typescript
// src/types/user.types.ts

/**
 * Input da API para criação de usuário
 */
export interface CreateUserInput {
  name: string
  email: string
  age?: number
}

/**
 * Output do pipeline após processamento
 */
export interface CreateUserOutput {
  userId: string
  name: string
  email: string
  age: number
  createdAt: string
  status: 'active' | 'pending'
}

/**
 * Resposta da API Gateway
 */
export interface ApiResponse {
  statusCode: number
  body: string
  headers: Record<string, string>
}
```

## 🚀 Passo 2: Criar as Pipes

```typescript
// src/pipes/user-pipes.ts

import { IPipe } from '@seu-usuario/lambda-pipeline'
import { CreateUserInput, CreateUserOutput } from '../types/user.types'

/**
 * Pipe de validação de input
 */
export const validateUserInput: IPipe<CreateUserInput, CreateUserInput> = async (input) => {
  console.log('Validando input do usuário:', input)
  
  // Validações básicas
  if (!input.name || input.name.trim().length < 2) {
    throw new Error('Nome deve ter pelo menos 2 caracteres')
  }
  
  if (!input.email || !input.email.includes('@')) {
    throw new Error('Email inválido')
  }
  
  if (input.age && (input.age < 0 || input.age > 150)) {
    throw new Error('Idade deve estar entre 0 e 150')
  }
  
  // Retorna input validado
  return {
    name: input.name.trim(),
    email: input.email.toLowerCase().trim(),
    age: input.age || 18 // Valor padrão
  }
}

/**
 * Pipe de processamento de usuário
 */
export const processUser: IPipe<CreateUserInput, CreateUserOutput> = async (input) => {
  console.log('Processando usuário:', input)
  
  // Simula geração de ID
  const userId = `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  
  // Determina status baseado na idade
  const status = input.age >= 18 ? 'active' : 'pending'
  
  return {
    userId,
    name: input.name,
    email: input.email,
    age: input.age,
    createdAt: new Date().toISOString(),
    status
  }
}

/**
 * Pipe de formatação de resposta
 */
export const formatResponse: IPipe<CreateUserOutput, ApiResponse> = async (output) => {
  console.log('Formatando resposta:', output)
  
  return {
    statusCode: 201,
    body: JSON.stringify({
      success: true,
      data: output,
      message: 'Usuário criado com sucesso',
      timestamp: new Date().toISOString()
    }),
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Credentials': 'true'
    }
  }
}
```

## 🚀 Passo 3: Criar o Handler

```typescript
// src/handlers/user-handler.ts

import { createLambdaHandler, Pipeline } from '@seu-usuario/lambda-pipeline'
import { 
  validateUserInput, 
  processUser, 
  formatResponse 
} from '../pipes/user-pipes'
import { 
  CreateUserInput, 
  CreateUserOutput,
  ApiResponse 
} from '../types/user.types'

/**
 * Cria o pipeline para criação de usuário
 */
const createUserPipeline = new Pipeline<CreateUserInput, ApiResponse>()
  .addPipe(validateUserInput)
  .addPipe(processUser)
  .addPipe(formatResponse)

/**
 * Handler Lambda para criação de usuário
 */
export const handler = createLambdaHandler({
  pipeline: createUserPipeline,
  eventType: 'api-gateway',
  config: {
    timeout: 30,
    enableLogging: true,
    enableMetrics: true,
    parseEvent: (event) => {
      // Parser customizado para evento API Gateway
      try {
        const body = JSON.parse(event.body || '{}')
        return body as CreateUserInput
      } catch (error) {
        throw new Error('Invalid JSON in request body')
      }
    }
  }
})
```

## 🚀 Passo 4: Ponto de Entrada

```typescript
// src/index.ts

// Exporta todos os handlers
export { handler as createUserHandler } from './handlers/user-handler'

// Exporta utilitários para uso em outros handlers
export * from '@seu-usuario/lambda-pipeline'
```

## 🚀 Passo 5: Configurar o Package.json

```json
{
  "name": "meu-projeto-lambda",
  "version": "1.0.0",
  "main": "dist/index.js",
  "scripts": {
    "dev": "ts-node-dev --respawn --transpile-only src/index.ts",
    "build": "tsc",
    "package": "npm run build && zip -r dist/lambda.zip dist/",
    "deploy": "aws lambda update-function-code --function-name create-user --zip-file fileb://dist/lambda.zip"
  },
  "dependencies": {
    "@seu-usuario/lambda-pipeline": "^1.0.0"
  },
  "devDependencies": {
    "typescript": "^5.0.0",
    "ts-node-dev": "^2.0.0",
    "@types/node": "^20.0.0"
  }
}
```

## 🚀 Passo 6: Testar Localmente

### 1. Crie um Arquivo de Teste

```typescript
// test-local.ts
import { handler } from './src/handlers/user-handler'

// Simula um evento API Gateway
const mockEvent = {
  body: JSON.stringify({
    name: 'João Silva',
    email: 'joao@email.com',
    age: 30
  }),
  headers: {
    'Content-Type': 'application/json'
  },
  requestContext: {
    httpMethod: 'POST',
    path: '/users'
  }
}

async function test() {
  console.log('Testando handler localmente...')
  
  try {
    const result = await handler(mockEvent as any)
    console.log('✅ Sucesso!')
    console.log('Resposta:', JSON.stringify(result, null, 2))
  } catch (error) {
    console.error('❌ Erro:', error)
  }
}

test()
```

### 2. Execute o Teste

```bash
npx ts-node test-local.ts
```

**Saída esperada:**
```json
{
  "statusCode": 201,
  "body": "{\"success\":true,\"data\":{\"userId\":\"user_1678901234567_abc123def\",\"name\":\"João Silva\",\"email\":\"joao@email.com\",\"age\":30,\"createdAt\":\"2024-01-15T10:30:00.000Z\",\"status\":\"active\"},\"message\":\"Usuário criado com sucesso\",\"timestamp\":\"2024-01-15T10:30:00.001Z\"}",
  "headers": {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Credentials": "true"
  }
}
```

## 🚀 Passo 7: Adicionar Middleware (Opcional)

Melhore seu handler adicionando middleware:

```typescript
// Atualize o handler para incluir middleware
import { 
  createLambdaHandler, 
  Pipeline,
  loggingMiddleware,
  validationMiddleware 
} from '@seu-usuario/lambda-pipeline'

// Schema de validação com Zod (exemplo)
import { z } from 'zod'

const userSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  age: z.number().min(0).max(150).optional()
})

const createUserPipeline = new Pipeline<CreateUserInput, ApiResponse>()
  .use(loggingMiddleware()) // Log automático
  .use(validationMiddleware(userSchema)) // Validação com schema
  .addPipe(validateUserInput)
  .addPipe(processUser)
  .addPipe(formatResponse)

// Restante do código permanece igual...
```

## 🚀 Passo 8: Adicionar Testes

```typescript
// src/__tests__/user-handler.test.ts

import { handler } from '../handlers/user-handler'

describe('User Handler', () => {
  test('deve criar usuário com sucesso', async () => {
    const event = {
      body: JSON.stringify({
        name: 'Maria Santos',
        email: 'maria@email.com',
        age: 25
      })
    }

    const result = await handler(event as any)
    
    expect(result.statusCode).toBe(201)
    expect(JSON.parse(result.body).success).toBe(true)
    expect(JSON.parse(result.body).data.name).toBe('Maria Santos')
  })

  test('deve falhar com email inválido', async () => {
    const event = {
      body: JSON.stringify({
        name: 'Teste',
        email: 'email-invalido',
        age: 25
      })
    }

    const result = await handler(event as any)
    
    expect(result.statusCode).toBe(400)
    expect(JSON.parse(result.body).success).toBe(false)
  })
})
```

## 🚀 Passo 9: Build e Deploy

```bash
# Build do projeto
npm run build

# Cria pacote para deploy
npm run package

# Deploy para AWS Lambda
npm run deploy
```

## 📝 Resumo

Em menos de 10 minutos você:

1. ✅ Definiu tipos TypeScript para seu handler
2. ✅ Criou pipes para validação, processamento e formatação
3. ✅ Criou um handler Lambda com pipeline
4. ✅ Testou localmente
5. ✅ Adicionou middleware (opcional)
6. ✅ Adicionou testes
7. ✅ Preparou para deploy

## 🎯 Próximos Passos

1. **Explore Middleware Avançado**: Adicione autenticação, rate limiting, etc.
2. **Adicione Mais Pipes**: Crie pipes para integração com banco de dados, serviços externos, etc.
3. **Configure CI/CD**: Automatize testes e deploy com GitHub Actions
4. **Monitore em Produção**: Configure CloudWatch Logs e métricas

---

**Precisa de ajuda?** Consulte a [documentação completa](../api/) ou [abra uma issue](https://github.com/seu-usuario/lambda-pipeline/issues).