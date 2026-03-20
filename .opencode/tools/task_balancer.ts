import { tool } from "@opencode-ai/plugin"
import { readFileSync, existsSync, readdirSync } from "fs"

export default tool({
    description: "Avalia o PLANNING.md, calcula prioridades e o limite de carga, retornando quais tasks o Executor deve iniciar agora.",
    args: {
        max_parallel: tool.schema.number().default(3).describe("Número máximo de agentes simultâneos permitidos"),
    },
    async execute({ max_parallel }) {
        try {
            if (!existsSync('./PLANNING.md')) return "Erro: PLANNING.md não encontrado.";
            const planning = readFileSync('./PLANNING.md', 'utf-8');

            // Conta quantos agentes estão rodando (arquivos .pid na pasta .logs)
            let activeTasks = 0;
            if (existsSync('./.logs')) {
                const files = readdirSync('./.logs');
                activeTasks = files.filter(f => f.endsWith('.pid')).length;
            }

            const slotsAvailable = max_parallel - activeTasks;
            if (slotsAvailable <= 0) {
                return `⚠️ Carga máxima atingida (${activeTasks}/${max_parallel}). Não spawne novos agentes.`;
            }

            // Extrai tasks READY
            const readyTasks: { id: string, name: string }[] = [];
            const lines = planning.split('\n');
            for (const line of lines) {
                if (line.includes('[READY]') && line.includes('###')) {
                    const match = line.match(/### (\d+)\.\s+(.*) \[(READY)\]/);
                    if (match) readyTasks.push({ id: match[1], name: match[2].trim() });
                }
            }

            if (readyTasks.length === 0) return "Nenhuma task [READY] no momento.";

            // Seleciona apenas a quantidade de tasks que cabem nos slots
            const toStart = readyTasks.slice(0, slotsAvailable);
            return `✅ Slots disponíveis: ${slotsAvailable}. Você DEVE spawnar as seguintes tasks agora: \n` +
                toStart.map(t => `- Task ${t.id}: ${t.name}`).join('\n');

        } catch (error: any) {
            return `❌ Erro no balanceador: ${error.message}`;
        }
    },
})