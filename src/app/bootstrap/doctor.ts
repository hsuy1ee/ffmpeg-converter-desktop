import { access } from "node:fs/promises";
import { constants } from "node:fs";

import { AppContext } from "./app-context.js";

export async function runDoctor(context: AppContext): Promise<void> {
  await context.logStore.cleanupExpiredLogs();

  const checks = await Promise.all([
    checkPath(context.runtimePaths.ffmpegExe),
    checkPath(context.runtimePaths.ffprobeExe),
    checkPath(context.runtimePaths.fontFile)
  ]);

  const ffmpegVersion = checks[0] ? await context.ffmpegService.getVersion().catch(() => "unavailable") : "missing";
  const ffprobeVersion = checks[1] ? await context.ffprobeService.getVersion().catch(() => "unavailable") : "missing";

  console.log("Runtime doctor");
  console.log(`rootDir: ${context.runtimePaths.rootDir}`);
  console.log(`ffmpeg: ${context.runtimePaths.ffmpegExe} (${checks[0] ? "ok" : "missing"})`);
  console.log(`ffprobe: ${context.runtimePaths.ffprobeExe} (${checks[1] ? "ok" : "missing"})`);
  console.log(`font: ${context.runtimePaths.fontFile} (${checks[2] ? "ok" : "missing"})`);
  console.log(`logsDir: ${context.runtimePaths.logsDir}`);
  console.log(`outputDir: ${context.runtimePaths.outputDir}`);
  console.log(`presetsDir: ${context.runtimePaths.presetsDir}`);
  console.log(`ffmpegVersion: ${ffmpegVersion}`);
  console.log(`ffprobeVersion: ${ffprobeVersion}`);
  console.log(`defaultConcurrency: ${context.config.tasks.defaultConcurrency}`);
}

async function checkPath(filePath: string): Promise<boolean> {
  try {
    await access(filePath, constants.F_OK);
    return true;
  } catch {
    return false;
  }
}
