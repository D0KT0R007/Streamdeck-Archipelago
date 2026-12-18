import { spawn } from "node:child_process";

export function copyToClipboard(text: string): Promise<void> {
    const command = process.platform === "win32" ? "clip" : "pbcopy";

    return new Promise((resolve, reject) => {
        const proc = spawn(command);
        proc.on("error", reject);
        proc.on("close", (code) => {
            if (code === 0) resolve();
            else reject(new Error(`${command} exited with code ${code}`));
        });
        proc.stdin.end(text);
    });
}