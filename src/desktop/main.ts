import { access, mkdir, readdir, readFile, stat } from "node:fs/promises";
import { constants } from "node:fs";
import path from "node:path";

import { app, BrowserWindow, dialog, ipcMain, nativeTheme } from "electron";
import type { OpenDialogOptions } from "electron";

import { createAppContext } from "../app/bootstrap/app-context.js";
import { AppContext } from "../app/bootstrap/app-context.js";
import { SettingsStore } from "../services/storage/settings-store.js";
import { RuntimePaths, createRuntimePaths } from "../services/storage/runtime-paths.js";
import { DoctorSnapshot, DesktopCreateTaskInput, InputInspection, ThemeMode, ThemeState } from "./shared/desktop-api.js";

let appContext: AppContext | undefined;
let mainWindow: BrowserWindow | undefined;
let settingsStore: SettingsStore | undefined;
let currentThemeMode: ThemeMode = "system";

async function main(): Promise<void> {
  await app.whenReady();
  const runtimePaths = resolveRuntimePaths();
  appContext = await createAppContext(runtimePaths);
  settingsStore = new SettingsStore(appContext.runtimePaths.settingsFile);
  const settings = await settingsStore.read();
  currentThemeMode = settings.themeMode;
  applyThemeMode(currentThemeMode);

  registerIpc(appContext);
  await createMainWindow();

  nativeTheme.on("updated", () => {
    if (currentThemeMode === "system") {
      emitThemeState();
    }
  });

  app.on("activate", async () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      await createMainWindow();
    }
  });
}

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.stack ?? error.message : String(error);
  console.error(message);
  app.quit();
});

