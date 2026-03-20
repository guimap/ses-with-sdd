import { execSync } from 'child_process'

/**
 * Lógica pura de Git Worktree, sem dependências de SDK.
 */
export async function executeWorktreeLogic(branch_type: string, task_name: string) {
    const branchName = `${branch_type}/${task_name}`
    const worktreeDir = `./worktree/${task_name}`

    console.log(`[LOG] Iniciando setup para: ${branchName}`)

    let branchExists = false
    try {
        execSync(`git show-ref --verify --quiet refs/heads/${branchName}`)
        branchExists = true
    } catch (e) {
        branchExists = false
    }

    if (branchExists) {
        execSync(`git worktree add ${worktreeDir} ${branchName}`, { stdio: 'inherit' })
        return `✅ Branch '${branchName}' já existia. Worktree conectada em ${worktreeDir}.`
    } else {
        execSync(`git worktree add ${worktreeDir} -b ${branchName}`, { stdio: 'inherit' })
        return `✅ Nova branch '${branchName}' criada. Worktree pronta em ${worktreeDir}.`
    }
}