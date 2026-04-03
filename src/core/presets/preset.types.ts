import { TaskParams, OutputFormat } from "../tasks/task.types.js";

export interface Preset {
  id: string;
  name: string;
  scope: "audio" | "video" | "mixed";
  targetFormat: OutputFormat;
  isBuiltIn: boolean;
  params: TaskParams;
}
