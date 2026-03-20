# Guia de Migração - Lambdas Existentes para Pipeline

Este guia ajuda você a migrar lambdas AWS existentes para a estrutura de pipeline, mantendo compatibilidade e melhorando a manutenibilidade.

## 📋 Por que Migrar?

### Benefícios da Estrutura Pipeline

| Aspecto | Lambda Tradicional | Lambda com Pipeline |
|---------|-------------------|---------------------|
| **Código** | Monolítico, acoplado | Modular, desacoplado |
| **Testes** | Difíceis de isolar | Fácil de testar unitariamente |
| **Reuso** | Código duplicado | Pipes reutilizáveis |
| **Manutenção** | Complexa | Simples, localizada |
| **Observabilidade** | Limitada | Rica, com metadata |
| **Evolução** | Breaking changes | Evolução gradual |

### Casos de Uso Ideais para Migração

1. **Lambdas com > 100 linhas de código**
2. **Múltiplas responsabilidades no mesmo handler**
3. **Código difícil de testar**
4. **Necessidade de reuso entre lambdas**
5. **Falta de padronização no tratamento de erros**
6. **Dificuldade em adicionar logging/monitoramento**

## 🗺️ Roteiro de Migração

### Fase 1: Análise e Planejamento (1-2 dias)
1. Inventário de lambdas existentes
2. Identificação de padrões comuns
3. Definição de ordem de migração
4. Criação de pipes base

### Fase 2: Migração Piloto (2-3 dias)
1. Migrar 1-2 lambdas simples
2. Validar abordagem
3. Ajustar processos
4. Criar templates

### Fase 3: Migração em Lote (1-2 semanas)
1. Migrar lambdas por domínio
2. Implementar CI/CD
3. Monitorar métricas
4. Otimizar performance

### Fase 4: Consolidação (1 semana)
1. Refatorar pipes comuns
2. Documentar padrões
3. Treinar equipe
4. Estabelecer governance

## 🚀 Migração Passo a Passo

### Exemplo: Lambda Tradicional de Usuário

**Antes - Lambda Tradicional:**

```typescript
// lambda-traditional.ts
export const handler = async (event: any) => {
  try {
    // 1. Parse do evento
    const body = JSON.parse(event.body)
    
    // 2. Validação
    if (!body.name || body.name.length < 2) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: 'Nome inválido' })
      }
    }
    
    if (!body.email || !body.email.includes('@')) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: 'Email inválido' })
      }
    }
    
    // 3. Processamento de negócio
    const userId = generateUserId()
    const user = {
      id: userId,
      name: body.name,
      email: body.email,
      createdAt: new Date().toISOString()
    }
    
    // 4. Persistência
    await dynamodb.put({
      TableName: 'Users',
      Item: user
    }).promise()
    
    // 5. Resposta
    return {
      statusCode: 201,
      body: JSON.stringify(user)
    }
    
  } catch (error) {
    console.error('Erro:', error)
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Erro interno' })
    }
  }
}

function generateUserId(): string {
  return `user_${Date.now()}`
}
```

**Depois - Lambda com Pipeline:**

#### Passo 1: Extrair Pipes

```typescript
// src/pipes/user-pipes.ts
import { IPipe } from '@seu-usuario/lambda-pipeline'

// Pipe 1: Parse e validação
export const parseAndValidate: IPipe<any, CreateUserInput> = async (event) => {
  const body = JSON.parse(event.body)
  
  if (!body.name || body.name.length < 2) {
    throw new Error('Nome inválido')
  }
  
  if (!body.email || !body.email.includes('@')) {
    throw new Error('Email inválido')
  }
  
  return {
    name: body.name.trim(),
    email: body.email.toLowerCase().trim()
  }
}

// Pipe 2: Processamento
export const processUser: IPipe<CreateUserInput, User> = async (input) => {
  return {
    id: `user_${Date.now()}`,
    name: input.name,
    email: input.email,
    createdAt: new Date().toISOString()
  }
}

// Pipe 3: Persistência
export const persistUser: IPipe<User, User> = async (user) => {
  await dynamodb.put({
    TableName: 'Users',
    Item: user
  }).promise()
  
  return user
}

// Pipe 4: Formatação de resposta
export const formatResponse: IPipe<User, ApiResponse> = async (user) => {
  return {
    statusCode: 201,
    body: JSON.stringify(user)
  }
}

// Pipe 5: Tratamento de erro
export const handleError: IPipe<Error, ApiResponse> = async (error) => {
  console.error('Erro:', error)
  
  const statusCode = error.message.includes('inválido') ? 400 : 500
  
  return {
    statusCode,
    body: JSON.stringify({ error: error.message })
  }
}
```

