import { ProbeResult } from "./probe.types.js";

export interface ProbeService {
  probeFile(inputPath: string): Promise<ProbeResult>;
  getVersion(): Promise<string>;
}
