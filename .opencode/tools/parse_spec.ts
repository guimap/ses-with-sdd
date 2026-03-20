import { tool } from "@opencode-ai/plugin"
import { execSync } from "child_process"

export default tool({
    description: "Lê os requisitos técnicos de uma 'Change' específica do OpenSpec.",
    args: {
        change_name: tool.schema
            .string()
            .describe("O nome da pasta da mudança em openspec/changes/"),
    },
    async execute({ change_name }) {
        try {
            // Aqui usamos o comando que extrai o JSON da spec
            const output = execSync(`npx openspec instructions specs --change "${change_name}" --json`).toString();
            return JSON.parse(output);
        } catch (error: any) {
            return `❌ Erro ao ler spec: ${error.message}`;
        }
    },
})