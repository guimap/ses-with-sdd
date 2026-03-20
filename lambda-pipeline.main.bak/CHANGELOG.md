# Changelog

Todas as mudanças notáveis neste projeto serão documentadas neste arquivo.

O formato é baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.0.0/),
e este projeto adere ao [Versionamento Semântico](https://semver.org/lang/pt-BR/).

## [1.0.0] - 2024-01-15

### Adicionado
- Estrutura base do projeto com TypeScript
- Sistema de pipeline core com classe `Pipeline`
- Interface `IPipe` para definição de pipes
- Sistema de middleware com interceptors
- Lambda Handler Factory com suporte a múltiplos eventos AWS
- Pipes built-in para validação, transformação, logging
- Middleware built-in para retry, circuit breaker, validation
- Sistema de output estruturado para API Gateway, SQS, S3
- Documentação completa com exemplos e guias
- Testes unitários com Jest
- Configuração de ESLint, Prettier, TypeScript
- Templates para criação de novas lambdas

### Funcionalidades Principais
- **Pipeline Pattern**: Execução sequencial de operações com tratamento de erro
- **Type Safety**: TypeScript em tempo de compilação e execução
- **Multi-Event Support**: API Gateway, SQS, S3, EventBridge
- **Middleware System**: Cross-cutting concerns separados da lógica de negócio
- **Structured Output**: Respostas padronizadas para diferentes consumidores
- **Observability**: Logging estruturado e métricas integradas
- **Resilience**: Retry automático, circuit breaker, fallback strategies

### Breaking Changes
Esta é a primeira versão estável. Nenhuma breaking change em relação a versões anteriores.

### Deprecated
Nada depreciado nesta versão.

### Removido
Nada removido nesta versão.

### Corrigido
N/A (primeira versão)

### Segurança
- Todas as dependências atualizadas para versões seguras
- Validação de input em todas as pipes de entrada
- Sanitização de dados em pipes de output
- Logging seguro (sem dados sensíveis)

## [0.9.0] - 2023-12-01

### Adicionado
- Versão beta para testes internos
- Implementação inicial do pipeline core
- Primeiros middlewares (logging, validation)
- Handler factory básico
- Exemplos iniciais

### Alterado
- Refatoração da API baseada em feedback
- Melhoria no sistema de tipos
- Otimização de performance

## [0.8.0] - 2023-11-15

### Adicionado
- Prova de conceito inicial
- Implementação básica do pattern pipeline
- Suporte inicial para API Gateway
- Sistema de tipos básico

---

## Guia de Atualização

### Migrando para 1.0.0

Esta é a primeira versão estável. Se você estava usando versões beta (0.x.x), siga estas instruções:

#### 1. Atualize as Dependências

```bash
npm uninstall lambda-pipeline-beta
npm install @seu-usuario/lambda-pipeline
```

#### 2. Atualize os Imports

**Antes:**
```typescript
import { Pipeline } from 'lambda-pipeline-beta'
```

**Depois:**
```typescript
import { Pipeline } from '@seu-usuario/lambda-pipeline'
```

#### 3. Verifique as Mudanças de API

As principais mudanças da beta para 1.0.0:

1. **Middleware API**: Agora usa `.use()` em vez de `.addMiddleware()`
2. **Error Handling**: Novo sistema de error handlers com `.addErrorHandler()`
3. **Type Safety**: Tipos mais rigorosos para inputs/outputs
4. **Configuração**: Nova interface de configuração para `createLambdaHandler`

#### 4. Execute os Testes

```bash
npm test
# Verifique se todos os testes passam
```

#### 5. Teste em Staging

Teste suas lambdas migradas em ambiente de staging antes de produção.

---

## Política de Versionamento

### Versionamento Semântico

Este projeto segue o versionamento semântico no formato `MAJOR.MINOR.PATCH`:

- **MAJOR**: Breaking changes (mudanças incompatíveis)
- **MINOR**: Novas funcionalidades (compatíveis com versões anteriores)
- **PATCH**: Correções de bugs (compatíveis com versões anteriores)

### Ciclo de Lançamento

- **Versões Major**: Aproximadamente a cada 6-12 meses
- **Versões Minor**: Aproximadamente a cada 1-2 meses
- **Versões Patch**: Conforme necessário (geralmente 1-2 por mês)

### Suporte a Versões

| Versão | Status        | Suporte Até     |
|--------|---------------|-----------------|
| 1.x.x  | Ativa         | TBD             |
| 0.9.x  | Manutenção    | 2024-06-30      |
| 0.8.x  | Descontinuada | 2024-03-31      |

### Depreciação

APIs serão depreciadas por pelo menos uma versão major antes de serem removidas:

1. Marcadas com `@deprecated` no JSDoc
2. Documentadas no CHANGELOG
3. Mantidas por pelo menos 6 meses
4. Removidas com migration guide

---

## Registro de Mudanças Detalhado

### [1.0.0] Detalhes Técnicos

#### Core
- **Pipeline Class**: Implementação completa com métodos `addPipe`, `use`, `execute`
- **IPipe Interface**: Contrato para todas as pipes com tipos genéricos
- **PipelineResult**: Tipo padronizado para resultados com metadata
- **PipelineError**: Classe base para erros do pipeline

#### Middleware
- **Middleware System**: Arquitetura baseada em interceptors
- **Built-in Middleware**: 
  - `loggingMiddleware`: Log estruturado
  - `validationMiddleware`: Validação com Zod/Yup
  - `retryMiddleware`: Retry automático
  - `circuitBreakerMiddleware`: Circuit breaker pattern
  - `metricsMiddleware`: Coleta de métricas
  - `timeoutMiddleware`: Controle de timeout

#### Handlers
- **LambdaHandlerFactory**: Factory para criação de handlers AWS
- **Event Parsers**: 
  - API Gateway (REST e HTTP)
  - SQS (com batch processing)
  - S3 (put, delete, copy)
  - EventBridge
- **Output Formatters**: 
  - API Gateway (statusCode, body, headers)
  - SQS (batchItemFailures)
  - S3 (por objeto)

#### Pipes Built-in
- **validationPipe**: Validação de input
- **transformationPipe**: Transformação de dados
- **loggingPipe**: Logging específico
- **errorHandlingPipe**: Tratamento de erro
- **cachingPipe**: Cache de resultados

#### Utilitários
- **Type Helpers**: `createPipe`, `composePipes`, `pipeFromFunction`
- **Error Helpers**: `createError`, `isRetryableError`
- **Validation Helpers**: `validateWithSchema`, `sanitizeInput`
- **Logging Helpers**: `structuredLogger`, `logLevels`

#### Configuração
- **TypeScript**: Configuração otimizada para Node.js 18+
- **ESLint**: Configuração com padrão standard.js
- **Jest**: Configuração para testes TypeScript
- **Prettier**: Formatação consistente
- **Git Hooks**: Husky para qualidade de código

#### Documentação
- **API Reference**: Documentação completa de todas as APIs
- **Examples**: Exemplos práticos para diferentes cenários
- **Guides**: Guias passo a passo
- **Templates**: Templates para criação rápida
- **Migration Guides**: Guias de migração de lambdas existentes

#### Testes
- **Unit Tests**: Testes para todas as unidades
- **Integration Tests**: Testes de integração
- **E2E Tests**: Testes end-to-end
- **Performance Tests**: Testes de performance
- **Coverage**: Cobertura > 80%

#### Performance
- **Benchmarks**: 
  - Pipeline vazio: < 1ms
  - Pipeline com 5 pipes: 5-10ms
  - Parse evento: 1-2ms
- **Memory Usage**: 
  - Base: < 1MB
  - Pipeline médio: 2-3MB
  - Com middleware: +0.5-1MB

#### Segurança
- **Input Validation**: Validação em todas as entradas
- **Output Sanitization**: Sanitização de dados sensíveis
- **Error Handling**: Erros não expõem detalhes internos
- **Dependencies**: Todas as dependências auditadas
- **Code Scanning**: Análise estática de código

---

## Próximas Versões

### Planejado para 1.1.0
- [ ] Suporte para EventBridge Pipes
- [ ] Integração com X-Ray tracing
- [ ] Middleware para rate limiting
- [ ] Suporte para streaming (Kinesis, DynamoDB Streams)
- [ ] Templates para frameworks (Express.js, Fastify)

### Planejado para 1.2.0
- [ ] Plugin system para extensibilidade
- [ ] Suporte para WebSocket API
- [ ] Integração com OpenTelemetry
- [ ] Performance improvements
- [ ] More built-in pipes

### Long Term
- [ ] Suporte para outros clouds (GCP, Azure)
- [ ] Ferramenta CLI para geração de código
- [ ] Dashboard de monitoramento
- [ ] Integração com CDK/Serverless Framework

---

## Contribuindo para o Changelog

Para adicionar uma entrada no changelog:

1. Use o formato correto baseado no tipo de mudança
2. Inclua links para issues/PRs relevantes
3. Documente breaking changes claramente
4. Inclua instruções de migração quando necessário
5. Mantenha a consistência com entradas anteriores

Exemplo:
```markdown
### Adicionado
- Nova funcionalidade X (#123)

### Corrigido
- Bug na validação de input (#124)

### Breaking Changes
- Método `oldMethod` removido, use `newMethod` (#125)
```

---

## Links

- [Documentação Completa](./docs/)
- [API Reference](./docs/api/)
- [Exemplos](./docs/examples/)
- [Issues](https://github.com/seu-usuario/lambda-pipeline/issues)
- [Releases](https://github.com/seu-usuario/lambda-pipeline/releases)