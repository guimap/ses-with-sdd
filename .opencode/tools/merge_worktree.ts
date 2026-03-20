import { tool } from "@opencode-ai/plugin"
import { execSync } from "child_process"
import { existsSync } from "fs"

export default tool({
    description: "Faz o merge seguro da worktree para uma branch de integração, deleta a branch local e limpa a pasta.",
    args: {
        task_id: tool.schema.string().describe("ID da task"),
        worktree_folder: tool.schema.string().describe("Nome da pasta dentro de ./worktree/"),
        target_branch: tool.schema.string().describe("A branch alvo para receber o merge (ex: feat/integration-core)"),
    },
    async execute({ task_id, worktree_folder, target_branch }) {
        const worktreePath = `./worktree/${worktree_folder}`;
        let output = [];

        if (!existsSync(worktreePath)) {
            return `⚠️ Worktree ${worktreePath} não encontrada.`;
        }

        try {
            // 1. Descobre o nome da branch associada à worktree
            const branchInfo = execSync(`cd ${worktreePath} && git rev-parse --abbrev-ref HEAD`).toString().trim();

            // 2. Prepara a branch destino (cria se não existir, ou apenas faz checkout)
            try {
                execSync(`git show-ref --verify --quiet refs/heads/${target_branch}`);
                execSync(`git checkout ${target_branch}`);
            } catch (e) {
                output.push(`🌱 Criando nova branch de integração: ${target_branch}`);
                execSync(`git checkout -b ${target_branch}`);
            }

            output.push(`🔄 Fazendo merge de ${branchInfo} para ${target_branch}...`);

            // 3. Tenta o merge
            const mergeResult = execSync(`git merge ${branchInfo} --no-edit`).toString();
            output.push(mergeResult);

            // 4. Limpeza da worktree e da branch local
            execSync(`git worktree remove ${worktreePath} --force`);
            execSync(`git branch -d ${branchInfo}`);
            output.push(`🧹 Worktree e branch local removidas com sucesso.`);

            return output.join('\n');

        } catch (error: any) {
            try { execSync(`git merge --abort`); } catch (e) { }
            return `❌ CONFLITO DE MERGE na Task ${task_id}.
Detalhes: ${error.message}
A worktree foi mantida para resolução manual.`;
        }
    },
})