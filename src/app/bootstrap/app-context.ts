import { mkdir } from "node:fs/promises";

import { AppConfig, createAppConfig } from "../config/app-config.js";
import { TaskManager } from "../../core/tasks/task-manager.js";
import { FfmpegService } from "../../services/ffmpeg/ffmpeg-service.js";
import { FfprobeService } from "../../services/ffprobe/ffprobe-service.js";
import { JsonLogStore } from "../../services/storage/json-log-store.js";
import { PresetStore } from "../../services/storage/preset-store.js";
import { RuntimePaths, createRuntimePaths } from "../../services/storage/runtime-paths.js";

export interface AppContext {
  config: AppConfig;
  runtimePaths: RuntimePaths;
  ffmpegService: FfmpegService;
  ffprobeService: FfprobeService;
  logStore: JsonLogStore;
  presetStore: PresetStore;
  taskManager: TaskManager;
}

export async function createAppContext(runtimePathsOrRootDir: string | RuntimePaths): Promise<AppContext> {
  const runtimePaths =
    typeof runtimePathsOrRootDir === "string"
      ? createRuntimePaths({ rootDir: runtimePathsOrRootDir })
      : runtimePathsOrRootDir;
  await ensureRuntimeDirs(runtimePaths);

  const config = createAppConfig(runtimePaths);
  const ffmpegService = new FfmpegService(config.ffmpeg);
  const ffprobeService = new FfprobeService(config.ffmpeg);
  const logStore = new JsonLogStore(runtimePaths.logsDir, config.logs.retentionDays);
  const presetStore = new PresetStore(`${runtimePaths.presetsDir}\\presets.json`);
  const taskManager = new TaskManager({
    ffmpegService,
    ffprobeService,
    logStore,
    presetStore,
    defaultConcurrency: config.tasks.defaultConcurrency
  });

  return {
    config,
    runtimePaths,
    ffmpegService,
    ffprobeService,
    logStore,
    presetStore,
    taskManager
  };
}

async function ensureRuntimeDirs(paths: RuntimePaths): Promise<void> {
  await Promise.all([
    mkdir(paths.dataDir, { recursive: true }),
    mkdir(paths.logsDir, { recursive: true }),
    mkdir(paths.outputDir, { recursive: true }),
    mkdir(paths.presetsDir, { recursive: true })
  ]);
}
