#!/bin/bash

# SISTEMA DE AUTO-RECUPERAÇÃO
# Detecta tasks travadas e reinicia automaticamente

echo "🔄 SISTEMA DE AUTO-RECUPERAÇÃO INICIADO"
echo "======================================="
echo "Data: $(date)"
echo ""

# Configurações
MAX_RETRIES=2  # Máximo de tentativas de reinício
STUCK_TIMEOUT=300  # Segundos para considerar uma task travada (5 minutos)

# Verificar todas as tasks
for pid_file in .logs/task*.pid; do
    if [ -f "$pid_file" ]; then
        task_id=$(basename "$pid_file" .pid | sed 's/task//')
        pid=$(cat "$pid_file" 2>/dev/null)
        
        echo "🔍 Analisando Task $task_id..."
        
        # Verificar se task está marcada como DOING
        if grep -q "### $task_id\." PLANNING.md | grep -q "\[DOING\]"; then
            echo "  Status no PLANNING: [DOING]"
            
            # Verificar se processo está ativo
            if [ -n "$pid" ] && [ "$pid" -gt 0 ] && ps -p "$pid" > /dev/null 2>&1; then
                echo "  ✅ Processo ativo (PID: $pid)"
                
                # Verificar se está travado (sem atualização no log recente)
                log_file=".logs/task${task_id}.runner.log"
                if [ -f "$log_file" ]; then
                    last_mod=$(stat -c %Y "$log_file")
                    current_time=$(date +%s)
                    time_diff=$((current_time - last_mod))
                    
                    if [ "$time_diff" -gt "$STUCK_TIMEOUT" ]; then
                        echo "  ⚠️  ALERTA: Task $task_id possivelmente travada"
                        echo "    Última atualização no log: ${time_diff}s atrás"
                        echo "    Limite: ${STUCK_TIMEOUT}s"
                        
                        # Verificar número de reinícios anteriores
                        retry_file=".logs/task${task_id}.retries"
                        retry_count=0
                        if [ -f "$retry_file" ]; then
                            retry_count=$(cat "$retry_file")
                        fi
                        
                        if [ "$retry_count" -lt "$MAX_RETRIES" ]; then
                            echo "    🔄 Tentando reinício (tentativa $((retry_count + 1))/$MAX_RETRIES)"
                            
                            # Matar processo travado
                            kill -9 "$pid" 2>/dev/null
                            
                            # Atualizar contador de reinícios
                            echo $((retry_count + 1)) > "$retry_file"
                            
                            # Mudar status para READY para reinício
                            sed -i "s/### $task_id\. .* \[DOING\]/### $task_id. [READY]/" PLANNING.md
                            echo "    ✅ Status atualizado para [READY]"
                        else
                            echo "    🚫 Limite de reinícios atingido ($MAX_RETRIES)"
                            echo "    💡 Mudando para [ERROR]"
                            sed -i "s/### $task_id\. .* \[DOING\]/### $task_id. [ERROR]/" PLANNING.md
                        fi
                    else
                        echo "  ✅ Log atualizado há ${time_diff}s (OK)"
                    fi
                fi
            else
                echo "  ⚠️  Processo inativo (PID: $pid)"
                echo "  🔄 Task marcada como DOING mas processo não existe"
                
                # Verificar número de reinícios
                retry_file=".logs/task${task_id}.retries"
                retry_count=0
                if [ -f "$retry_file" ]; then
                    retry_count=$(cat "$retry_file")
                fi
                
                if [ "$retry_count" -lt "$MAX_RETRIES" ]; then
                    echo "    🔄 Mudando para [READY] para reinício"
                    sed -i "s/### $task_id\. .* \[DOING\]/### $task_id. [READY]/" PLANNING.md
                    echo $((retry_count + 1)) > "$retry_file"
                else
                    echo "    🚫 Limite de reinícios atingido"
                    echo "    💡 Mudando para [ERROR]"
                    sed -i "s/### $task_id\. .* \[DOING\]/### $task_id. [ERROR]/" PLANNING.md
                fi
            fi
        else
            echo "  Status no PLANNING: Não está como [DOING]"
        fi
        
        echo ""
    fi
done

echo "✅ Verificação de auto-recuperação concluída"
echo ""

# Executar tasks READY se houver
READY_TASKS=$(grep -n "\[READY\]" PLANNING.md | head -3)
if [ -n "$READY_TASKS" ]; then
    echo "🎯 EXECUTANDO TASKS READY:"
    echo "$READY_TASKS" | while read line; do
        task_num=$(echo "$line" | grep -o "### [0-9]\+" | grep -o "[0-9]\+")
        if [ -n "$task_num" ]; then
            echo "  • Executando Task $task_num..."
            
            # Atualizar para DOING
            sed -i "s/### $task_num\. .* \[READY\]/### $task_num. [DOING]/" PLANNING.md
            
            # Executar task
            mkdir -p .logs
            opencode run --agent coder "Execute a task $task_num seguindo a spec Lambda Pipeline Base Structure" > ".logs/task${task_num}.runner.log" 2>&1 &
            
            # Salvar PID
            sleep 1
            ps aux | grep "task $task_num seguindo" | grep -v grep | awk '{print $2}' > ".logs/task${task_num}.pid"
            
            echo "    ✅ Task $task_num iniciada"
        fi
    done
else
    echo "📭 Nenhuma task READY para executar"
fi

echo ""
echo "📊 RESUMO FINAL:"
echo "---------------"
.logs/heartbeat_monitor.sh | tail -10