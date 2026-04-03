import { ProbeInfo } from "../media/probe.types.js";

export type OutputFormat = "mp3" | "wav" | "mp4";

export type TaskStatus = "pending" | "running" | "completed" | "failed" | "cancelled";
export type TaskFileStatus =
  | "pending"
  | "probing"
  | "ready"
  | "running"
  | "completed"
  | "failed"
  | "skipped"
  | "cancelled";

export interface AudioParams {
  codec?: string;
  bitrateKbps?: number;
  sampleRateHz?: number;
  channels?: number;
}

export interface VideoParams {
  videoCodec?: string;
  width?: number;
  height?: number;
  frameRate?: number;
  crf?: number;
  audioCodec?: string;
  audioBitrateKbps?: number;
}

export type TaskParams =
  | {
      kind: "audio";
      audio: AudioParams;
    }
  | {
      kind: "video";
      video: VideoParams;
    };

export interface TaskFile {
  id: string;
  inputPath: string;
  outputPath: string;
  status: TaskFileStatus;
  progress: number;
  startedAt?: string;
  finishedAt?: string;
  probeInfo?: ProbeInfo;
  commandPreview?: string;
  error?: string;
}

export interface TaskSummary {
  total: number;
  completed: number;
  failed: number;
  skipped: number;
  cancelled: number;
}

export interface Task {
  id: string;
  name: string;
  outputFormat: OutputFormat;
  outputDir: string;
  status: TaskStatus;
  concurrency: number;
  params: TaskParams;
  files: TaskFile[];
  createdAt: string;
  startedAt?: string;
  finishedAt?: string;
  presetId?: string;
  summary: TaskSummary;
}

export interface CreateTaskInput {
  name: string;
  outputFormat: OutputFormat;
  outputDir: string;
  params: TaskParams;
  inputPaths: string[];
  concurrency?: number;
  presetId?: string;
}
