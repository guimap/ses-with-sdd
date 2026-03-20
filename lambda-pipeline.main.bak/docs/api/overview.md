# API Reference - Visão Geral

Esta documentação cobre todas as interfaces, classes e métodos disponíveis no Lambda Pipeline.

## 📚 Índice da API

### Core
- [Interfaces Base](./interfaces.md)
- [Pipeline Class](./pipeline.md)
- [Tipos Utilitários](./types.md)

### Middleware
- [Middleware System](./middleware.md)
- [Middleware Built-in](./middleware-builtin.md)
- [Criando Middleware Customizado](./middleware-custom.md)

### Handlers
- [Lambda Handler Factory](./handlers.md)
- [Event Parsers](./parsers.md)
- [Output Formatters](./formatters.md)

### Pipes
- [Pipes Built-in](./pipes-builtin.md)
- [Criando Pipes Customizadas](./pipes-custom.md)
- [Composição de Pipes](./pipes-composition.md)

### Utilitários
- [Helpers e Utilities](./utils.md)
- [Error Handling](./errors.md)
- [Logging e Metrics](./observability.md)

## 🏗️ Arquitetura da API

### Hierarquia de Componentes

```
Lambda Handler
    ├── Event Parser
    ├── Pipeline
    │   ├── Middleware (pré-processamento)
    │   ├── Pipes (processamento sequencial)
    │   └── Middleware (pós-processamento)
    └── Output Formatter
```

### Fluxo de Execução

```mermaid
graph TD
    A[Evento AWS] --> B[Event Parser]
    B --> C[Pipeline.execute]
    C --> D[Middleware Pré]
    D --> E[Pipe 1]
    E --> F[Pipe 2]
    F --> G[...]
    G --> H[Pipe N]
    H --> I[Middleware Pós]
    I --> J[Output Formatter]
    J --> K[Resposta AWS]
    
    L[Erro] --> M[Error Handler]
    M --> J
```

## 🔧 Instalação e Importação

### Instalação via npm

```bash
npm install @seu-usuario/lambda-pipeline
```

### Importação Completa

```typescript
import {
  // Core
  Pipeline,
  IPipe,
  PipelineResult,
  
  // Middleware
  loggingMiddleware,
  validationMiddleware,
  retryMiddleware,
  
  // Handlers
  createLambdaHandler,
  
  // Utilitários
  createPipe,
  composePipes
} from '@seu-usuario/lambda-pipeline'
```

### Importação por Módulo

```typescript
// Apenas core
import { Pipeline, IPipe } from '@seu-usuario/lambda-pipeline/core'

// Apenas middleware
import { loggingMiddleware } from '@seu-usuario/lambda-pipeline/middleware'

// Apenas handlers
import { createLambdaHandler } from '@seu-usuario/lambda-pipeline/handlers'
```

## 🎯 Exemplo de Uso Completo

```typescript
import {
  Pipeline,
  IPipe,
  createLambdaHandler,
  loggingMiddleware,
  validationMiddleware
} from '@seu-usuario/lambda-pipeline'
import { z } from 'zod'

// Definição de tipos
interface Input { name: string; age: number }
interface Output { id: string; name: string; category: string }

// Schema de validação
const schema = z.object({
  name: z.string().min(2),
  age: z.number().min(0).max(150)
})

// Pipe customizada
const processUser: IPipe<Input, Output> = async (input) => {
  const category = input.age >= 18 ? 'adult' : 'minor'
  return {
    id: `user_${Date.now()}`,
    name: input.name,
    category
  }
}

// Criação do pipeline
const pipeline = new Pipeline<Input, Output>()
  .use(loggingMiddleware())
  .use(validationMiddleware(schema))
  .addPipe(processUser)

// Criação do handler Lambda
export const handler = createLambdaHandler({
  pipeline,
  eventType: 'api-gateway',
  config: {
    timeout: 30,
    enableMetrics: true
  }
})
```

## 📖 Convenções da API

### Nomenclatura

| Prefixo | Uso | Exemplo |
|---------|-----|---------|
| `I` | Interfaces | `IPipe`, `IMiddleware` |
| `T` | Generic Types | `TInput`, `TOutput` |
| `create` | Factory functions | `createLambdaHandler` |
| `Middleware` | Middleware functions | `loggingMiddleware` |
| `Pipe` | Pipe functions | `validationPipe` |

### Tipos Genéricos

A API usa generics extensivamente para type safety:

