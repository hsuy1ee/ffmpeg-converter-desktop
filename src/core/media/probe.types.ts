export type MediaType = "audio" | "video" | "unknown";

export interface ProbeInfo {
  mediaType: MediaType;
  container?: string;
  durationSeconds?: number;
  videoCodec?: string;
  audioCodec?: string;
  bitrate?: number;
  sampleRate?: number;
  channels?: number;
  width?: number;
  height?: number;
  frameRate?: number;
}

export interface ProbeResult {
  inputPath: string;
  probeInfo?: ProbeInfo;
  error?: string;
}
