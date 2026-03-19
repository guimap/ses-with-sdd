#!/bin/bash

BRANCH_TYPE=$1
TASK_NAME=$2

if [ -z "$BRANCH_TYPE" ] || [ -z "$TASK_NAME" ]; then
  echo "Erro: Forneça o tipo e o nome (ex: feat task-login)."
  exit 1
fi

BRANCH_NAME="$BRANCH_TYPE/$TASK_NAME"
WORKTREE_DIR="./worktree/$TASK_NAME"

echo "=== Verificando ambiente para: $BRANCH_NAME ==="

# 1. Verifica se a pasta física já existe
if [ -d "$WORKTREE_DIR" ]; then
  echo "Aviso: O diretório $WORKTREE_DIR já existe."
  exit 0
fi

mkdir -p ./worktree

# 2. A Mágica: Verifica se a branch já existe no Git (localmente)
if git show-ref --verify --quiet "refs/heads/$BRANCH_NAME"; then
  echo "Branch '$BRANCH_NAME' já existe. Conectando worktree à branch existente..."
  git worktree add "$WORKTREE_DIR" "$BRANCH_NAME"
else
  echo "Branch '$BRANCH_NAME' não encontrada. Criando nova branch..."
  git worktree add "$WORKTREE_DIR" -b "$BRANCH_NAME"
fi

# 3. Validação final
if [ $? -eq 0 ]; then
  echo "✅ Sucesso! Worktree pronta em: $WORKTREE_DIR"
else
  echo "❌ Erro fatal ao gerenciar worktree."
  exit 1
fi