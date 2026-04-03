import { mkdir, readFile, readdir, stat } from "node:fs/promises";
import path from "node:path";

import { AppContext } from "../bootstrap/app-context.js";
import { CreateTaskInput, OutputFormat, TaskParams } from "../../core/tasks/task.types.js";
import { TaskLog } from "../../core/logs/log.types.js";
import { parseCliArgs } from "./parse-cli-args.js";

export async function runCliCommand(context: AppContext, argv: string[]): Promise<void> {
  const parsed = parseCliArgs(argv);

  switch (parsed.command) {
    case "help":
      printHelp();
      return;
    case "probe":
      await runProbeCommand(context, parsed.positionals);
      return;
    case "presets":
      await runPresetsCommand(context);
      return;
    case "convert":
      await runConvertCommand(context, parsed.options);
      return;
    case "retry-log":
      await runRetryLogCommand(context, parsed.positionals, parsed.options);
      return;
    default:
      console.log(`Unknown command: ${parsed.command}`);
      printHelp();
      process.exitCode = 1;
  }
}

async function runProbeCommand(context: AppContext, positionals: string[]): Promise<void> {
  const inputPath = positionals[0];
  if (!inputPath) {
    throw new Error("Usage: probe <file-path>");
  }

  const result = await context.ffprobeService.probeFile(resolvePath(inputPath));
  console.log(JSON.stringify(result, null, 2));
}

async function runPresetsCommand(context: AppContext): Promise<void> {
  const presets = await context.presetStore.list();
  console.log(JSON.stringify(presets, null, 2));
}

async function runConvertCommand(
  context: AppContext,
  options: Record<string, string>
): Promise<void> {
  const outputFormat = requireOutputFormat(options.format);
  const inputPaths = await collectInputPaths(options.input, options.dir, options.recursive === "true");
  if (inputPaths.length === 0) {
    throw new Error("No input files found. Use --input or --dir.");
  }

  const outputDir = await createTaskOutputDir(context.runtimePaths.outputDir);
  const params = await resolveTaskParams(context, outputFormat, options);
  const taskInput: CreateTaskInput = {
    name: options.name ?? `convert-to-${outputFormat}`,
    outputFormat,
    outputDir,
    params,
    inputPaths,
    concurrency: parsePositiveInteger(options.concurrency) ?? context.config.tasks.defaultConcurrency,
    presetId: options.preset
  };

  const task = context.taskManager.createTask(taskInput);
  const unsubscribe = subscribeToTaskEvents(context, task.id);
  const cleanupSignal = registerCancelSignal(context, task.id);
  await context.taskManager.probeTaskFiles(task.id);

  console.log(`Created task: ${task.id}`);
  console.log(`Output dir: ${task.outputDir}`);
  console.log(`Files: ${task.files.length}`);

  task.files.forEach((file) => {
    console.log(`[probe] ${file.status} ${file.inputPath}`);
    if (file.commandPreview) {
      console.log(`  preview: ${file.commandPreview}`);
    }
    if (file.error) {
      console.log(`  error: ${file.error}`);
    }
  });

  try {
    const result = await context.taskManager.runTask(task.id);
    console.log(`Task finished with status: ${result.status}`);
    console.log(JSON.stringify(result.summary, null, 2));
  } finally {
    cleanupSignal();
    unsubscribe();
  }
}

async function runRetryLogCommand(
  context: AppContext,
  positionals: string[],
  options: Record<string, string>
): Promise<void> {
  const logPath = positionals[0];
  if (!logPath) {
    throw new Error("Usage: retry-log <task-log.json> [--concurrency <1-3>]");
  }

  const content = await readFile(resolvePath(logPath), "utf8");
  const log = JSON.parse(content) as TaskLog;
  const failedFiles = log.files.filter((file) => file.status === "failed").map((file) => file.inputPath);
  if (failedFiles.length === 0) {
    throw new Error("No failed files found in the specified log.");
  }

  const outputFormat = inferOutputFormat(log.files[0]?.outputPath);
  const outputDir = await createTaskOutputDir(context.runtimePaths.outputDir);
  const task = context.taskManager.createTask({
    name: `${log.taskName}-retry`,
    outputFormat,
    outputDir,
    params: log.params,
    inputPaths: failedFiles,
    concurrency: parsePositiveInteger(options.concurrency) ?? context.config.tasks.defaultConcurrency
  });

  const unsubscribe = subscribeToTaskEvents(context, task.id);
  const cleanupSignal = registerCancelSignal(context, task.id);
  await context.taskManager.probeTaskFiles(task.id);

  try {
    const result = await context.taskManager.runTask(task.id);
    console.log(`Retry task finished with status: ${result.status}`);
    console.log(JSON.stringify(result.summary, null, 2));
  } finally {
    cleanupSignal();
    unsubscribe();
  }
}

