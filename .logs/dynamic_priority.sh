#!/bin/bash

# SISTEMA DE PRIORIZAÇÃO DINÂMICA
# Ajusta prioridades baseado em dependências críticas e progresso

echo "🎯 SISTEMA DE PRIORIZAÇÃO DINÂMICA"
echo "=================================="
echo ""

# Analisar o grafo de dependências
echo "📊 ANALISANDO GRAFO DE DEPENDÊNCIAS:"
echo "-----------------------------------"

declare -A task_dependencies
declare -A task_dependents
declare -A task_priority

# Inicializar arrays
for i in {1..11}; do
    task_dependencies[$i]=""
    task_dependents[$i]=0
    task_priority[$i]=0
done

# Mapear dependências
grep "\[BLOCKED" PLANNING.md | while read line; do
    task_num=$(echo "$line" | grep -o "### [0-9]\+" | grep -o "[0-9]\+")
    deps=$(echo "$line" | grep -o "BLOCKED: [0-9, ]*" | sed 's/BLOCKED: //')
    
    if [ -n "$task_num" ] && [ -n "$deps" ]; then
        task_dependencies[$task_num]="$deps"
        
        # Contar dependentes para cada dependência
        for dep in $(echo "$deps" | tr ',' ' '); do
            task_dependents[$dep]=$((task_dependents[$dep] + 1))
        done
    fi
done

# Calcular prioridades baseado em:
# 1. Número de dependentes (mais dependentes = maior prioridade)
# 2. Se é dependência de tasks críticas
# 3. Se está na cadeia crítica do projeto

echo "📈 CÁLCULO DE PRIORIDADES:"
echo "-------------------------"

CRITICAL_CHAIN="2 3 5"  # Cadeia crítica: Interfaces → Pipeline → Handler Factory

for i in {1..11}; do
    # Prioridade base
    priority=0
    
    # Fator 1: Número de dependentes
    priority=$((priority + task_dependents[$i] * 10))
    
    # Fator 2: Se está na cadeia crítica
    if [[ " $CRITICAL_CHAIN " == *" $i "* ]]; then
        priority=$((priority + 50))
    fi
    
    # Fator 3: Se é pré-requisito de tasks na cadeia crítica
    for crit_task in $CRITICAL_CHAIN; do
        if [[ "${task_dependencies[$crit_task]}" == *"$i"* ]]; then
            priority=$((priority + 30))
            break
        fi
    done
    
    # Fator 4: Se está READY ou DOING
    if grep -q "### $i\." PLANNING.md | grep -q "\[READY\]"; then
        priority=$((priority + 20))
    elif grep -q "### $i\." PLANNING.md | grep -q "\[DOING\]"; then
        priority=$((priority + 15))
    elif grep -q "### $i\." PLANNING.md | grep -q "\[DONE\]"; then
        priority=$((priority - 10))  # Já concluída, menor prioridade
    fi
    
    task_priority[$i]=$priority
done

# Ordenar tasks por prioridade
echo ""
echo "🏆 RANKING DE PRIORIDADE DAS TASKS:"
echo "----------------------------------"

for i in {1..11}; do
    if [ "${task_priority[$i]}" -gt 0 ]; then
        task_name=$(grep "### $i\." PLANNING.md | sed 's/### [0-9]\+\. //' | sed 's/ \[.*\]//')
        status=$(grep "### $i\." PLANNING.md | grep -o "\[[A-Z]*\]")
        dependents=${task_dependents[$i]}
        
        # Classificar nível de prioridade
        if [ "${task_priority[$i]}" -gt 80 ]; then
            level="🔥 CRÍTICA"
        elif [ "${task_priority[$i]}" -gt 50 ]; then
            level="⚡ ALTA"
        elif [ "${task_priority[$i]}" -gt 30 ]; then
            level="📈 MÉDIA"
        else
            level="📊 BAIXA"
        fi
        
        echo "$level | Task $i: $task_name"
        echo "     Prioridade: ${task_priority[$i]} | Status: $status | Dependentes: $dependents"
        echo ""
    fi
