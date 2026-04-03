import { TaskParams } from "../tasks/task.types.js";

export interface Preset {
  id: string;
  name: string;
  scope: "audio" | "video" | "mixed";
  isBuiltIn: boolean;
  params: TaskParams;
}
