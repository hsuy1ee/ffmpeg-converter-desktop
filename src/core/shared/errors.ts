export type AppErrorCode =
  | "DEPENDENCY_MISSING"
  | "INVALID_TASK"
  | "PROBE_FAILED"
  | "COMMAND_BUILD_FAILED"
  | "EXECUTION_FAILED"
  | "TASK_CANCELLED";

export class AppError extends Error {
  constructor(
    public readonly code: AppErrorCode,
    message: string,
    public readonly details?: Record<string, unknown>
  ) {
    super(message);
    this.name = "AppError";
  }
}
