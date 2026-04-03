import { readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

import { TaskLog } from "../../core/logs/log.types.js";

export class JsonLogStore {
  constructor(
    private readonly logsDir: string,
    private readonly retentionDays: number
  ) {}

  async writeTaskLog(taskLog: TaskLog): Promise<string> {
    const fileName = `${taskLog.taskId}.json`;
    const filePath = path.join(this.logsDir, fileName);
    await writeFile(filePath, JSON.stringify(taskLog, null, 2), "utf8");
    return filePath;
  }

  async cleanupExpiredLogs(now = new Date()): Promise<void> {
    const entries = await readdir(this.logsDir, { withFileTypes: true });
    const cutoff = now.getTime() - this.retentionDays * 24 * 60 * 60 * 1000;

    await Promise.all(
      entries
        .filter((entry) => entry.isFile() && entry.name.endsWith(".json"))
        .map(async (entry) => {
          const filePath = path.join(this.logsDir, entry.name);
          const content = await readFile(filePath, "utf8").catch(() => "");
          if (!content) return;

          try {
            const parsed = JSON.parse(content) as Partial<TaskLog>;
            const createdAt = parsed.createdAt ? new Date(parsed.createdAt).getTime() : undefined;
            if (createdAt !== undefined && createdAt < cutoff) {
              await rm(filePath, { force: true });
            }
          } catch {
            // Keep malformed logs for manual inspection.
          }
        })
    );
  }
}
