import path from "node:path";

import { CommandBuilder } from "../commands/command-builder.js";
import { ProbeService } from "../media/probe-service.js";
import { TaskLog } from "../logs/log.types.js";
import { AppError } from "../shared/errors.js";
import { CreateTaskInput, OutputFormat, Task, TaskFile, TaskStatus } from "./task.types.js";
import { TaskEventBus } from "./task-events.js";
import { FfmpegService } from "../../services/ffmpeg/ffmpeg-service.js";
import { JsonLogStore } from "../../services/storage/json-log-store.js";
import { PresetStore } from "../../services/storage/preset-store.js";

export interface TaskManagerDependencies {
  ffmpegService: FfmpegService;
  ffprobeService: ProbeService;
  logStore: JsonLogStore;
  presetStore: PresetStore;
  defaultConcurrency: number;
}

export class TaskManager {
  private readonly tasks = new Map<string, Task>();
  private readonly commandBuilder: CommandBuilder;
  private readonly cancellationTokens = new Map<string, AbortController>();
  readonly events = new TaskEventBus();

  constructor(private readonly deps: TaskManagerDependencies) {
    this.commandBuilder = new CommandBuilder({
      ffmpegExe: this.deps.ffmpegService.ffmpegExe
    });
  }

  createTask(input: CreateTaskInput): Task {
    const concurrency = Math.max(1, Math.min(input.concurrency ?? this.deps.defaultConcurrency, 3));
    const taskId = createId("task");
    const createdAt = new Date().toISOString();
    const files = input.inputPaths.map((inputPath, index) =>
      createTaskFile({
        inputPath,
        outputDir: input.outputDir,
        outputFormat: input.outputFormat,
        suffix: "_converted",
        index
      })
    );

    const task: Task = {
      id: taskId,
      name: input.name,
      outputFormat: input.outputFormat,
      outputDir: input.outputDir,
      status: "pending",
      concurrency,
      params: input.params,
      files,
      createdAt,
      presetId: input.presetId,
      summary: emptySummary(files.length)
    };

    this.tasks.set(task.id, task);
    return task;
  }

  listTasks(): Task[] {
    return [...this.tasks.values()];
  }

  getTask(taskId: string): Task | undefined {
    return this.tasks.get(taskId);
  }

  cancelTask(taskId: string): void {
    const controller = this.cancellationTokens.get(taskId);
    if (controller) controller.abort();
  }

  async probeTaskFiles(taskId: string): Promise<Task> {
    const task = this.requireTask(taskId);

    await Promise.all(
      task.files.map(async (file) => {
        file.status = "probing";
        const result = await this.deps.ffprobeService.probeFile(file.inputPath);
        if (result.error || !result.probeInfo) {
          file.status = "skipped";
          file.error = result.error ?? "Probe returned no media info.";
          this.emitFile(task.id, file);
          return;
        }

        file.probeInfo = result.probeInfo;
        file.status = "ready";
        file.commandPreview = this.commandBuilder.build(file, task.params).preview;
        this.emitFile(task.id, file);
      })
    );

    task.summary = summarize(task.files);
    this.emitTask(task);
    return task;
  }

  async runTask(taskId: string): Promise<Task> {
    const task = this.requireTask(taskId);

    if (task.status === "running") {
      throw new AppError("INVALID_TASK", "Task is already running.", { taskId });
    }

    task.status = "running";
    task.startedAt = new Date().toISOString();
    const controller = new AbortController();
    this.cancellationTokens.set(taskId, controller);
    this.emitTask(task);

    const readyFiles = task.files.filter((file) => file.status === "ready");
    await runWithConcurrency(task.concurrency, readyFiles, async (file) => {
      if (controller.signal.aborted) {
        file.status = "cancelled";
        file.finishedAt = new Date().toISOString();
        this.emitFile(task.id, file);
        return;
      }

      file.status = "running";
      file.startedAt = new Date().toISOString();
      this.emitFile(task.id, file);
      try {
        const plan = this.commandBuilder.build(file, task.params);
        file.commandPreview = plan.preview;
        await this.deps.ffmpegService.executePlan(plan, {
          signal: controller.signal,
          onProgress: (seconds) => {
            const duration = file.probeInfo?.durationSeconds;
            file.progress = duration && duration > 0 ? Math.min(99, Math.round((seconds / duration) * 100)) : 0;
            this.emitFile(task.id, file);
          }
        });
        file.status = "completed";
        file.progress = 100;
        file.finishedAt = new Date().toISOString();
        this.emitFile(task.id, file);
      } catch (error) {
        file.status = controller.signal.aborted ? "cancelled" : "failed";
        file.error = error instanceof Error ? error.message : String(error);
        file.finishedAt = new Date().toISOString();
        this.emitFile(task.id, file);
      }
    });

    task.summary = summarize(task.files);
    task.finishedAt = new Date().toISOString();
    task.status = resolveTaskStatus(task.files, controller.signal.aborted);

    await this.deps.logStore.writeTaskLog(toTaskLog(task));
    this.cancellationTokens.delete(taskId);
    this.emitTask(task);
    return task;
  }

