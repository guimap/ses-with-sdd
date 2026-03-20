#!/bin/bash

echo "🫀 HEARTBEAT DO GERENTE DE ESCALONAMENTO"
echo "========================================"
echo "Timestamp: $(date '+%Y-%m-%d %H:%M:%S')"
echo ""

# Verificar processos
running_tasks=0
for pid_file in .logs/task*.pid; do
    if [ -f "$pid_file" ]; then
        pid=$(cat "$pid_file" 2>/dev/null)
        task_id=$(basename "$pid_file" .pid | sed 's/task//')
        
        if [ -n "$pid" ] && [ "$pid" -gt 0 ] && ps -p "$pid" > /dev/null 2>&1; then
            running_tasks=$((running_tasks + 1))
            echo "✅ Task $task_id: Processo ativo (PID: $pid)"
        else
            echo "⚠️  Task $task_id: Processo inativo ou PID inválido"
            
            # Verificar se task está marcada como DOING mas processo morreu
            if grep -q "### $task_id\." PLANNING.md | grep -q "\[DOING\]"; then
                echo "   ⚠️  ALERTA: Task $task_id marcada como [DOING] mas processo não está rodando!"
                echo "   🔄 Ação recomendada: Verificar logs e possivelmente reiniciar"
            fi
        fi
    fi
done

echo ""
echo "📊 RESUMO: $running_tasks tasks ativas"
echo ""

# Verificar se há tasks READY para execução
ready_tasks=$(grep -c "\[READY\]" PLANNING.md)
if [ "$ready_tasks" -gt 0 ]; then
    echo "🎯 TASKS PRONTAS PARA EXECUÇÃO: $ready_tasks"
    grep "\[READY\]" PLANNING.md | head -5
    echo ""
    echo "💡 Ação: Executar tasks READY seguindo dependências"
fi

# Verificar tasks DONE
done_tasks=$(grep -c "\[DONE\]" PLANNING.md)
if [ "$done_tasks" -gt 0 ]; then
    echo "✅ TASKS CONCLUÍDAS: $done_tasks"
fi

echo ""
echo "🔍 VERIFICANDO BLOQUEIOS..."
blocked_tasks=$(grep -c "\[BLOCKED" PLANNING.md)
if [ "$blocked_tasks" -gt 0 ]; then
    echo "🚫 TASKS BLOQUEADAS: $blocked_tasks"
    
    # Verificar se alguma task bloqueada pode ser liberada
    for task_line in $(grep "\[BLOCKED" PLANNING.md); do
        task_num=$(echo "$task_line" | grep -o "### [0-9]\+" | grep -o "[0-9]\+")
        if [ -n "$task_num" ]; then
            # Extrair dependências
            deps=$(echo "$task_line" | grep -o "BLOCKED: [0-9, ]*" | sed 's/BLOCKED: //')
            all_deps_done=true
            
            for dep in $(echo "$deps" | tr ',' ' '); do
                if ! grep -q "### $dep\." PLANNING.md | grep -q "\[DONE\]"; then
                    all_deps_done=false
                    break
                fi
            done
            
            if [ "$all_deps_done" = true ] && [ -n "$deps" ]; then
                echo "   🎉 Task $task_num: Todas dependências ($deps) concluídas! Pode ser liberada para [READY]"
            fi
        fi
    done
fi

echo ""
echo "📈 PROGRESSO GERAL:"
total_tasks=$(grep -c "### [0-9]\+\." PLANNING.md)
echo "Total de tasks: $total_tasks"
echo "Concluídas: $done_tasks"
echo "Em execução: $running_tasks"
echo "Prontas: $ready_tasks"
echo "Bloqueadas: $blocked_tasks"

# Adicionar ao heartbeat.log
echo "$(date '+%Y-%m-%d %H:%M:%S') | Running: $running_tasks | Ready: $ready_tasks | Done: $done_tasks | Blocked: $blocked_tasks" >> .logs/heartbeat.log