#### Passo 2: Criar Handler com Pipeline

```typescript
// src/handlers/create-user.ts
import { createLambdaHandler, Pipeline } from '@seu-usuario/lambda-pipeline'
import {
  parseAndValidate,
  processUser,
  persistUser,
  formatResponse,
  handleError
} from '../pipes/user-pipes'

const createUserPipeline = new Pipeline<any, ApiResponse>()
  .addPipe(parseAndValidate)
  .addPipe(processUser)
  .addPipe(persistUser)
  .addPipe(formatResponse)
  .addErrorHandler(handleError)

export const handler = createLambdaHandler({
  pipeline: createUserPipeline,
  eventType: 'api-gateway'
})
```

## 🔄 Estratégias de Migração

### 1. Migração "Strangler Fig" (Recomendada)

**Passos:**
1. Criar nova lambda com pipeline
2. Configurar API Gateway para rotear tráfego gradualmente
3. Monitorar métricas da nova lambda
4. Migrar 100% do tráfego
5. Descomissionar lambda antiga

```typescript
// Durante transição - lambda híbrida
export const handler = async (event: any) => {
  // Roteamento baseado em header ou query param
  if (event.headers['x-use-pipeline'] === 'true') {
    return newPipelineHandler(event)
  } else {
    return legacyHandler(event)
  }
}
```

### 2. Migração "Big Bang"

**Quando usar:**
- Lambdas pequenas (< 50 linhas)
- Baixo tráfego
- Janela de manutenção disponível

```bash
# 1. Deploy nova versão
aws lambda update-function-code \
  --function-name minha-lambda \
  --zip-file fileb://nova-versao.zip

# 2. Rollback rápido se necessário
aws lambda update-function-code \
  --function-name minha-lambda \
  --zip-file fileb://versao-antiga.zip
```

### 3. Migração "Canary"

**Passos:**
1. Deploy nova versão como alias
2. Rotear % do tráfego
3. Monitorar erros e latência
4. Aumentar gradualmente
5. Promover para default

```bash
# Criar alias para nova versão
aws lambda create-alias \
  --function-name minha-lambda \
  --name pipeline-version \
  --function-version $NEW_VERSION

# Configurar canary no API Gateway
# 10% do tráfego para nova versão
```

## 🧩 Padrões Comuns de Migração

### Padrão 1: Validação

**Antes:**
```typescript
if (!input.field) {
  return { statusCode: 400, body: 'Campo obrigatório' }
}
```

**Depois:**
```typescript
export const validationPipe: IPipe<any, any> = async (input) => {
  if (!input.field) {
    throw new ValidationError('Campo obrigatório')
  }
  return input
}

// Com middleware
.use(validationMiddleware(schema))
```

### Padrão 2: Logging

**Antes:**
```typescript
console.log('Processando:', input)
// ... código ...
console.log('Resultado:', result)
```

**Deposto:**
```typescript
.use(loggingMiddleware({
  logInput: true,
  logOutput: true,
  logLevel: 'info'
}))
```

### Padrão 3: Tratamento de Erro

**Antes:**
```typescript
try {
  // código
} catch (error) {
  console.error(error)
  return { statusCode: 500, body: 'Erro interno' }
}
```

**Depois:**
```typescript
.addErrorHandler(async (error) => {
  console.error('Erro no pipeline:', error)
  return {
    statusCode: error instanceof ValidationError ? 400 : 500,
    body: JSON.stringify({ error: error.message })
  }
})
```

### Padrão 4: Chamadas Externas

**Antes:**
```typescript
const response = await fetch(url)
const data = await response.json()
```

