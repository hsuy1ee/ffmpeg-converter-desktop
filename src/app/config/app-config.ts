import { RuntimePaths } from "../../services/storage/runtime-paths.js";

export interface AppConfig {
  ffmpeg: {
    ffmpegExe: string;
    ffprobeExe: string;
  };
  assets: {
    fontFile: string;
  };
  logs: {
    retentionDays: number;
  };
  tasks: {
    defaultConcurrency: number;
    maxConcurrency: number;
    defaultOutputNamingSuffix: string;
  };
}

export function createAppConfig(paths: RuntimePaths): AppConfig {
  return {
    ffmpeg: {
      ffmpegExe: paths.ffmpegExe,
      ffprobeExe: paths.ffprobeExe
    },
    assets: {
      fontFile: paths.fontFile
    },
    logs: {
      retentionDays: 5
    },
    tasks: {
      defaultConcurrency: 3,
      maxConcurrency: 3,
      defaultOutputNamingSuffix: "_converted"
    }
  };
}
