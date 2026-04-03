import { ProbeInfo } from "../media/probe.types.js";
import { TaskFileStatus, TaskStatus, TaskParams } from "../tasks/task.types.js";

export interface TaskFileLog {
  fileId: string;
  inputPath: string;
  outputPath: string;
  status: TaskFileStatus;
  startedAt?: string;
  finishedAt?: string;
  probeInfo?: ProbeInfo;
  commandPreview?: string;
  error?: string;
}

export interface TaskLog {
  taskId: string;
  taskName: string;
  status: TaskStatus;
  params: TaskParams;
  createdAt: string;
  startedAt?: string;
  finishedAt?: string;
  files: TaskFileLog[];
}
