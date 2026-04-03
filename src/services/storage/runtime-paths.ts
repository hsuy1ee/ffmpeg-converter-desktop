import path from "node:path";

export interface RuntimePaths {
  rootDir: string;
  assetRoot: string;
  binaryRoot: string;
  ffmpegExe: string;
  ffprobeExe: string;
  fontFile: string;
  placeholdersFile: string;
  dataDir: string;
  logsDir: string;
  outputDir: string;
  presetsDir: string;
  settingsFile: string;
}

export interface RuntimePathOptions {
  rootDir: string;
  assetRoot?: string;
  binaryRoot?: string;
  dataDir?: string;
  outputDir?: string;
}

export function createRuntimePaths(options: RuntimePathOptions): RuntimePaths {
  const assetRoot = options.assetRoot ?? options.rootDir;
  const binaryRoot = options.binaryRoot ?? options.rootDir;
  const dataDir = options.dataDir ?? path.join(options.rootDir, ".runtime");
  const outputDir = options.outputDir ?? path.join(options.rootDir, "output");

  return {
    rootDir: options.rootDir,
    assetRoot,
    binaryRoot,
    ffmpegExe: path.join(binaryRoot, "ffmpeg", "ffmpeg.exe"),
    ffprobeExe: path.join(binaryRoot, "ffmpeg", "ffprobe.exe"),
    fontFile: path.join(assetRoot, "font", "LXGWWenKai-Regular.ttf"),
    placeholdersFile: path.join(assetRoot, "app-data", "placeholders.json"),
    dataDir,
    logsDir: path.join(dataDir, "logs"),
    outputDir,
    presetsDir: path.join(dataDir, "presets"),
    settingsFile: path.join(dataDir, "settings.json")
  };
}
