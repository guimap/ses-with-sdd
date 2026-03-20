import { tool } from "@opencode-ai/plugin"
import { readFileSync, existsSync, readdirSync, statSync, unlinkSync } from "fs"
import { execSync } from "child_process"

export default tool({
    description: "Verifica a saúde dos agentes rodando em background e limpa processos travados (zumbis).",
    args: {
        timeout_seconds: tool.schema.number().default(300).describe("Segundos inativos para considerar a task travada"),
    },
    async execute({ timeout_seconds }) {
        if (!existsSync('./.logs')) return "Nenhuma execução em andamento (pasta .logs não existe).";

        const files = readdirSync('./.logs');
        const pidFiles = files.filter(f => f.endsWith('.pid'));
        const reports: string[] = [];

        for (const file of pidFiles) {
            const taskId = file.replace('task', '').replace('.pid', '');
            const pidPath = `./.logs/${file}`;
            const logPath = `./.logs/task${taskId}.runner.log`;

            const pid = readFileSync(pidPath, 'utf-8').trim();
            let isAlive = false;

            // Verifica se o processo existe na máquina (bash: kill -0 pid)
            try {
                execSync(`kill -0 ${pid} 2>/dev/null`);
                isAlive = true;
            } catch (e) {
                isAlive = false;
            }

            if (!isAlive) {
                reports.push(`🔴 Task ${taskId} (PID ${pid}) morreu silenciosamente. Limpando PID.`);
                unlinkSync(pidPath);
                continue;
            }

            // Verifica timeout do log
            if (existsSync(logPath)) {
                const stats = statSync(logPath);
                const diffSeconds = (Date.now() - stats.mtime.getTime()) / 1000;

                if (diffSeconds > timeout_seconds) {
                    try {
                        execSync(`kill -9 ${pid}`);
                        reports.push(`💀 Task ${taskId} travou por ${Math.floor(diffSeconds)}s e foi encerrada (Kill -9).`);
                        unlinkSync(pidPath);
                    } catch (e) {
                        reports.push(`⚠️ Falha ao tentar encerrar Task ${taskId}.`);
                    }
                } else {
                    reports.push(`✅ Task ${taskId} rodando normalmente (Último log: ${Math.floor(diffSeconds)}s atrás).`);
                }
            }
        }

        return reports.length > 0 ? reports.join('\n') : "Nenhum agente ativo para monitorar.";
    },
})