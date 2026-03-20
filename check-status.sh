#!/bin/bash

echo "🔍 STATUS DA EXECUÇÃO DO PLANEJAMENTO"
echo "======================================"
echo ""

# Executar monitor rápido
.logs/heartbeat_monitor.sh

echo ""
echo "📋 COMANDOS DISPONÍVEIS:"
echo "-----------------------"
echo "1. ./check-status.sh          - Ver este status"
echo "2. .logs/monitor.sh           - Ver logs detalhados"
echo "3. .logs/heartbeat_monitor.sh - Análise completa"
echo "4. tail -f .logs/taskX.runner.log - Seguir log específico"
echo ""
echo "🔄 PARA REINICIAR UMA TASK (se travada):"
echo "---------------------------------------"
echo "1. Verificar PID: cat .logs/taskX.pid"
echo "2. Matar processo: kill -9 \$(cat .logs/taskX.pid)"
echo "3. Atualizar PLANNING.md: [DOING] → [READY]"
echo "4. Executar: ./execute-ready-tasks.sh"
echo ""
echo "📈 VISÃO DAS DEPENDÊNCIAS:"
echo "--------------------------"
grep -E "### [0-9]+\.|\[BLOCKED" PLANNING.md | head -15