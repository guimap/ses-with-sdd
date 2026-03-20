import { tool } from "@opencode-ai/plugin"
import { execSync } from "child_process"

export default tool({
  description: "Lê e extrai os dados técnicos de uma especificação (Change) do OpenSpec.",
  args: {
    change_name: tool.schema
      .string()
      .describe("O nome identificador da mudança (ex: async-data-processor-sqs-s3)"),
  },
  async execute({ change_name }) {
    try {
      const command = `npx openspec instructions specs --change "${change_name}" --json`;
      const output = execSync(command).toString();
      return JSON.parse(output);
    } catch (error: any) {
      return `❌ Erro ao ler especificação: ${error.message}`;
    }
  },
})