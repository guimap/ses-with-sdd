import { tool } from "@opencode-ai/plugin"
import { readFileSync, existsSync } from "fs"

export default tool({
    description: "Gera um dashboard visual consolidado do status do projeto para o usuário.",
    args: {},
    async execute() {
        if (!existsSync('./PLANNING.md')) return "Planning não encontrado.";
        const content = readFileSync('./PLANNING.md', 'utf-8');

        const total = (content.match(/### \d+\./g) || []).length;
        const done = (content.match(/\[DONE\]/g) || []).length;
        const doing = (content.match(/\[DOING\]/g) || []).length;
        const ready = (content.match(/\[READY\]/g) || []).length;
        const blocked = (content.match(/\[BLOCKED/g) || []).length;

        const percentage = total > 0 ? Math.floor((done / total) * 100) : 0;

        return `
📊 **DASHBOARD DO ENXAME** 📊
-----------------------------------
📈 **Progresso Total:** ${percentage}% (${done}/${total} concluídas)
⚡ **Em Execução [DOING]:** ${doing}
🎯 **Prontas [READY]:** ${ready}
🚫 **Bloqueadas [BLOCKED]:** ${blocked}
-----------------------------------
Use a tool 'read_file' no PLANNING.md se precisar de mais detalhes sobre quais tasks específicas estão em cada estado.
`;
    },
})