#!/bin/bash

# BALANCEADOR DE CARGA PARA TASKS PARALELAS
# Limita o número máximo de tasks executando simultaneamente

MAX_PARALLEL_TASKS=3  # Máximo de tasks em paralelo
CHECK_INTERVAL=10     # Segundos entre verificações

echo "⚖️  BALANCEADOR DE CARGA INICIADO"
echo "================================="
echo "Máximo de tasks paralelas: $MAX_PARALLEL_TASKS"
echo "Intervalo de verificação: ${CHECK_INTERVAL}s"
echo ""

while true; do
    echo "[$(date '+%H:%M:%S')] Verificando carga..."
    
    # Contar tasks ativas
    ACTIVE_TASKS=0
    for pid_file in .logs/task*.pid; do
        if [ -f "$pid_file" ]; then
            pid=$(cat "$pid_file" 2>/dev/null)
            if [ -n "$pid" ] && [ "$pid" -gt 0 ] && ps -p "$pid" > /dev/null 2>&1; then
                ACTIVE_TASKS=$((ACTIVE_TASKS + 1))
            fi
        fi
    done
    
    echo "  Tasks ativas: $ACTIVE_TASKS/$MAX_PARALLEL_TASKS"
    
    # Verificar se podemos iniciar mais tasks
    if [ "$ACTIVE_TASKS" -lt "$MAX_PARALLEL_TASKS" ]; then
        SLOTS_AVAILABLE=$((MAX_PARALLEL_TASKS - ACTIVE_TASKS))
        echo "  ✅ Slots disponíveis: $SLOTS_AVAILABLE"
        
        # Verificar tasks READY para executar
        READY_TASKS=$(grep -n "\[READY\]" PLANNING.md | head -$SLOTS_AVAILABLE)
        
        if [ -n "$READY_TASKS" ]; then
            echo "  🎯 Tasks READY encontradas:"
            echo "$READY_TASKS" | while read line; do
                task_num=$(echo "$line" | grep -o "### [0-9]\+" | grep -o "[0-9]\+")
                if [ -n "$task_num" ]; then
                    echo "    • Task $task_num: Pronta para execução"
                    # Aqui poderia disparar a execução automática
                fi
            done
        fi
    else
        echo "  ⚠️  Capacidade máxima atingida ($MAX_PARALLEL_TASKS tasks)"
    fi
    
    # Verificar tasks travadas
    echo ""
    echo "  🔍 Verificando tasks travadas..."
    for pid_file in .logs/task*.pid; do
        if [ -f "$pid_file" ]; then
            task_id=$(basename "$pid_file" .pid | sed 's/task//')
            pid=$(cat "$pid_file" 2>/dev/null)
            
            if [ -n "$pid" ] && [ "$pid" -gt 0 ]; then
                if ! ps -p "$pid" > /dev/null 2>&1; then
                    echo "    ⚠️  Task $task_id: Processo $pid não encontrado (possível travamento)"
                    
                    # Verificar se está marcada como DOING
                    if grep -q "### $task_id\." PLANNING.md | grep -q "\[DOING\]"; then
                        echo "    🔄 Task $task_id marcada como DOING mas processo morreu"
                        echo "    💡 Sugestão: Atualizar para READY e reiniciar"
                    fi
                fi
            fi
        fi
    done
    
    echo ""
    echo "  📊 RESUMO:"
    echo "    • Tasks ativas: $ACTIVE_TASKS"
    echo "    • Slots livres: $((MAX_PARALLEL_TASKS - ACTIVE_TASKS))"
    echo "    • Próxima verificação em ${CHECK_INTERVAL}s"
    echo "    -----------------------------------------"
    
    sleep $CHECK_INTERVAL
done