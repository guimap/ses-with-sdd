#!/bin/bash

# SISTEMA DE NOTIFICAÇÕES DE PROGRESSO
# Alertas quando tasks importantes completam ou travam

echo "🔔 SISTEMA DE NOTIFICAÇÕES"
echo "=========================="
echo ""

# Tasks consideradas críticas (alto impacto no projeto)
CRITICAL_TASKS="2 3 5"  # Interfaces, Pipeline Core, Handler Factory

# Verificar conclusão de tasks críticas
echo "📋 VERIFICANDO CONCLUSÃO DE TASKS CRÍTICAS:"
echo "------------------------------------------"

for task in $CRITICAL_TASKS; do
    if grep -q "### $task\." PLANNING.md | grep -q "\[DONE\]"; then
        task_name=$(grep "### $task\." PLANNING.md | sed 's/### [0-9]\+\. //' | sed 's/ \[DONE\]//')
        echo "🎉 ✅ TASK CRÍTICA CONCLUÍDA:"
        echo "   Task $task: $task_name"
        echo "   Impacto: Alta prioridade - libera múltiplas dependências"
        echo ""
        
        # Verificar quais tasks serão liberadas
        echo "   🔓 TASKS A SEREM LIBERADAS COM ESTA CONCLUSÃO:"
        grep "\[BLOCKED.*$task" PLANNING.md | while read line; do
            blocked_task=$(echo "$line" | grep -o "### [0-9]\+" | grep -o "[0-9]\+")
            blocked_name=$(echo "$line" | sed 's/### [0-9]\+\. //' | sed 's/ \[BLOCKED.*//')
            
            # Verificar se todas as dependências estão concluídas
            deps=$(echo "$line" | grep -o "BLOCKED: [0-9, ]*" | sed 's/BLOCKED: //')
            all_deps_done=true
            
            for dep in $(echo "$deps" | tr ',' ' '); do
                if ! grep -q "### $dep\." PLANNING.md | grep -q "\[DONE\]"; then
                    all_deps_done=false
                    break
                fi
            done
            
            if [ "$all_deps_done" = true ]; then
                echo "     • Task $blocked_task: $blocked_name (PRONTA PARA EXECUÇÃO)"
            else
                remaining_deps=""
                for dep in $(echo "$deps" | tr ',' ' '); do
                    if ! grep -q "### $dep\." PLANNING.md | grep -q "\[DONE\]"; then
                        remaining_deps="$remaining_deps $dep"
                    fi
                done
                echo "     • Task $blocked_task: $blocked_name (aguardando:${remaining_deps})"
            fi
        done
        echo ""
    fi
done

# Verificar tasks travadas
echo "⚠️  VERIFICANDO TASKS COM POTENCIAIS PROBLEMAS:"
echo "---------------------------------------------"

# Tasks DOING sem processo ativo
grep "\[DOING\]" PLANNING.md | while read line; do
    task_num=$(echo "$line" | grep -o "### [0-9]\+" | grep -o "[0-9]\+")
    
    pid_file=".logs/task${task_num}.pid"
    if [ -f "$pid_file" ]; then
        pid=$(cat "$pid_file" 2>/dev/null)
        if [ -z "$pid" ] || [ "$pid" -le 0 ] || ! ps -p "$pid" > /dev/null 2>&1; then
            task_name=$(echo "$line" | sed 's/### [0-9]\+\. //' | sed 's/ \[DOING\]//')
            echo "🔴 ALERTA: Task $task_num ($task_name) marcada como DOING mas processo não está ativo"
            echo "   Ação recomendada: Verificar logs e possivelmente reiniciar"
            echo ""
        fi
    fi
done

# Tasks com múltiplas dependências bloqueadas
echo "🔗 ANALISANDO CADEIAS DE DEPENDÊNCIAS:"
echo "-------------------------------------"

# Encontrar tasks que são pré-requisito para muitas outras
for task in $(grep "### [0-9]\+\." PLANNING.md | grep -o "[0-9]\+"); do
    if grep -q "\[DONE\]" <<< "$(grep "### $task\." PLANNING.md)"; then
        # Contar quantas tasks dependem desta
        dependent_count=$(grep -c "BLOCKED.*$task" PLANNING.md)
        
        if [ "$dependent_count" -gt 2 ]; then
            task_name=$(grep "### $task\." PLANNING.md | sed 's/### [0-9]\+\. //' | sed 's/ \[DONE\]//')
            echo "📊 Task $task ($task_name) é pré-requisito para $dependent_count outras tasks"
        fi
    elif grep -q "\[DOING\]" <<< "$(grep "### $task\." PLANNING.md)"; then
        # Tasks em execução que são críticas
        dependent_count=$(grep -c "BLOCKED.*$task" PLANNING.md)
        
        if [ "$dependent_count" -gt 1 ]; then
            task_name=$(grep "### $task\." PLANNING.md | sed 's/### [0-9]\+\. //' | sed 's/ \[DOING\]//')
            echo "⏳ Task $task ($task_name) em execução - bloqueia $dependent_count tasks"
            echo "   Conclusão desta task liberará múltiplas dependências"
            echo ""
        fi
    fi
done

# Progresso geral
echo "📈 NOTIFICAÇÃO DE PROGRESSO GERAL:"
echo "---------------------------------"

TOTAL_TASKS=$(grep -c "### [0-9]\+\." PLANNING.md)
DONE_TASKS=$(grep -c "\[DONE\]" PLANNING.md)
PERCENTAGE=$(( (DONE_TASKS * 100) / TOTAL_TASKS ))

if [ "$PERCENTAGE" -lt 30 ]; then
    echo "🌱 Fase inicial: $PERCENTAGE% concluído"
    echo "   Foco: Estabelecer fundamentos do projeto"
elif [ "$PERCENTAGE" -lt 70 ]; then
    echo "🚀 Fase de desenvolvimento: $PERCENTAGE% concluído"
    echo "   Foco: Implementar funcionalidades core"
else
    echo "🏁 Fase final: $PERCENTAGE% concluído"
    echo "   Foco: Testes, documentação e validação"
fi

echo ""
echo "🎯 PRÓXIMOS MARCO IMPORTANTES:"
echo "-----------------------------"

# Próxima task crítica a concluir
for task in $CRITICAL_TASKS; do
    if grep -q "### $task\." PLANNING.md | grep -q "\[DOING\]"; then
        task_name=$(grep "### $task\." PLANNING.md | sed 's/### [0-9]\+\. //' | sed 's/ \[DOING\]//')
        echo "• Concluir Task $task: $task_name"
        echo "  Impacto: Alta - liberará várias dependências"
        break
    fi
done

# Tasks READY de alta prioridade
echo ""
echo "⚡ TASKS DE ALTA PRIORIDADE PRONTAS:"
grep "\[READY\]" PLANNING.md | head -3 | while read line; do
    task_num=$(echo "$line" | grep -o "### [0-9]\+" | grep -o "[0-9]\+")
    task_name=$(echo "$line" | sed 's/### [0-9]\+\. //' | sed 's/ \[READY\]//')
    
    # Verificar se é crítica
    if [[ " $CRITICAL_TASKS " == *" $task_num "* ]]; then
        echo "🔥 CRÍTICA: Task $task_num - $task_name"
    else
        echo "• Task $task_num - $task_name"
    fi
done

echo ""
echo "✅ Sistema de notificações concluído"
echo "   Próxima verificação em 5 minutos"