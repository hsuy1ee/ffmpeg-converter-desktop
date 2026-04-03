import path from "node:path";

import { CommandPlan } from "./command.types.js";
import { ProbeInfo } from "../media/probe.types.js";
import { AppError } from "../shared/errors.js";
import { AudioParams, TaskFile, TaskParams, VideoParams } from "../tasks/task.types.js";

export interface CommandBuilderOptions {
  ffmpegExe: string;
}

export class CommandBuilder {
  constructor(private readonly options: CommandBuilderOptions) {}

  build(taskFile: TaskFile, params: TaskParams): CommandPlan {
    const outputPath = taskFile.outputPath;
    const inputPath = taskFile.inputPath;
    const ext = path.extname(outputPath).toLowerCase();

    if (!ext) {
      throw new AppError("COMMAND_BUILD_FAILED", "Output file extension is required.", {
        outputPath
      });
    }

    if (ext === ".mp4" && taskFile.probeInfo?.container === "matroska,webm") {
      return this.buildMp4RemuxWithFallback(inputPath, outputPath, params, taskFile.probeInfo);
    }

    return this.buildStandardTranscode(inputPath, outputPath, params);
  }

  private buildStandardTranscode(inputPath: string, outputPath: string, params: TaskParams): CommandPlan {
    const args = ["-y", "-i", inputPath, ...this.buildCodecArgs(params), outputPath];
    return {
      executable: this.options.ffmpegExe,
      args,
      preview: this.toPreview(args),
      strategy: "transcode"
    };
  }

  private buildMp4RemuxWithFallback(
    inputPath: string,
    outputPath: string,
    params: TaskParams,
    probeInfo?: ProbeInfo
  ): CommandPlan {
    const remuxArgs = ["-y", "-i", inputPath, "-c", "copy", outputPath];
    const fallbackArgs = ["-y", "-i", inputPath, ...this.buildCodecArgs(params, probeInfo, true), outputPath];

    return {
      executable: this.options.ffmpegExe,
      args: remuxArgs,
      preview: this.toPreview(remuxArgs),
      strategy: "remux",
      fallbackPlan: {
        executable: this.options.ffmpegExe,
        args: fallbackArgs,
        preview: this.toPreview(fallbackArgs),
        strategy: "transcode"
      }
    };
  }

  private buildCodecArgs(params: TaskParams, probeInfo?: ProbeInfo, forceMp4Fallback = false): string[] {
    if (params.kind === "audio") {
      return this.buildAudioArgs(params.audio);
    }

    if (params.kind === "video") {
      return this.buildVideoArgs(params.video, probeInfo, forceMp4Fallback);
    }

    throw new AppError("COMMAND_BUILD_FAILED", "Unsupported task params kind.", {
      kind: (params as { kind?: string }).kind
    });
  }

  private buildAudioArgs(audio: AudioParams): string[] {
    const args: string[] = [];

    if (audio.codec) args.push("-c:a", audio.codec);
    if (audio.bitrateKbps) args.push("-b:a", `${audio.bitrateKbps}k`);
    if (audio.sampleRateHz) args.push("-ar", `${audio.sampleRateHz}`);
    if (audio.channels) args.push("-ac", `${audio.channels}`);

    return args;
  }

  private buildVideoArgs(video: VideoParams, probeInfo?: ProbeInfo, forceMp4Fallback = false): string[] {
    const args: string[] = [];
    const videoCodec = forceMp4Fallback ? "libx264" : video.videoCodec;

    if (videoCodec) args.push("-c:v", videoCodec);
    if (video.crf !== undefined) args.push("-crf", `${video.crf}`);
    if (video.frameRate) args.push("-r", `${video.frameRate}`);
    if (video.width && video.height) args.push("-s", `${video.width}x${video.height}`);
    if (forceMp4Fallback) {
      args.push("-c:a", "aac");
    } else if (video.audioCodec) {
      args.push("-c:a", video.audioCodec);
    }
    if (video.audioBitrateKbps) args.push("-b:a", `${video.audioBitrateKbps}k`);

    if (forceMp4Fallback && probeInfo?.videoCodec && probeInfo.videoCodec !== "h264") {
      args.push("-pix_fmt", "yuv420p");
    }

    return args;
  }

  private toPreview(args: string[]): string {
    return `"${this.options.ffmpegExe}" ${args.map((arg) => quoteArg(arg)).join(" ")}`;
  }
}

function quoteArg(value: string): string {
  return /\s/.test(value) ? `"${value}"` : value;
}
