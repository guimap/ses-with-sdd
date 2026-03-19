#!/bin/bash
SPEC_FILE=${1:-"spec.md"}

if [ ! -f "$SPEC_FILE" ]; then
  echo "Erro: O arquivo '$SPEC_FILE' não foi encontrado."
  exit 1
fi

echo "Lendo especificação via openspec..."
npx -y openspec parse "$SPEC_FILE"
