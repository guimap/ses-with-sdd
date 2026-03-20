# Structured Output

## Purpose

Estrutura de saída padronizada para resultados de pipeline.

## Requirements

### Requirement: Estrutura de saída padronizada

Todo pipeline DEVE retornar resultado em estrutura padronizada `PipelineResult<T>`.

#### Scenario: Resultado de sucesso

- **WHEN** pipeline executa com sucesso
- **THEN** o resultado DEVE ter:
  - `success: true`
  - `data` contendo output da última pipe
  - `metadata` com informações de execução
  - `error` undefined

#### Scenario: Resultado de erro

- **WHEN** pipeline falha durante execução
- **THEN** o resultado DEVE ter:
  - `success: false`
  - `data` undefined
  - `error` contendo detalhes do erro
  - `metadata` com informações de execução até o ponto de falha

#### Scenario: Metadata de execução

- **WHEN** pipeline completa execução (sucesso ou erro)
- **THEN** `metadata` DEVE incluir:
  - `executionTime`: tempo total em milissegundos
  - `pipeCount`: número de pipes executadas
  - `timestamp`: ISO string do momento de conclusão
  - `pipelineId`: identificador único do pipeline (opcional)

### Requirement: Formatação para diferentes consumidores

O sistema DEVE formatar saída de acordo com o consumidor (API Gateway, SQS, etc.).

#### Scenario: Formatação para API Gateway

- **WHEN** pipeline é executado por handler de API Gateway
- **THEN** o resultado DEVE ser formatado como:
  - `statusCode`: 200 para sucesso, 4xx/5xx para erro
  - `body`: JSON stringificado do `PipelineResult`
  - `headers`: headers CORS e content-type apropriados

#### Scenario: Formatação para SQS

- **WHEN** pipeline é executado por handler de SQS
- **THEN** o resultado DEVE ser formatado como:
  - Array de resultados por mensagem processada
  - Cada resultado com `messageId` e `PipelineResult`
  - Batch item failures para mensagens com erro

#### Scenario: Formatação para S3

- **WHEN** pipeline é executado por handler de S3
- **THEN** o resultado DEVE ser formatado como:
  - Resultado por objeto processado
  - Metadata incluindo bucket e key do objeto
  - Status de processamento para auditoria

### Requirement: Serialização e desserialização

O sistema DEVE fornecer utilitários para serialização/desserialização do resultado.

#### Scenario: Serialização para storage

- **WHEN** resultado precisa ser armazenado
- **THEN** utilitário DEVE serializar `PipelineResult` para JSON
- **AND** DEVE preservar tipos TypeScript através de metadata
- **AND** DEVE incluir versionamento do schema

#### Scenario: Desserialização de storage

- **WHEN** resultado serializado é recuperado
- **THEN** utilitário DEVE desserializar JSON para `PipelineResult`
- **AND** DEVE validar schema version
- **AND** DEVE restaurar tipos TypeScript quando possível

#### Scenario: Transformação para diferentes formatos

- **WHEN** resultado precisa ser convertido para outro formato
- **THEN** utilitário DEVE poder converter para:
  - CSV para exportação de dados
  - XML para integrações legadas
  - Protocol buffers para alta performance
  - Texto simples para logging
