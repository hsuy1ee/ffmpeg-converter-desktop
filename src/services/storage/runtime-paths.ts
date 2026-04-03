import path from "node:path";

export interface RuntimePaths {
  rootDir: string;
  ffmpegExe: string;
  ffprobeExe: string;
  fontFile: string;
  dataDir: string;
  logsDir: string;
  outputDir: string;
  presetsDir: string;
  settingsFile: string;
}

export function createRuntimePaths(rootDir: string): RuntimePaths {
  const dataDir = path.join(rootDir, ".runtime");
  return {
    rootDir,
    ffmpegExe: path.join(rootDir, "ffmpeg", "ffmpeg.exe"),
    ffprobeExe: path.join(rootDir, "ffmpeg", "ffprobe.exe"),
    fontFile: path.join(rootDir, "font", "LXGWWenKai-Regular.ttf"),
    dataDir,
    logsDir: path.join(dataDir, "logs"),
    outputDir: path.join(rootDir, "output"),
    presetsDir: path.join(dataDir, "presets"),
    settingsFile: path.join(dataDir, "settings.json")
  };
}
