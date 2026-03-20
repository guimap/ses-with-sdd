# Lambda Pipeline - Estrutura Base para AWS Lambda TypeScript

Uma estrutura base para desenvolvimento de AWS Lambda Functions usando TypeScript com padrão pipeline, seguindo princípios de clean architecture e design patterns.

## 🚀 Visão Geral

Esta estrutura fornece uma base sólida para desenvolvimento de lambdas AWS com:

- **Pipeline Pattern**: Execução sequencial de operações (pipes) com tratamento de erros padronizado
- **Type Safety**: TypeScript em tempo de compilação e execução
- **Middleware System**: Interceptores para logging, validação, transformação e mais
- **Multi-Event Support**: Suporte nativo para API Gateway, SQS, S3 e outros eventos AWS
- **Structured Output**: Saída padronizada para diferentes consumidores
- **Test Coverage**: Configuração completa para testes unitários e de integração

## 📦 Instalação

```bash
# Clone o repositório
git clone <repository-url>
cd lambda-pipeline

# Instale as dependências
npm install

# Configure o ambiente de desenvolvimento
cp .env.example .env
```

## 🛠️ Configuração

### Variáveis de Ambiente

```bash
# .env
AWS_REGION=us-east-1
LOG_LEVEL=info
NODE_ENV=development
```

### Scripts Disponíveis

```bash
# Desenvolvimento
npm run dev              # Modo watch com ts-node-dev
npm run build           # Compila TypeScript
npm run lint            # Executa ESLint
npm run format          # Formata código com Prettier

# Testes
npm test                # Executa todos os testes
npm run test:watch      # Modo watch para testes
npm run test:coverage   # Gera relatório de cobertura

# Build e Deploy
npm run package         # Cria pacote para deploy
npm run deploy          # Deploy para AWS (configurar primeiro)
```

## 🎯 Uso Rápido

### 1. Criando um Handler Simples

```typescript
import { createLambdaHandler, Pipeline } from './src';
import { validationPipe, transformationPipe } from './src/pipes';

// Defina sua interface de input/output
interface UserInput {
  name: string;
  email: string;
}

interface UserOutput {
  userId: string;
  name: string;
  email: string;
  createdAt: Date;
}

// Crie seu pipeline
const userPipeline = new Pipeline<UserInput, UserOutput>()
  .addPipe(validationPipe<UserInput>())
  .addPipe(transformationPipe<UserInput, UserOutput>((input) => ({
    userId: crypto.randomUUID(),
    name: input.name,
    email: input.email,
    createdAt: new Date()
  })));

// Crie o handler Lambda
export const handler = createLambdaHandler({
  pipeline: userPipeline,
  eventType: 'api-gateway',
  config: {
    timeout: 30,
    enableLogging: true,
    enableMetrics: true
  }
});
```

### 2. Usando Middleware

```typescript
import { 
  createLambdaHandler, 
  Pipeline,
  loggingMiddleware,
  validationMiddleware 
} from './src';

const pipeline = new Pipeline()
  .use(loggingMiddleware())
  .use(validationMiddleware(schema))
  .addPipe(/* suas pipes */);

export const handler = createLambdaHandler({
  pipeline,
  eventType: 'sqs',
  config: { /* configurações */ }
});
```

### 3. Tratamento de Eventos AWS

```typescript
// API Gateway
export const apiHandler = createLambdaHandler({
  pipeline: apiPipeline,
  eventType: 'api-gateway'
});

// SQS
export const sqsHandler = createLambdaHandler({
  pipeline: sqsPipeline,
  eventType: 'sqs',
  config: { batchSize: 10 }
});

// S3
export const s3Handler = createLambdaHandler({
  pipeline: s3Pipeline,
  eventType: 's3'
});
```

## 🏗️ Arquitetura

### Estrutura de Diretórios

```
src/
├── core/              # Interfaces e tipos base
├── pipeline/          # Implementação do pipeline core
├── middleware/        # Sistema de middleware
├── handlers/          # Factories e handlers Lambda
├── pipes/             # Pipes de exemplo e utilitários
├── utils/             # Utilitários e helpers
└── __tests__/         # Testes unitários
```

### Componentes Principais

1. **Pipeline Core**: Classe principal que orquestra a execução de pipes
2. **IPipe Interface**: Contrato para todas as pipes implementadas
3. **Middleware System**: Interceptores para cross-cutting concerns
4. **LambdaHandlerFactory**: Factory para criação de handlers AWS Lambda
5. **Event Parsers**: Parsers para diferentes tipos de eventos AWS
6. **Output Formatters**: Formatadores de saída padronizados

## 📚 Documentação Detalhada

### [Guia de Instalação](./docs/guides/installation.md)
Passo a passo completo para configurar o ambiente.

### [API Reference](./docs/api/)
Documentação completa de todas as interfaces, classes e métodos.

### [Exemplos Práticos](./docs/examples/)
Exemplos completos para diferentes cenários de uso.

### [Guia de Migração](./docs/guides/migration.md)
Como migrar lambdas existentes para esta estrutura.

## 🧪 Testes

A estrutura inclui configuração completa para testes:

```bash
# Executar testes
npm test

# Com cobertura
npm run test:coverage

# Testes específicos
npm test -- --testPathPattern=validation
```

### Estrutura de Testes

```
src/__tests__/
├── unit/              # Testes unitários
├── integration/       # Testes de integração
└── e2e/              # Testes end-to-end
```

## 🔧 Configuração Avançada

### TypeScript

```json
// tsconfig.json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "commonjs",
    "lib": ["ES2022"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true
  }
}
```

### ESLint & Prettier

Configurações otimizadas para padrão standard.js com TypeScript.

## 🤝 Contribuindo

1. Fork o repositório
2. Crie uma branch (`git checkout -b feature/amazing-feature`)
3. Commit suas mudanças (`git commit -m 'Add amazing feature'`)
4. Push para a branch (`git push origin feature/amazing-feature`)
5. Abra um Pull Request

### Padrões de Código

- Siga o padrão standard.js
- Adicione JSDoc em todos os métodos públicos
- Escreva testes para novas funcionalidades
- Mantenha a cobertura de testes acima de 80%

## 📄 Licença

Este projeto está licenciado sob a licença MIT - veja o arquivo [LICENSE](LICENSE) para detalhes.

## 🆘 Suporte

- [Issues](https://github.com/seu-usuario/lambda-pipeline/issues) - Reporte bugs e solicite features
- [Discussions](https://github.com/seu-usuario/lambda-pipeline/discussions) - Discussões e perguntas
- [Wiki](https://github.com/seu-usuario/lambda-pipeline/wiki) - Documentação adicional

---

**Desenvolvido com ❤️ para a comunidade AWS Lambda + TypeScript**