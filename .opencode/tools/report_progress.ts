import { tool } from "@opencode-ai/plugin"
import { appendFileSync } from "fs"

export default tool({
    description: "Reporta o progresso e mantém o batimento cardíaco (heartbeat) do agente.",
    args: {
        task_id: tool.schema.string().describe("ID da tarefa"),
        message: tool.schema.string().describe("Descrição do progresso"),
        percentage: tool.schema.number().describe("0 a 100")
    },
    async execute({ task_id, message, percentage }) {
        const timestamp = new Date().toISOString();
        const pid = process.pid; // Captura o ID do processo atual do Coder
        const line = `${timestamp}|${task_id}|${pid}|${percentage}%|${message}\n`;

        appendFileSync('./.logs/heartbeat.log', line);
        return `Heartbeat recebido de PID ${pid}`;
    }
})