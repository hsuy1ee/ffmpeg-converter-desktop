import type { Preset } from "../../core/presets/preset.types.js";
import type { CreateTaskInput, Task } from "../../core/tasks/task.types.js";
import type { TaskEvent } from "../../core/tasks/task-events.js";

export interface DoctorSnapshot {
  rootDir: string;
  ffmpegPath: string;
  ffprobePath: string;
  fontPath: string;
  ffmpegReady: boolean;
  ffprobeReady: boolean;
  fontReady: boolean;
  ffmpegVersion: string;
  ffprobeVersion: string;
  defaultConcurrency: number;
}

export interface InputInspection {
  label: string;
  fileCount: number;
  normalizedPaths: string[];
}

export interface DesktopCreateTaskInput
  extends Omit<CreateTaskInput, "outputDir"> {
  outputDir?: string;
}

export interface DesktopApi {
  getDoctorSnapshot(): Promise<DoctorSnapshot>;
  getHeroText(): Promise<string>;
  listPresets(): Promise<Preset[]>;
  pickFiles(): Promise<string[]>;
  pickFolder(): Promise<string | null>;
  inspectInputSources(inputPaths: string[]): Promise<InputInspection>;
  createTask(input: DesktopCreateTaskInput): Promise<Task>;
  listTasks(): Promise<Task[]>;
  runTask(taskId: string): Promise<Task>;
  cancelTask(taskId: string): Promise<void>;
  retryFailedFiles(taskId: string): Promise<Task>;
  onTaskEvent(listener: (event: TaskEvent) => void): () => void;
}

declare global {
  interface Window {
    desktopApi: DesktopApi;
  }
}
