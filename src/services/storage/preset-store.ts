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
    name: "MP3 高质量",
    scope: "audio",
    targetFormat: "mp3",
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
    id: "builtin-medium-quality-mp3",
    name: "MP3 中质量",
    scope: "audio",
    targetFormat: "mp3",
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
    id: "builtin-low-quality-mp3",
    name: "MP3 低质量",
    scope: "audio",
    targetFormat: "mp3",
    isBuiltIn: true,
    params: {
      kind: "audio",
      audio: {
        codec: "libmp3lame",
        bitrateKbps: 128,
        sampleRateHz: 44100,
        channels: 2
      }
    }
  },
  {
    id: "builtin-wav-standard",
    name: "WAV 标准 44.1kHz",
    scope: "audio",
    targetFormat: "wav",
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
    id: "builtin-wav-broadcast",
    name: "WAV 广播 48kHz",
    scope: "audio",
    targetFormat: "wav",
    isBuiltIn: true,
    params: {
      kind: "audio",
      audio: {
        codec: "pcm_s16le",
        sampleRateHz: 48000,
        channels: 2
      }
    }
  },
  {
    id: "builtin-wav-hires",
    name: "WAV 高采样 96kHz",
    scope: "audio",
    targetFormat: "wav",
    isBuiltIn: true,
    params: {
      kind: "audio",
      audio: {
        codec: "pcm_s16le",
        sampleRateHz: 96000,
        channels: 2
      }
    }
  },
  {
    id: "builtin-mp4-copy-streams",
    name: "MP4 复制音视频流（不重新编码）",
    scope: "video",
    targetFormat: "mp4",
    isBuiltIn: true,
    params: {
      kind: "video",
      video: {
        videoCodec: "copy",
        audioCodec: "copy"
      }
    }
  },
  {
    id: "builtin-mp4-h264-high",
    name: "H.264 MP4 编码（高质量）",
    scope: "video",
    targetFormat: "mp4",
    isBuiltIn: true,
    params: {
      kind: "video",
      video: {
        videoCodec: "libx264",
        crf: 18,
        audioCodec: "aac",
        audioBitrateKbps: 256
      }
    }
  },
  {
    id: "builtin-mp4-h264-medium",
    name: "H.264 MP4 编码（中质量）",
    scope: "video",
    targetFormat: "mp4",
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
    id: "builtin-mp4-h264-low",
    name: "H.264 MP4 编码（低质量）",
    scope: "video",
    targetFormat: "mp4",
    isBuiltIn: true,
    params: {
      kind: "video",
      video: {
        videoCodec: "libx264",
        crf: 28,
        audioCodec: "aac",
        audioBitrateKbps: 128
      }
    }
  }
];