```typescript
// Pipeline com tipos explícitos
const pipeline = new Pipeline<InputType, OutputType>()

// Pipe com tipos explícitos
const pipe: IPipe<InputType, OutputType> = async (input) => {
  // input é do tipo InputType
  // retorno deve ser OutputType
}

// Middleware com tipos
const middleware = loggingMiddleware<InputType, OutputType>()
```

### Tratamento de Erros

Todos os métodos seguem o padrão:

```typescript
try {
  const result = await pipeline.execute(input)
  // Sucesso
} catch (error) {
  // Erro - sempre instância de Error
  if (error instanceof ValidationError) {
    // Erro de validação
  } else if (error instanceof PipelineError) {
    // Erro do pipeline
  } else {
    // Erro genérico
  }
}
```

## 🔍 Type Safety

### Inferência de Tipos

A API fornece inferência completa de tipos:

```typescript
const pipeline = new Pipeline<string, number>()
  .addPipe(async (input: string) => {
    // TypeScript sabe que input é string
    return parseInt(input) // Retorno deve ser number
  })

const result = await pipeline.execute("123")
// result é PipelineResult<number>
```

### Validação em Tempo de Compilação

```typescript
// ERRO: Type 'string' is not assignable to type 'number'
const pipeline = new Pipeline<string, number>()
  .addPipe(async (input: string) => {
    return input // ❌ string não é number
  })

// CORRETO
const pipeline = new Pipeline<string, number>()
  .addPipe(async (input: string) => {
    return parseInt(input) // ✅ string -> number
  })
```

## 🧪 Testabilidade

### Testando Pipes Individualmente

```typescript
import { myPipe } from './pipes'

test('myPipe processa input corretamente', async () => {
  const input = { /* dados de teste */ }
  const result = await myPipe(input)
  
  expect(result).toEqual(/* resultado esperado */)
})
```

### Testando Pipeline Completo

```typescript
import { pipeline } from './my-pipeline'

test('pipeline executa todas as pipes', async () => {
  const input = { /* dados de teste */ }
  const result = await pipeline.execute(input)
  
  expect(result.success).toBe(true)
  expect(result.data).toEqual(/* resultado esperado */)
})
```

### Mocking Middleware

```typescript
// Mock de middleware
const mockMiddleware = {
  process: jest.fn(async (input, next) => {
    return next(input)
  })
}

test('middleware é chamado', async () => {
  await pipeline.execute(input)
  expect(mockMiddleware.process).toHaveBeenCalled()
})
```

## 📈 Performance

### Benchmarks

| Operação | Tempo Médio | Uso de Memória |
|----------|-------------|----------------|
| Pipeline vazio | < 1ms | < 1MB |
| Pipeline com 5 pipes | 5-10ms | 2-3MB |
| Pipeline com middleware | +2-5ms | +0.5-1MB |
| Parse evento API Gateway | 1-2ms | < 0.5MB |

### Otimizações

1. **Reuso de Instâncias**: Crie pipelines uma vez, reutilize
2. **Lazy Loading**: Middleware carregado sob demanda
3. **Connection Pooling**: Reuso de conexões em pipes de banco
4. **Caching**: Cache de resultados de pipes idempotentes

## 🔄 Versionamento

### SemVer

A API segue [Semantic Versioning](https://semver.org/):

- **MAJOR**: Breaking changes
- **MINOR**: Novas funcionalidades (backward compatible)
- **PATCH**: Bug fixes

### Breaking Changes

Breaking changes são documentadas em:
- [CHANGELOG.md](../../CHANGELOG.md)
- Migration guides
- Release notes

### Depreciação

APIs depreciadas:
1. Marcadas com `@deprecated` no JSDoc
2. Mantidas por pelo menos 1 versão major
3. Removidas com migration guide

## 🤝 Contribuindo para a API

### Guidelines

1. **Type Safety**: Todos os novos métodos devem ter tipos
2. **Documentação**: JSDoc completo em inglês
3. **Testes**: Coverage > 90% para novos métodos
4. **Backward Compatibility**: Evitar breaking changes
5. **Performance**: Benchmarks para métodos críticos

### Processo

1. Fork repositório
2. Crie branch feature
3. Implemente com testes
4. Documente no JSDoc
5. Atualize esta documentação
6. Abra Pull Request

---

**Próximo**: [Interfaces Base](./interfaces.md) - Todas as interfaces core do sistema