**Depois:**
```typescript
export const fetchDataPipe: IPipe<Input, Output> = async (input) => {
  const response = await fetch(input.url)
  if (!response.ok) {
    throw new ExternalServiceError('Falha na chamada externa')
  }
  return await response.json()
}

// Com retry
.use(retryMiddleware({
  maxAttempts: 3,
  delayMs: 1000
}))
```

## 🧪 Testes de Migração

### 1. Testes de Compatibilidade

```typescript
// migration-test.ts
import { legacyHandler } from './legacy'
import { newHandler } from './new'

test('nova lambda produz mesma saída que legado', async () => {
  const event = { /* evento de teste */ }
  
  const legacyResult = await legacyHandler(event)
  const newResult = await newHandler(event)
  
  // Compara resultados
  expect(newResult.statusCode).toBe(legacyResult.statusCode)
  expect(JSON.parse(newResult.body)).toEqual(JSON.parse(legacyResult.body))
})
```

### 2. Testes de Performance

```typescript
// performance-test.ts
test('nova lambda não degrada performance', async () => {
  const iterations = 100
  const event = { /* evento */ }
  
  // Mede legado
  const legacyStart = Date.now()
  for (let i = 0; i < iterations; i++) {
    await legacyHandler(event)
  }
  const legacyTime = Date.now() - legacyStart
  
  // Mede nova
  const newStart = Date.now()
  for (let i = 0; i < iterations; i++) {
    await newHandler(event)
  }
  const newTime = Date.now() - newStart
  
  // Nova não deve ser > 20% mais lenta
  expect(newTime).toBeLessThan(legacyTime * 1.2)
})
```

## 📊 Métricas de Sucesso da Migração

### Métricas Técnicas
- **Redução em linhas de código**: 20-40%
- **Aumento em cobertura de testes**: +30%
- **Redução em tempo de build**: 15-25%
- **Melhoria em tempo de deploy**: 20-30%

### Métricas de Negócio
- **Redução em incidentes**: 40-60%
- **Melhoria em tempo de resolução**: 50-70%
- **Aumento em velocidade de feature delivery**: 30-50%
- **Redução em custo de manutenção**: 25-40%

## 🔍 Solução de Problemas Comuns

### Problema: Pipeline muito lento
**Solução**: 
- Use `Promise.all` para pipes independentes
- Implemente caching em pipes custosas
- Ajuste memory-size da Lambda

### Problema: Erros não estão sendo tratados
**Solução**:
- Adicione `.addErrorHandler()` no final do pipeline
- Use `errorMiddleware` para tratamento global
- Configure dead letter queues para SQS/SNS

### Problema: Dificuldade em debugar
**Solução**:
- Use `loggingMiddleware` com `logInput: true, logOutput: true`
- Implemente `debugMiddleware` para desenvolvimento
- Use X-Ray tracing

### Problema: Compatibilidade com código legado
**Solução**:
- Crie adapters para interfaces legadas
- Use migração gradual (strangler fig)
- Mantenha ambas versões durante transição

## 🎯 Checklist de Migração

### Pré-Migração
- [ ] Inventário completo de lambdas
- [ ] Análise de dependências
- [ ] Definição de ordem de prioridade
- [ ] Criação de ambiente de teste
- [ ] Backup de código e configurações

### Durante Migração
- [ ] Criação de pipes base
- [ ] Migração de uma lambda piloto
- [ ] Validação de testes
- [ ] Monitoramento de métricas
- [ ] Documentação do processo

### Pós-Migração
- [ ] Validação em produção
- [ ] Treinamento da equipe
- [ ] Atualização de documentação
- [ ] Análise de resultados
- [ ] Planejamento de próximos passos

## 📞 Suporte à Migração

### Recursos Disponíveis
1. **Template de Migração**: `templates/migration-template.ts`
2. **Scripts de Automação**: `scripts/migrate-lambda.js`
3. **Exemplos Completos**: `docs/examples/migration/`
4. **Ferramentas de Validação**: `tools/validate-migration.ts`

### Canal de Suporte
- **Issues**: Reporte problemas específicos
- **Discussions**: Tire dúvidas sobre migração
- **Wiki**: Documentação adicional
- **Office Hours**: Sessões de suporte ao vivo

---

**Pronto para começar?** Use nosso [template de migração](../templates/migration-template.ts) para acelerar o processo!