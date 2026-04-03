import { spawn } from "node:child_process";

import { ProbeService } from "../../core/media/probe-service.js";
import { ProbeInfo, ProbeResult } from "../../core/media/probe.types.js";
import { FfmpegConfig } from "../ffmpeg/ffmpeg-service.js";

interface FfprobeJson {
  format?: {
    format_name?: string;
    duration?: string;
    bit_rate?: string;
  };
  streams?: Array<{
    codec_type?: string;
    codec_name?: string;
    sample_rate?: string;
    channels?: number;
    width?: number;
    height?: number;
    avg_frame_rate?: string;
    bit_rate?: string;
  }>;
}

export class FfprobeService implements ProbeService {
  constructor(private readonly config: FfmpegConfig) {}

  async getVersion(): Promise<string> {
    const result = await this.runProcess(["-version"]);
    return result.stdout.split(/\r?\n/)[0] ?? "unknown";
  }

  async probeFile(inputPath: string): Promise<ProbeResult> {
    try {
      const result = await this.runProcess([
        "-v",
        "quiet",
        "-print_format",
        "json",
        "-show_format",
        "-show_streams",
        inputPath
      ]);
      const json = JSON.parse(result.stdout) as FfprobeJson;
      return {
        inputPath,
        probeInfo: parseProbeInfo(json)
      };
    } catch (error) {
      return {
        inputPath,
        error: error instanceof Error ? error.message : String(error)
      };
    }
  }

  private runProcess(args: string[]): Promise<{ stdout: string; stderr: string }> {
    return new Promise((resolve, reject) => {
      const child = spawn(this.config.ffprobeExe, args, {
        windowsHide: true
      });

      let stdout = "";
      let stderr = "";

      child.stdout.on("data", (chunk) => {
        stdout += String(chunk);
      });

      child.stderr.on("data", (chunk) => {
        stderr += String(chunk);
      });

      child.on("error", reject);
      child.on("close", (code) => {
        if (code === 0) {
          resolve({ stdout, stderr });
          return;
        }
        reject(new Error(stderr || `FFprobe exited with code ${code ?? "unknown"}.`));
      });
    });
  }
}

function parseProbeInfo(payload: FfprobeJson): ProbeInfo {
  const videoStream = payload.streams?.find((stream) => stream.codec_type === "video");
  const audioStream = payload.streams?.find((stream) => stream.codec_type === "audio");
  const mediaType = videoStream ? "video" : audioStream ? "audio" : "unknown";

  return {
    mediaType,
    container: payload.format?.format_name,
    durationSeconds: parseNumber(payload.format?.duration),
    videoCodec: videoStream?.codec_name,
    audioCodec: audioStream?.codec_name,
    bitrate: parseNumber(payload.format?.bit_rate) ?? parseNumber(videoStream?.bit_rate),
    sampleRate: parseNumber(audioStream?.sample_rate),
    channels: audioStream?.channels,
    width: videoStream?.width,
    height: videoStream?.height,
    frameRate: parseFrameRate(videoStream?.avg_frame_rate)
  };
}

function parseNumber(value?: string): number | undefined {
  if (!value) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function parseFrameRate(value?: string): number | undefined {
  if (!value || value === "0/0") return undefined;
  const [num, den] = value.split("/").map(Number);
  if (!Number.isFinite(num) || !Number.isFinite(den) || den === 0) return undefined;
  return Number((num / den).toFixed(3));
}
