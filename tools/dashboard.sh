#!/bin/bash

# DASHBOARD VISUAL COM STATUS COLORIDO

# Cores
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

clear
echo -e "${CYAN}╔══════════════════════════════════════════════════════════╗${NC}"
echo -e "${CYAN}║           📊 DASHBOARD DE EXECUÇÃO DE TASKS             ║${NC}"
echo -e "${CYAN}║                Lambda Pipeline Base Structure           ║${NC}"
echo -e "${CYAN}╚══════════════════════════════════════════════════════════╝${NC}"
echo ""

# Data e hora
echo -e "${PURPLE}📅 $(date '+%Y-%m-%d %H:%M:%S')${NC}"
echo ""

# Status geral
TOTAL_TASKS=$(grep -c "### [0-9]\+\." PLANNING.md)
DONE_TASKS=$(grep -c "\[DONE\]" PLANNING.md)
DOING_TASKS=$(grep -c "\[DOING\]" PLANNING.md)
READY_TASKS=$(grep -c "\[READY\]" PLANNING.md)
BLOCKED_TASKS=$(grep -c "\[BLOCKED" PLANNING.md)

echo -e "${BLUE}📈 STATUS GERAL:${NC}"
echo -e "  Total de tasks: $TOTAL_TASKS"
echo -e "  ${GREEN}✅ Concluídas: $DONE_TASKS${NC}"
echo -e "  ${YELLOW}⚡ Em execução: $DOING_TASKS${NC}"
echo -e "  ${CYAN}🎯 Prontas: $READY_TASKS${NC}"
echo -e "  ${RED}🚫 Bloqueadas: $BLOCKED_TASKS${NC}"
echo ""

# Progresso em barra
PERCENTAGE=$(( (DONE_TASKS * 100) / TOTAL_TASKS ))
BAR_WIDTH=50
FILLED=$(( (PERCENTAGE * BAR_WIDTH) / 100 ))
EMPTY=$(( BAR_WIDTH - FILLED ))

echo -e "${BLUE}📊 PROGRESSO TOTAL: ${PERCENTAGE}%${NC}"
echo -n "["
for i in $(seq 1 $FILLED); do echo -n "█"; done
for i in $(seq 1 $EMPTY); do echo -n "░"; done
echo "]"
echo ""

# Tasks em execução
echo -e "${YELLOW}⚡ TASKS EM EXECUÇÃO:${NC}"
if [ "$DOING_TASKS" -gt 0 ]; then
    grep "\[DOING\]" PLANNING.md | while read line; do
        task_num=$(echo "$line" | grep -o "### [0-9]\+" | grep -o "[0-9]\+")
        task_name=$(echo "$line" | sed 's/### [0-9]\+\. //' | sed 's/ \[DOING\]//')
        
        # Verificar se processo está ativo
        pid_file=".logs/task${task_num}.pid"
        if [ -f "$pid_file" ]; then
            pid=$(cat "$pid_file" 2>/dev/null)
            if [ -n "$pid" ] && [ "$pid" -gt 0 ] && ps -p "$pid" > /dev/null 2>&1; then
                status="${GREEN}● Ativo${NC}"
            else
                status="${RED}○ Inativo${NC}"
            fi
        else
            status="${YELLOW}⚠ Sem PID${NC}"
        fi
        
        echo -e "  ${CYAN}Task ${task_num}:${NC} ${task_name} | ${status}"
    done
else
    echo "  Nenhuma task em execução"
fi
echo ""

# Tasks prontas
echo -e "${CYAN}🎯 TASKS PRONTAS PARA EXECUÇÃO:${NC}"
if [ "$READY_TASKS" -gt 0 ]; then
    grep "\[READY\]" PLANNING.md | head -5 | while read line; do
        task_num=$(echo "$line" | grep -o "### [0-9]\+" | grep -o "[0-9]\+")
        task_name=$(echo "$line" | sed 's/### [0-9]\+\. //' | sed 's/ \[READY\]//')
        echo -e "  ${GREEN}Task ${task_num}:${NC} ${task_name}"
    done
else
    echo "  Nenhuma task pronta"
fi
echo ""

# Próximos bloqueios a serem liberados
echo -e "${BLUE}🔓 PRÓXIMOS BLOQUEIOS A LIBERAR:${NC}"
grep "\[BLOCKED" PLANNING.md | while read line; do
    task_num=$(echo "$line" | grep -o "### [0-9]\+" | grep -o "[0-9]\+")
    deps=$(echo "$line" | grep -o "BLOCKED: [0-9, ]*" | sed 's/BLOCKED: //')
    
    if [ -n "$deps" ]; then
        all_deps_done=true
        for dep in $(echo "$deps" | tr ',' ' '); do
            if ! grep -q "### $dep\." PLANNING.md | grep -q "\[DONE\]"; then
                all_deps_done=false
                break
            fi
        done
        
        if [ "$all_deps_done" = true ]; then
            task_name=$(echo "$line" | sed 's/### [0-9]\+\. //' | sed 's/ \[BLOCKED.*//')
            echo -e "  ${GREEN}✓ Task ${task_num}:${NC} ${task_name} (deps: $deps ✅)"
        fi
    fi
done

echo ""
echo -e "${PURPLE}🚀 COMANDOS RÁPIDOS:${NC}"
echo -e "  ${CYAN}1.${NC} ./check-status.sh          - Status rápido"
echo -e "  ${CYAN}2.${NC} .logs/monitor.sh           - Logs detalhados"
echo -e "  ${CYAN}3.${NC} .logs/dashboard.sh         - Este dashboard"
echo -e "  ${CYAN}4.${NC} .logs/load_balancer.sh     - Balanceador de carga"
echo -e "  ${CYAN}5.${NC} tail -f .logs/taskX.log    - Seguir log específico"

echo ""
echo -e "${YELLOW}⚠  LEGENDA:${NC}"
echo -e "  ${GREEN}✅ [DONE]${NC}   ${YELLOW}⚡ [DOING]${NC}   ${CYAN}🎯 [READY]${NC}   ${RED}🚫 [BLOCKED]${NC}"
echo -e "  ${GREEN}● Ativo${NC}     ${RED}○ Inativo${NC}     ${YELLOW}⚠ Sem PID${NC}"