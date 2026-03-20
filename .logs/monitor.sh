#!/bin/bash

echo "=== MONITOR DE EXECUÇÃO DE TASKS ==="
echo "Data: $(date)"
echo ""

echo "📊 STATUS DOS PROCESSOS:"
echo "-----------------------"

for pid_file in .logs/task*.pid; do
    if [ -f "$pid_file" ]; then
        task_id=$(basename "$pid_file" .pid | sed 's/task//')
        pid=$(cat "$pid_file")
        
        if ps -p "$pid" > /dev/null 2>&1; then
            status="✅ RODANDO (PID: $pid)"
        else
            status="❌ PARADO"
        fi
        
        echo "Task $task_id: $status"
    fi
done

echo ""
echo "📈 LOGS RECENTES:"
echo "----------------"

for log_file in .logs/task*.runner.log; do
    if [ -f "$log_file" ]; then
        task_id=$(basename "$log_file" .runner.log | sed 's/task//')
        echo ""
        echo "--- Task $task_id (últimas 5 linhas) ---"
        tail -5 "$log_file" 2>/dev/null || echo "(log vazio ou não acessível)"
    fi
done

echo ""
echo "🔄 ESTADO ATUAL DO PLANEJAMENTO:"
echo "--------------------------------"
grep -E "### [0-9]+\." PLANNING.md | head -5