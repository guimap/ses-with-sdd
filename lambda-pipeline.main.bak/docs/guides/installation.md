# Guia de Instalação

Este guia fornece instruções passo a passo para configurar o Lambda Pipeline em seu projeto.

## 📋 Pré-requisitos

- Node.js 18.x ou superior
- npm 9.x ou superior
- TypeScript 5.x
- Conta AWS (para deploy)

## 🚀 Instalação Rápida

### 1. Inicialize um Novo Projeto

```bash
# Crie um novo diretório para seu projeto
mkdir meu-projeto-lambda
cd meu-projeto-lambda

# Inicialize o projeto npm
npm init -y

# Instale o Lambda Pipeline
npm install @seu-usuario/lambda-pipeline
```

### 2. Configure o TypeScript

```bash
# Instale TypeScript e tipos
npm install -D typescript @types/node

# Crie tsconfig.json
npx tsc --init --target ES2022 --module commonjs --strict --esModuleInterop --skipLibCheck --forceConsistentCasingInFileNames
```

### 3. Configure o Ambiente de Desenvolvimento

```bash
# Instale dependências de desenvolvimento
npm install -D ts-node-dev eslint prettier jest @types/jest ts-jest

# Configure ESLint
npx eslint --init
# Selecione: "To check syntax, find problems, and enforce code style"
# Selecione: "CommonJS"
# Selecione: "TypeScript"
# Selecione: "Browser"
# Selecione: "Use a popular style guide"
# Selecione: "Standard"
# Formato: JSON
```

### 4. Configure os Scripts npm

Adicione ao seu `package.json`:

```json
{
  "scripts": {
    "dev": "ts-node-dev --respawn --transpile-only src/index.ts",
    "build": "tsc",
    "lint": "eslint src --ext .ts",
    "format": "prettier --write src/**/*.ts",
    "test": "jest",
    "test:watch": "jest --watch",
    "test:coverage": "jest --coverage",
    "package": "npm run build && zip -r dist/lambda.zip dist/",
    "deploy": "aws lambda update-function-code --function-name minha-funcao --zip-file fileb://dist/lambda.zip"
  }
}
```

## 🔧 Configuração Detalhada

### Configuração do TypeScript

Crie/edite `tsconfig.json`:

```json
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
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true,
    "removeComments": false,
    "noEmitOnError": true,
    "allowSyntheticDefaultImports": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist", "**/*.test.ts"]
}
```

### Configuração do ESLint

Crie `.eslintrc.js`:

```javascript
module.exports = {
  extends: ['standard', 'plugin:@typescript-eslint/recommended'],
  parser: '@typescript-eslint/parser',
  plugins: ['@typescript-eslint'],
  root: true,
  env: {
    node: true,
    jest: true
  },
  rules: {
    '@typescript-eslint/interface-name-prefix': 'off',
    '@typescript-eslint/explicit-function-return-type': 'off',
    '@typescript-eslint/explicit-module-boundary-types': 'off',
    '@typescript-eslint/no-explicit-any': 'off'
  }
}
```

### Configuração do Jest

Crie `jest.config.js`:

```javascript
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/src'],
  testMatch: ['**/__tests__/**/*.ts', '**/?(*.)+(spec|test).ts'],
  transform: {
    '^.+\\.ts$': 'ts-jest'
  },
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/**/*.d.ts',
    '!src/**/__tests__/**',
    '!src/**/*.test.ts'
  ],
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'lcov', 'html']
}
```

### Configuração do Prettier

Crie `.prettierrc`:

```json
{
  "semi": false,
  "singleQuote": true,
  "trailingComma": "none",
  "printWidth": 100,
  "tabWidth": 2
}
```

## 🌐 Configuração AWS

### 1. Configure as Credenciais AWS

```bash
# Instale AWS CLI se necessário
# https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html

# Configure suas credenciais
aws configure
# AWS Access Key ID: [sua-access-key]
# AWS Secret Access Key: [sua-secret-key]
# Default region name: us-east-1
# Default output format: json
```

### 2. Crie um Arquivo .env

```bash
# .env
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your-access-key
AWS_SECRET_ACCESS_KEY=your-secret-key
LOG_LEVEL=info
NODE_ENV=development
```

### 3. Configure Variáveis de Ambiente no Lambda

```bash
# Ao criar/deployar sua função Lambda
aws lambda create-function \
  --function-name minha-funcao \
  --runtime nodejs18.x \
  --handler dist/handler.handler \
  --role arn:aws:iam::123456789012:role/lambda-role \
  --environment Variables="{LOG_LEVEL=info,NODE_ENV=production}" \
  --timeout 30 \
  --memory-size 512
```

## 🧪 Verificação da Instalação

### 1. Crie um Arquivo de Teste

```typescript
// src/test-installation.ts
import { Pipeline } from '@seu-usuario/lambda-pipeline'

const pipeline = new Pipeline<string, string>()
  .addPipe(async (input) => {
    console.log('Pipe executada:', input)
    return input.toUpperCase()
  })

async function test() {
  const result = await pipeline.execute('hello world')
  console.log('Resultado:', result)
}

test().catch(console.error)
```

### 2. Execute o Teste

```bash
npm run dev
# Deve mostrar: "Pipe executada: hello world"
# Deve mostrar: "Resultado: HELLO WORLD"
```

### 3. Execute os Testes

```bash
npm test
# Todos os testes devem passar
```

## 🔍 Solução de Problemas

### Problema: Erro de Tipo TypeScript
**Solução**: Verifique se todas as dependências estão instaladas corretamente:
```bash
npm install --save-dev @types/node @types/aws-lambda
```

### Problema: ESLint não reconhece TypeScript
**Solução**: Certifique-se de ter instalado:
```bash
npm install --save-dev @typescript-eslint/parser @typescript-eslint/eslint-plugin
```

### Problema: Jest não executa testes TypeScript
**Solução**: Verifique a configuração do Jest:
```bash
npm install --save-dev ts-jest @types/jest
```

### Problema: Erro ao importar módulos
**Solução**: Configure `esModuleInterop` no tsconfig.json:
```json
{
  "compilerOptions": {
    "esModuleInterop": true
  }
}
```

## 📦 Estrutura do Projeto Recomendada

```
meu-projeto-lambda/
├── src/
│   ├── handlers/          # Handlers Lambda
│   ├── pipes/             # Pipes personalizadas
│   ├── middleware/        # Middleware customizado
│   ├── utils/             # Utilitários
│   ├── types/             # Tipos TypeScript
│   └── index.ts           # Ponto de entrada
├── tests/
│   ├── unit/              # Testes unitários
│   ├── integration/       # Testes de integração
│   └── e2e/               # Testes end-to-end
├── docs/                  # Documentação
├── scripts/               # Scripts de deploy/build
└── package.json
```

## 🎉 Próximos Passos

1. **Explore os Exemplos**: Veja `docs/examples/` para exemplos práticos
2. **Leia a API Reference**: Consulte `docs/api/` para documentação completa
3. **Crie seu Primeiro Handler**: Siga o [Guia de Início Rápido](../examples/quick-start.md)
4. **Configure CI/CD**: Veja `.github/workflows/` para exemplos de GitHub Actions

---

**Pronto para começar?** [Crie seu primeiro handler →](../examples/quick-start.md)