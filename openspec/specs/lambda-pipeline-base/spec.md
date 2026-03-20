# Lambda Pipeline Base

## Purpose

Template base para desenvolvimento de lambdas AWS em TypeScript seguindo o padrão pipeline.

## Requirements

### Requirement: Estrutura base para lambda TypeScript

A estrutura base DEVE fornecer um template completo para desenvolvimento de lambdas AWS em TypeScript seguindo o padrão pipeline.

#### Scenario: Criação de nova lambda

- **WHEN** desenvolvedor inicia uma nova lambda usando a estrutura base
- **THEN** a lambda DEVE ter a seguinte estrutura de diretórios:
  - `src/pipes/` para implementações de pipes
  - `src/handlers/` para handlers de lambda
  - `src/factories/` para factories de criação
  - `src/interfaces/` para interfaces TypeScript
  - `src/models/` para modelos de dados
  - `src/utils/` para utilitários
  - `src/index.ts` como ponto de entrada

#### Scenario: Configuração de desenvolvimento

- **WHEN** desenvolvedor instala as dependências
- **THEN** o projeto DEVE incluir:
  - ESLint com configuração standard.js
  - Prettier para formatação
  - Jest para testes
  - ts-node-dev para desenvolvimento
  - AWS SDK v3
  - Scripts npm para build, test e deploy

#### Scenario: Build e deploy

- **WHEN** desenvolvedor executa o comando de build
- **THEN** o código TypeScript DEVE ser compilado para JavaScript
- **AND** os arquivos DEVERÃO ser gerados no diretório `dist/`
- **AND** o package.json DEVE incluir scripts para deploy na AWS

### Requirement: Pipeline como padrão arquitetural

A estrutura DEVE implementar o padrão pipeline onde cada etapa de processamento é uma pipe independente.

#### Scenario: Composição de pipeline

- **WHEN** desenvolvedor cria um pipeline
- **THEN** cada pipe DEVE receber o output da pipe anterior como input
- **AND** o pipeline DEVE executar pipes em sequência
- **AND** o pipeline DEVE parar a execução se qualquer pipe falhar

#### Scenario: Pipeline vazio

- **WHEN** pipeline é criado sem pipes
- **THEN** o pipeline DEVE retornar resultado vazio com sucesso
- **AND** o metadata DEVE indicar que zero pipes foram executadas

#### Scenario: Pipeline com erro

- **WHEN** uma pipe lança exceção durante execução
- **THEN** o pipeline DEVE parar a execução
- **AND** o resultado DEVE indicar falha com erro detalhado
- **AND** pipes subsequentes NÃO DEVEM ser executadas

### Requirement: Suporte a diferentes tipos de eventos AWS

A estrutura DEVE suportar os tipos mais comuns de eventos AWS Lambda.

#### Scenario: Evento API Gateway

- **WHEN** lambda recebe evento do API Gateway
- **THEN** a estrutura DEVE parsear automaticamente o corpo da requisição
- **AND** DEVE extrair headers, query parameters e path parameters
- **AND** DEVE formatar resposta no padrão esperado pelo API Gateway

#### Scenario: Evento SQS

- **WHEN** lambda recebe evento do SQS
- **THEN** a estrutura DEVE processar cada mensagem individualmente
- **AND** DEVE fornecer utilitários para delete de mensagens após processamento bem-sucedido

#### Scenario: Evento S3

- **WHEN** lambda recebe evento do S3
- **THEN** a estrutura DEVE extrair informações do bucket e objeto
- **AND** DEVE fornecer cliente S3 configurado para operações no objeto