async function createMainWindow(): Promise<void> {
  const appRoot = app.getAppPath();
  const preloadPath = path.join(appRoot, "src", "desktop", "preload.cjs");
  const htmlPath = path.join(appRoot, "src", "desktop", "renderer", "index.html");

  mainWindow = new BrowserWindow({
    width: 1400,
    height: 920,
    minWidth: 1160,
    minHeight: 760,
    backgroundColor: "#0f1115",
    autoHideMenuBar: true,
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  await mainWindow.loadFile(htmlPath);
}

function registerIpc(context: AppContext): void {
  ipcMain.handle("desktop:get-doctor-snapshot", async () => getDoctorSnapshot(context));
  ipcMain.handle("desktop:get-hero-text", async () => getHeroText(context.runtimePaths));
  ipcMain.handle("desktop:get-theme-state", async () => getThemeState());
  ipcMain.handle("desktop:set-theme-mode", async (_event, themeMode: ThemeMode) => setThemeMode(themeMode));
  ipcMain.handle("desktop:list-presets", async () => context.presetStore.list());
  ipcMain.handle("desktop:pick-files", async () => pickFiles());
  ipcMain.handle("desktop:pick-folder", async () => pickFolder());
  ipcMain.handle("desktop:inspect-input-sources", async (_event, inputPaths: string[]) => inspectInputSources(inputPaths));
  ipcMain.handle("desktop:create-task", async (_event, input: DesktopCreateTaskInput) => createTask(context, input));
  ipcMain.handle("desktop:list-tasks", async () => context.taskManager.listTasks());
  ipcMain.handle("desktop:run-task", async (_event, taskId: string) => context.taskManager.runTask(taskId));
  ipcMain.handle("desktop:cancel-task", async (_event, taskId: string) => {
    context.taskManager.cancelTask(taskId);
  });
  ipcMain.handle("desktop:retry-failed-files", async (_event, taskId: string) =>
    context.taskManager.retryFailedFiles(taskId)
  );

  context.taskManager.events.subscribe((payload) => {
    mainWindow?.webContents.send("desktop:task-event", payload);
  });
}

function getThemeState(): ThemeState {
  return {
    themeMode: currentThemeMode,
    resolvedTheme: nativeTheme.shouldUseDarkColors ? "dark" : "light"
  };
}

async function setThemeMode(themeMode: ThemeMode): Promise<ThemeState> {
  currentThemeMode = normalizeThemeMode(themeMode);
  applyThemeMode(currentThemeMode);
  await settingsStore?.write({ themeMode: currentThemeMode });
  emitThemeState();
  return getThemeState();
}

function applyThemeMode(themeMode: ThemeMode): void {
  nativeTheme.themeSource = themeMode;
}

function emitThemeState(): void {
  mainWindow?.webContents.send("desktop:theme-state-changed", getThemeState());
}

function normalizeThemeMode(themeMode: ThemeMode): ThemeMode {
  if (themeMode === "light" || themeMode === "dark" || themeMode === "system") {
    return themeMode;
  }

  return "system";
}

async function getDoctorSnapshot(context: AppContext): Promise<DoctorSnapshot> {
  const [ffmpegReady, ffprobeReady, fontReady] = await Promise.all([
    pathExists(context.runtimePaths.ffmpegExe),
    pathExists(context.runtimePaths.ffprobeExe),
    pathExists(context.runtimePaths.fontFile)
  ]);

  return {
    rootDir: context.runtimePaths.rootDir,
    ffmpegPath: context.runtimePaths.ffmpegExe,
    ffprobePath: context.runtimePaths.ffprobeExe,
    fontPath: context.runtimePaths.fontFile,
    ffmpegReady,
    ffprobeReady,
    fontReady,
    ffmpegVersion: ffmpegReady ? await context.ffmpegService.getVersion().catch(() => "unavailable") : "missing",
    ffprobeVersion: ffprobeReady ? await context.ffprobeService.getVersion().catch(() => "unavailable") : "missing",
    defaultConcurrency: context.config.tasks.defaultConcurrency
  };
}

async function getHeroText(runtimePaths: RuntimePaths): Promise<string> {
  try {
    const content = await readFile(runtimePaths.placeholdersFile, "utf8");
    const parsed = JSON.parse(content) as { heroLines?: unknown };
    const lines = Array.isArray(parsed.heroLines)
      ? parsed.heroLines.filter((line): line is string => typeof line === "string").map((line) => line.trim()).filter(Boolean)
      : [];

    if (lines.length > 0) {
      const index = Math.floor(Math.random() * lines.length);
      return lines[index];
    }
  } catch {
    // Fall through to the default copy when the placeholder resource is missing or invalid.
  }

  return "现在，开始吧！";
}

function resolveRuntimePaths(): RuntimePaths {
  if (!app.isPackaged) {
    return createRuntimePaths({ rootDir: process.cwd() });
  }

  const assetRoot = app.getAppPath();
  const binaryRoot = process.resourcesPath;
  const dataDir = path.join(app.getPath("userData"), ".runtime");
  const outputDir = path.join(app.getPath("userData"), "output");

  return createRuntimePaths({
    rootDir: assetRoot,
    assetRoot,
    binaryRoot,
    dataDir,
    outputDir
  });
}

async function pathExists(filePath: string): Promise<boolean> {
  try {
    await access(filePath, constants.F_OK);
    return true;
  } catch {
    return false;
  }
}

async function pickFiles(): Promise<string[]> {
  const options: OpenDialogOptions = {
    title: "选择媒体文件",
    properties: ["openFile", "multiSelections"]
  };
  const result = mainWindow
    ? await dialog.showOpenDialog(mainWindow, options)
    : await dialog.showOpenDialog(options);
  return result.canceled ? [] : result.filePaths;
}

async function pickFolder(): Promise<string | null> {
  const options: OpenDialogOptions = {
    title: "选择文件夹",
    properties: ["openDirectory"]
  };
  const result = mainWindow
    ? await dialog.showOpenDialog(mainWindow, options)
    : await dialog.showOpenDialog(options);
  if (result.canceled || result.filePaths.length === 0) return null;
  return result.filePaths[0];
}

async function createTask(context: AppContext, input: DesktopCreateTaskInput) {
  const inputPaths = await expandInputPaths(input.inputPaths);
  const outputDir = input.outputDir ?? (await createTaskOutputDir(context.runtimePaths.outputDir));
  const task = context.taskManager.createTask({
    ...input,
    inputPaths,
    outputDir
  });
  await context.taskManager.probeTaskFiles(task.id);
  return task;
}

async function inspectInputSources(inputPaths: string[]): Promise<InputInspection> {
  const normalizedPaths = await expandInputPaths(inputPaths);
  const extensions = new Set(
    normalizedPaths
      .map((filePath) => path.extname(filePath).replace(".", "").trim().toLowerCase())
      .filter(Boolean)
  );

  let label = "未识别";
  if (extensions.size === 1) {
    label = [...extensions][0].toUpperCase();
  } else if (extensions.size > 1) {
    label = "多格式";
  }

  return {
    label,
    fileCount: normalizedPaths.length,
    normalizedPaths
  };
}

async function createTaskOutputDir(outputRoot: string): Promise<string> {
  const taskDir = path.join(outputRoot, `task_${formatDate(new Date())}`);
  await appContext?.logStore.cleanupExpiredLogs();
  await mkdir(taskDir, { recursive: true });
  return taskDir;
}

function formatDate(date: Date): string {
  const parts = [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
    String(date.getHours()).padStart(2, "0"),
    String(date.getMinutes()).padStart(2, "0"),
    String(date.getSeconds()).padStart(2, "0")
  ];
  return `${parts[0]}${parts[1]}${parts[2]}_${parts[3]}${parts[4]}${parts[5]}`;
}

async function expandInputPaths(inputPaths: string[]): Promise<string[]> {
  const files = new Set<string>();
  for (const inputPath of inputPaths) {
    await collectFilesRecursive(inputPath, files);
  }
  return [...files];
}

async function collectFilesRecursive(targetPath: string, files: Set<string>): Promise<void> {
  const info = await stat(targetPath);
  if (info.isFile()) {
    files.add(targetPath);
    return;
  }

  if (!info.isDirectory()) {
    return;
  }

  const entries = await readdir(targetPath, { withFileTypes: true });
  for (const entry of entries) {
    await collectFilesRecursive(path.join(targetPath, entry.name), files);
  }
}