done

# Recomendações de execução
echo "💡 RECOMENDAÇÕES DE EXECUÇÃO:"
echo "---------------------------"

# Tasks READY com maior prioridade
echo "1. 🎯 TASKS READY PARA EXECUTAR (ordenadas por prioridade):"
grep "\[READY\]" PLANNING.md | while read line; do
    task_num=$(echo "$line" | grep -o "### [0-9]\+" | grep -o "[0-9]\+")
    if [ -n "$task_num" ]; then
        task_name=$(echo "$line" | sed 's/### [0-9]\+\. //' | sed 's/ \[READY\]//')
        priority=${task_priority[$task_num]}
        echo "   • Task $task_num: $task_name (Prioridade: $priority)"
    fi
done

# Tasks em execução que são críticas
echo ""
echo "2. ⚡ TASKS EM EXECUÇÃO QUE SÃO CRÍTICAS:"
grep "\[DOING\]" PLANNING.md | while read line; do
    task_num=$(echo "$line" | grep -o "### [0-9]\+" | grep -o "[0-9]\+")
    if [ -n "$task_num" ] && [ "${task_priority[$task_num]}" -gt 50 ]; then
        task_name=$(echo "$line" | sed 's/### [0-9]\+\. //' | sed 's/ \[DOING\]//')
        echo "   • Task $task_num: $task_name (Prioridade: ${task_priority[$task_num]})"
        
        # Verificar se processo está ativo
        pid_file=".logs/task${task_num}.pid"
        if [ -f "$pid_file" ]; then
            pid=$(cat "$pid_file" 2>/dev/null)
            if [ -n "$pid" ] && [ "$pid" -gt 0 ] && ps -p "$pid" > /dev/null 2>&1; then
                echo "     ✅ Processo ativo (PID: $pid)"
            else
                echo "     ⚠️  Processo inativo - necessita atenção"
            fi
        fi
    fi
done

# Próximas tasks a serem liberadas
echo ""
echo "3. 🔓 PRÓXIMAS TASKS A SEREM LIBERADAS:"
for i in {1..11}; do
    if grep -q "### $i\." PLANNING.md | grep -q "\[BLOCKED"; then
        deps=${task_dependencies[$i]}
        all_deps_done=true
        
        for dep in $(echo "$deps" | tr ',' ' '); do
            if ! grep -q "### $dep\." PLANNING.md | grep -q "\[DONE\]"; then
                all_deps_done=false
                break
            fi
        done
        
        if [ "$all_deps_done" = true ] && [ -n "$deps" ]; then
            task_name=$(grep "### $i\." PLANNING.md | sed 's/### [0-9]\+\. //' | sed 's/ \[BLOCKED.*//')
            echo "   • Task $i: $task_name (aguardando liberação)"
            echo "     Prioridade estimada: ${task_priority[$i]}"
        fi
    fi
done

# Cadeia crítica atual
echo ""
echo "4. 🔗 CADEIA CRÍTICA ATUAL DO PROJETO:"
critical_path=""
for task in $CRITICAL_CHAIN; do
    status=$(grep "### $task\." PLANNING.md | grep -o "\[[A-Z]*\]")
    task_name=$(grep "### $task\." PLANNING.md | sed 's/### [0-9]\+\. //' | sed 's/ \[.*\]//')
    
    case $status in
        "[DONE]")
            symbol="✅"
            ;;
        "[DOING]")
            symbol="⚡"
            ;;
        "[READY]")
            symbol="🎯"
            ;;
        "[BLOCKED]")
            symbol="🚫"
            ;;
        *)
            symbol="❓"
            ;;
    esac
    
    critical_path="$critical_path $symbol Task $task"
done

echo "   $critical_path"
echo ""
echo "   💡 Foco na cadeia crítica acelera todo o projeto"

echo ""
echo "✅ Sistema de priorização concluído"
echo "   Use estas informações para otimizar a execução"