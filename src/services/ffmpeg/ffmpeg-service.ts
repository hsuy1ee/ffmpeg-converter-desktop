import { spawn } from "node:child_process";

import { CommandPlan } from "../../core/commands/command.types.js";
import { AppError } from "../../core/shared/errors.js";

export interface FfmpegConfig {
  ffmpegExe: string;
  ffprobeExe: string;
}

export class FfmpegService {
  constructor(private readonly config: FfmpegConfig) {}

  get ffmpegExe(): string {
    return this.config.ffmpegExe;
  }

  async getVersion(): Promise<string> {
    const result = await this.runProcess(["-version"]);
    return result.stdout.split(/\r?\n/)[0] ?? "unknown";
  }

  async executePlan(plan: CommandPlan, options: ExecutePlanOptions = {}): Promise<void> {
    try {
      await this.runProcess(plan.args, plan.executable, options);
    } catch (error) {
      if (plan.fallbackPlan) {
        await this.runProcess(plan.fallbackPlan.args, plan.fallbackPlan.executable, options);
        return;
      }
      throw error;
    }
  }

  private runProcess(
    args: string[],
    executable = this.config.ffmpegExe,
    options: ExecutePlanOptions = {}
  ): Promise<{ stdout: string; stderr: string }> {
    return new Promise((resolve, reject) => {
      const child = spawn(executable, args, {
        windowsHide: true
      });

      let stdout = "";
      let stderr = "";

      child.stdout.on("data", (chunk) => {
        stdout += String(chunk);
      });

      child.stderr.on("data", (chunk) => {
        const text = String(chunk);
        stderr += text;
        const progress = extractProgressTimeSeconds(text);
        if (progress !== undefined && options.onProgress) {
          options.onProgress(progress);
        }
      });

      const abortHandler = () => {
        child.kill();
      };

      if (options.signal) {
        if (options.signal.aborted) {
          abortHandler();
        } else {
          options.signal.addEventListener("abort", abortHandler, { once: true });
        }
      }

      child.on("error", (error) => {
        if (options.signal) {
          options.signal.removeEventListener("abort", abortHandler);
        }
        reject(
          new AppError("EXECUTION_FAILED", `Failed to start ffmpeg process: ${error.message}`, {
            executable
          })
        );
      });

      child.on("close", (code) => {
        if (options.signal) {
          options.signal.removeEventListener("abort", abortHandler);
        }
        if (options.signal?.aborted) {
          reject(
            new AppError("TASK_CANCELLED", "FFmpeg process was cancelled.", {
              executable,
              args
            })
          );
          return;
        }
        if (code === 0) {
          resolve({ stdout, stderr });
          return;
        }

        reject(
          new AppError("EXECUTION_FAILED", `FFmpeg exited with code ${code ?? "unknown"}.`, {
            executable,
            args,
            stderr
          })
        );
      });
    });
  }
}

export interface ExecutePlanOptions {
  signal?: AbortSignal;
  onProgress?: (seconds: number) => void;
}

function extractProgressTimeSeconds(stderrChunk: string): number | undefined {
  const matches = [...stderrChunk.matchAll(/time=(\d+):(\d+):(\d+(?:\.\d+)?)/g)];
  const last = matches.at(-1);
  if (!last) return undefined;

  const hours = Number(last[1]);
  const minutes = Number(last[2]);
  const seconds = Number(last[3]);
  if (![hours, minutes, seconds].every(Number.isFinite)) return undefined;
  return hours * 3600 + minutes * 60 + seconds;
}
