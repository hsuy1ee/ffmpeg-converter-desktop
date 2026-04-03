export interface ParsedCliArgs {
  command: string;
  options: Record<string, string>;
  positionals: string[];
}
