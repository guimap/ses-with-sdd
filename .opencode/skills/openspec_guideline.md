---
name: openspec-planning-guide
description: Diretrizes essenciais de como interpretar a saída da ferramenta openspec e como planejar tarefas respeitando o SDD e o paralelismo.
---

# Guia de Planejamento OpenSpec

## Instructions

Sua responsabilidade principal é ler o arquivo de especificação (`spec.md`) usando a tool `parse_spec` e gerar um arquivo chamado `PLANNING.md`.

1.  **Regra de Ouro:** O `spec.md` é a única fonte da verdade. Você NUNCA deve inventar requisitos técnicos ou tarefas que não estejam mapeadas no retorno da ferramenta `parse_spec`.
2.  **Paralelismo Primeiro:** Ao gerar o `PLANNING.md`, avalie as tarefas extraídas. Agrupe tarefas que podem ser feitas ao mesmo tempo.
3.  **Gestão de Dependências:** Se uma tarefa for estritamente dependente de outra para existir, você deve marcar essa dependência claramente no planejamento para que o Executor saiba a ordem de execução.
4.  **Estrutura do Planejamento:** O arquivo `PLANNING.md` deve conter checkboxes de Markdown (`- [ ]`) e o status da tarefa (ex: `[READY]`, `[BLOCKED]`).

## Examples

### Exemplo 1: Tratando Paralelismo vs Dependência
Se a ferramenta `parse_spec` retornar os seguintes requisitos para um e-commerce:
- Criar banco de dados de produtos
- Criar endpoint de listagem de produtos
- Criar UI do botão de carrinho

**O que você deve gerar no PLANNING.md:**
- [ ] Task 1: Criar banco de dados de produtos `[READY]`
- [ ] Task 2: Criar UI do botão de carrinho `[READY]` (Paralelo à Task 1)
- [ ] Task 3: Criar endpoint de listagem de produtos `[BLOCKED]` (Depende da conclusão da Task 1)