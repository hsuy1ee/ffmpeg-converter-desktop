import { readFile, writeFile } from "node:fs/promises";

import { Preset } from "../../core/presets/preset.types.js";

export class PresetStore {
  constructor(private readonly filePath: string) {}

  async list(): Promise<Preset[]> {
    const existing = await this.readFile();
    return [...builtInPresets, ...existing];
  }

  async saveUserPreset(preset: Preset): Promise<void> {
    const presets = await this.readFile();
    const next = presets.filter((item) => item.id !== preset.id).concat(preset);
    await writeFile(this.filePath, JSON.stringify(next, null, 2), "utf8");
  }

  async deleteUserPreset(presetId: string): Promise<void> {
    const presets = await this.readFile();
    const next = presets.filter((item) => item.id !== presetId);
    await writeFile(this.filePath, JSON.stringify(next, null, 2), "utf8");
  }

  private async readFile(): Promise<Preset[]> {
    try {
      const content = await readFile(this.filePath, "utf8");
      return JSON.parse(content) as Preset[];
    } catch {
      return [];
    }
  }
}

const builtInPresets: Preset[] = [
  {
    id: "builtin-high-quality-mp3",
    name: "高质量 MP3",
    scope: "audio",
    isBuiltIn: true,
    params: {
      kind: "audio",
      audio: {
        codec: "libmp3lame",
        bitrateKbps: 320,
        sampleRateHz: 44100,
        channels: 2
      }
    }
  },
  {
    id: "builtin-generic-wav",
    name: "通用 WAV",
    scope: "audio",
    isBuiltIn: true,
    params: {
      kind: "audio",
      audio: {
        codec: "pcm_s16le",
        sampleRateHz: 44100,
        channels: 2
      }
    }
  },
  {
    id: "builtin-extract-mp3",
    name: "提取音频为 MP3",
    scope: "mixed",
    isBuiltIn: true,
    params: {
      kind: "audio",
      audio: {
        codec: "libmp3lame",
        bitrateKbps: 192,
        sampleRateHz: 44100,
        channels: 2
      }
    }
  },
  {
    id: "builtin-h264-mp4",
    name: "H.264 MP4 通用兼容",
    scope: "video",
    isBuiltIn: true,
    params: {
      kind: "video",
      video: {
        videoCodec: "libx264",
        crf: 23,
        audioCodec: "aac",
        audioBitrateKbps: 192
      }
    }
  },
  {
    id: "builtin-mkv-mp4-remux",
    name: "MKV 转 MP4 无损封装优先",
    scope: "video",
    isBuiltIn: true,
    params: {
      kind: "video",
      video: {
        videoCodec: "copy",
        audioCodec: "copy"
      }
    }
  }
];