function printHelp(): void {
  console.log("Available commands:");
  console.log("  doctor");
  console.log("  help");
  console.log("  presets");
  console.log("  probe <file-path>");
  console.log("  convert --input <fileOrFiles> --format <mp3|wav|mp4> [--preset <id>] [--dir <folder>]");
  console.log("  convert --dir <folder> --format <mp3|wav|mp4> [--preset <id>]");
  console.log("  retry-log <task-log.json> [--concurrency <1-3>]");
  console.log("Optional convert args:");
  console.log("  --name <taskName>");
  console.log("  --concurrency <1-3>");
  console.log("  --recursive");
  console.log("  --audio-codec <codec>");
  console.log("  --audio-bitrate <kbps>");
  console.log("  --sample-rate <hz>");
  console.log("  --channels <n>");
  console.log("  --video-codec <codec>");
  console.log("  --width <px> --height <px>");
  console.log("  --frame-rate <fps>");
  console.log("  --crf <n>");
}

async function collectInputPaths(inputOption?: string, dirOption?: string, recursive = false): Promise<string[]> {
  const files = new Set<string>();

  if (inputOption) {
    inputOption
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean)
      .forEach((value) => files.add(resolvePath(value)));
  }

  if (dirOption) {
    const dirPath = resolvePath(dirOption);
    await collectDirectoryFiles(dirPath, files, recursive);
  }

  const resolved = [...files];
  const existing = await Promise.all(
    resolved.map(async (filePath) => {
      try {
        return (await stat(filePath)).isFile() ? filePath : undefined;
      } catch {
        return undefined;
      }
    })
  );
  return existing.filter((value): value is string => Boolean(value));
}

async function collectDirectoryFiles(dirPath: string, files: Set<string>, recursive: boolean): Promise<void> {
  const entries = await readdir(dirPath, { withFileTypes: true });
  for (const entry of entries) {
    const entryPath = path.join(dirPath, entry.name);
    if (entry.isFile()) {
      files.add(entryPath);
      continue;
    }
    if (recursive && entry.isDirectory()) {
      await collectDirectoryFiles(entryPath, files, recursive);
    }
  }
}

async function createTaskOutputDir(outputRoot: string): Promise<string> {
  const taskDir = path.join(outputRoot, `task_${formatDate(new Date())}`);
  await mkdir(taskDir, { recursive: true });
  return taskDir;
}

async function resolveTaskParams(
  context: AppContext,
  outputFormat: OutputFormat,
  options: Record<string, string>
): Promise<TaskParams> {
  if (options.preset) {
    const preset = (await context.presetStore.list()).find((item) => item.id === options.preset);
    if (!preset) {
      throw new Error(`Preset not found: ${options.preset}`);
    }
    return preset.params;
  }

  if (outputFormat === "mp3" || outputFormat === "wav") {
    return {
      kind: "audio",
      audio: {
        codec: options["audio-codec"],
        bitrateKbps: parsePositiveInteger(options["audio-bitrate"]),
        sampleRateHz: parsePositiveInteger(options["sample-rate"]),
        channels: parsePositiveInteger(options.channels)
      }
    };
  }

  return {
    kind: "video",
    video: {
      videoCodec: options["video-codec"],
      width: parsePositiveInteger(options.width),
      height: parsePositiveInteger(options.height),
      frameRate: parseDecimal(options["frame-rate"]),
      crf: parsePositiveInteger(options.crf),
      audioCodec: options["audio-codec"],
      audioBitrateKbps: parsePositiveInteger(options["audio-bitrate"])
    }
  };
}

function requireOutputFormat(value?: string): OutputFormat {
  if (value === "mp3" || value === "wav" || value === "mp4") return value;
  throw new Error("Invalid or missing --format. Use mp3, wav, or mp4.");
}

function inferOutputFormat(outputPath?: string): OutputFormat {
  const ext = path.extname(outputPath ?? "").toLowerCase();
  if (ext === ".mp3") return "mp3";
  if (ext === ".wav") return "wav";
  if (ext === ".mp4") return "mp4";
  throw new Error(`Unsupported output format in log: ${outputPath ?? "unknown"}`);
}

function parsePositiveInteger(value?: string): number | undefined {
  if (!value) return undefined;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}

function parseDecimal(value?: string): number | undefined {
  if (!value) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}

function resolvePath(value: string): string {
  return path.resolve(process.cwd(), value);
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

function subscribeToTaskEvents(context: AppContext, taskId: string): () => void {
  return context.taskManager.events.subscribe((event) => {
    if (event.type === "file-updated" && event.taskId === taskId) {
      console.log(`[file] ${event.file.status} ${event.file.progress}% ${event.file.inputPath}`);
      if (event.file.error) {
        console.log(`  error: ${event.file.error}`);
      }
    }
    if (event.type === "task-updated" && event.task.id === taskId) {
      console.log(`[task] ${event.task.status}`);
    }
  });
}

function registerCancelSignal(context: AppContext, taskId: string): () => void {
  const handler = () => {
    console.log("SIGINT received, cancelling task...");
    context.taskManager.cancelTask(taskId);
  };
  process.on("SIGINT", handler);
  return () => {
    process.off("SIGINT", handler);
  };
}
