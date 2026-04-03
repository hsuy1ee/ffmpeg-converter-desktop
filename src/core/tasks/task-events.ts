import { EventEmitter } from "node:events";

import { Task, TaskFile } from "./task.types.js";

export type TaskEvent =
  | {
      type: "task-updated";
      task: Task;
    }
  | {
      type: "file-updated";
      taskId: string;
      file: TaskFile;
    };

export class TaskEventBus {
  private readonly emitter = new EventEmitter();

  emit(event: TaskEvent): void {
    this.emitter.emit("task-event", event);
  }

  subscribe(listener: (event: TaskEvent) => void): () => void {
    this.emitter.on("task-event", listener);
    return () => {
      this.emitter.off("task-event", listener);
    };
  }
}
