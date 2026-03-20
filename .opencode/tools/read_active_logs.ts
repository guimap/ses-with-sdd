import { tool } from "@opencode-ai/plugin"
import { readFileSync, existsSync, readdirSync } from "fs"
import { execSync } from "child_process"

export default tool({
    description: "Inspeciona a pasta .logs, identifica processos (PIDs) que estão vivos e retorna as últimas linhas de log de cada task ativa.",
    args: {
        lines: tool.schema.number().default(10).describe("Quantidade de linhas do final do log para ler")
    },
    async execute({ lines }) {
        if (!existsSync('./.logs')) return "Pasta .logs não encontrada. Nenhum processo rodando.";

        const files = readdirSync('./.logs');
        const pidFiles = files.filter(f => f.endsWith('.pid'));
        const activeTasksLogs: string[] = [];

        for (const file of pidFiles) {
            const taskId = file.replace('task', '').replace('.pid', '');
            const pidPath = `./.logs/${file}`;

            // O log principal do Coder
            let logPath = `./.logs/task${taskId}.agent.log`;
            // Fallback caso o log do agent não exista, pega o do runner
            if (!existsSync(logPath)) logPath = `./.logs/task${taskId}.runner.log`;

            try {
                const pid = readFileSync(pidPath, 'utf-8').trim();
                let isAlive = false;

                // Verifica se o processo está rodando
                try {
                    execSync(`kill -0 ${pid} 2>/dev/null`);
                    isAlive = true;
                } catch (e) {
                    isAlive = false;
                }

                if (isAlive) {
                    let logContent = "(Nenhum log gerado ainda)";
                    if (existsSync(logPath)) {
                        const fullLog = readFileSync(logPath, 'utf-8').trim().split('\n');
                        // Pega apenas as últimas N linhas
                        const tailLogs = fullLog.slice(-Math.abs(lines)).join('\n  | ');
                        logContent = tailLogs || logContent;
                    }

                    activeTasksLogs.push(`🟢 Task ${taskId} (PID: ${pid}) - Últimos logs:\n  | ${logContent}\n`);
                }
            } catch (err) {
                // Ignora erros de leitura de um arquivo específico e continua
            }
        }

        if (activeTasksLogs.length === 0) return "Nenhum processo (Coder) ativo encontrado neste momento.";

        return activeTasksLogs.join('\n');
    },
})