  async retryFailedFiles(taskId: string): Promise<Task> {
    const task = this.requireTask(taskId);
    task.files.forEach((file) => {
      if (file.status === "failed") {
        file.status = "ready";
        file.error = undefined;
        file.progress = 0;
        file.startedAt = undefined;
        file.finishedAt = undefined;
      }
    });
    task.status = "pending";
    task.finishedAt = undefined;
    task.summary = summarize(task.files);
    this.emitTask(task);
    return this.runTask(taskId);
  }

  private requireTask(taskId: string): Task {
    const task = this.tasks.get(taskId);
    if (!task) {
      throw new AppError("INVALID_TASK", "Task not found.", { taskId });
    }
    return task;
  }

  private emitTask(task: Task): void {
    this.events.emit({
      type: "task-updated",
      task: structuredClone(task)
    });
  }

  private emitFile(taskId: string, file: TaskFile): void {
    this.events.emit({
      type: "file-updated",
      taskId,
      file: structuredClone(file)
    });
  }
}

function createTaskFile(input: {
  inputPath: string;
  outputDir: string;
  outputFormat: OutputFormat;
  suffix: string;
  index: number;
}): TaskFile {
  const parsed = path.parse(input.inputPath);
  const outputPath = path.join(input.outputDir, `${parsed.name}${input.suffix}.${input.outputFormat}`);

  return {
    id: createId(`file${input.index}`),
    inputPath: input.inputPath,
    outputPath,
    status: "pending",
    progress: 0
  };
}

function createId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function emptySummary(total: number) {
  return {
    total,
    completed: 0,
    failed: 0,
    skipped: 0,
    cancelled: 0
  };
}

function summarize(files: TaskFile[]) {
  return files.reduce(
    (summary, file) => {
      if (file.status === "completed") summary.completed += 1;
      if (file.status === "failed") summary.failed += 1;
      if (file.status === "skipped") summary.skipped += 1;
      if (file.status === "cancelled") summary.cancelled += 1;
      return summary;
    },
    emptySummary(files.length)
  );
}

function resolveTaskStatus(files: TaskFile[], wasCancelled: boolean): TaskStatus {
  if (wasCancelled) return "cancelled";
  if (files.some((file) => file.status === "failed")) return "failed";
  if (files.some((file) => file.status === "completed")) return "completed";
  return "cancelled";
}

function toTaskLog(task: Task): TaskLog {
  return {
    taskId: task.id,
    taskName: task.name,
    status: task.status,
    params: task.params,
    createdAt: task.createdAt,
    startedAt: task.startedAt,
    finishedAt: task.finishedAt,
    files: task.files.map((file) => ({
      fileId: file.id,
      inputPath: file.inputPath,
      outputPath: file.outputPath,
      status: file.status,
      startedAt: file.startedAt,
      finishedAt: file.finishedAt,
      probeInfo: file.probeInfo,
      commandPreview: file.commandPreview,
      error: file.error
    }))
  };
}

async function runWithConcurrency<T>(
  concurrency: number,
  items: T[],
  worker: (item: T) => Promise<void>
): Promise<void> {
  let index = 0;

  const runners = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (index < items.length) {
      const current = items[index];
      index += 1;
      await worker(current);
    }
  });

  await Promise.all(runners);
}
