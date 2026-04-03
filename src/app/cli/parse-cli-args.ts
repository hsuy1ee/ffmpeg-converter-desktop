import { ParsedCliArgs } from "./cli-types.js";

export function parseCliArgs(argv: string[]): ParsedCliArgs {
  const [command = "help", ...rest] = argv;
  const options: Record<string, string> = {};
  const positionals: string[] = [];

  for (let index = 0; index < rest.length; index += 1) {
    const token = rest[index];
    if (token.startsWith("--")) {
      const key = token.slice(2);
      const next = rest[index + 1];
      if (!next || next.startsWith("--")) {
        options[key] = "true";
        continue;
      }
      options[key] = next;
      index += 1;
      continue;
    }

    positionals.push(token);
  }

  return { command, options, positionals };
}
