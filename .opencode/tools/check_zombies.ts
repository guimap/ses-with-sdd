import { tool } from "@opencode-ai/plugin"
import { readFileSync, existsSync } from "fs"

export default tool({
    description: "Analisa o log de batimentos cardíacos e identifica agentes que pararam de responder (zumbis).",
    args: {
        timeout_seconds: tool.schema
            .number()
            .default(300)
            .describe("Tempo em segundos para considerar um agente como morto (padrão: 5 min)"),
    },
    async execute({ timeout_seconds }) {
        const logPath = './.logs/heartbeat.log';

        if (!existsSync(logPath)) {
            return { zombies: [], message: "Log de heartbeat não encontrado." };
        }

        try {
            const content = readFileSync(logPath, 'utf-8');
            const lines = content.trim().split('\n');
            const now = Date.now();

            // Mapa para guardar apenas o ÚLTIMO sinal de cada tarefa
            const latestHeartbeats = new Map<string, { timestamp: number, pid: string, message: string }>();

            lines.forEach(line => {
                const [isoTime, task_id, pid, percentage, msg] = line.split('|');
                if (isoTime && task_id) {
                    latestHeartbeats.set(task_id, {
                        timestamp: new Date(isoTime).getTime(),
                        pid,
                        message: msg
                    });
                }
            });

            const zombies: any[] = [];
            latestHeartbeats.forEach((data, task_id) => {
                const diffSeconds = (now - data.timestamp) / 1000;

                if (diffSeconds > timeout_seconds) {
                    zombies.push({
                        task_id,
                        pid: data.pid,
                        last_seen_seconds_ago: Math.floor(diffSeconds),
                        last_message: data.message
                    });
                }
            });

            return {
                success: true,
                zombie_count: zombies.length,
                zombies: zombies
            };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    },
})