import { tool } from "@opencode-ai/plugin"
import { executeWorktreeLogic } from "./lib/worktree-logic"

export default tool({
  description: "Cria uma nova Git Worktree isolada para executar uma tarefa de forma segura.",
  args: {
    branch_type: tool.schema
      .enum(['feat', 'fix', 'chore', 'refactor', 'docs', 'test'])
      .describe("O prefixo semântico da branch baseado no tipo de tarefa"),
    task_name: tool.schema
      .string()
      .describe("O nome da tarefa em kebab-case (ex: setup-database, api-routes)"),
  },
  async execute({ branch_type, task_name }) {
    try {
      // Reutilizamos a lógica que já testamos com sucesso no script manual
      return await executeWorktreeLogic(branch_type, task_name);
    } catch (error: any) {
      return `❌ Erro ao gerenciar worktree: ${error.message}`;
    }
  },
})