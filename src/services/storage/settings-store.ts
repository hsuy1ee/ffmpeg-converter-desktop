import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export type ThemeMode = "system" | "light" | "dark";
export type ResolvedTheme = "light" | "dark";

export interface AppSettings {
  themeMode: ThemeMode;
  outputRootDir?: string;
}

const DEFAULT_SETTINGS: AppSettings = {
  themeMode: "system",
  outputRootDir: undefined
};

export class SettingsStore {
  constructor(private readonly settingsFile: string) {}

  async read(): Promise<AppSettings> {
    try {
      const content = await readFile(this.settingsFile, "utf8");
      const parsed = JSON.parse(content) as Partial<AppSettings>;
      return {
        themeMode: normalizeThemeMode(parsed.themeMode),
        outputRootDir: normalizeOutputRootDir(parsed.outputRootDir)
      };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  async write(settings: AppSettings): Promise<void> {
    await mkdir(path.dirname(this.settingsFile), { recursive: true });
    await writeFile(this.settingsFile, JSON.stringify(settings, null, 2), "utf8");
  }
}

function normalizeThemeMode(input: unknown): ThemeMode {
  if (input === "light" || input === "dark" || input === "system") {
    return input;
  }

  return DEFAULT_SETTINGS.themeMode;
}

function normalizeOutputRootDir(input: unknown): string | undefined {
  if (typeof input !== "string") {
    return DEFAULT_SETTINGS.outputRootDir;
  }

  const normalized = input.trim();
  return normalized ? normalized : DEFAULT_SETTINGS.outputRootDir;
}
