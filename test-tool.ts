// test-tool.ts
import { executeWorktreeLogic } from './.opencode/tools/lib/worktree-logic.ts';

async function runTest() {
    console.log("🚀 TESTANDO LÓGICA PURA (Bypassing SDK)...");

    try {
        const result = await executeWorktreeLogic('feat', 'teste-sem-sdk');
        console.log("\n📥 RESULTADO:", result);
    } catch (error: any) {
        console.error("\n❌ ERRO NO GIT:", error.message);
    }
}

runTest();