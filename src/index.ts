import { createAppContext } from "./app/bootstrap/app-context.js";
import { runCliCommand } from "./app/cli/run-cli-command.js";
import { runDoctor } from "./app/bootstrap/doctor.js";

async function main(): Promise<void> {
  const context = await createAppContext(process.cwd());
  const command = process.argv[2] ?? "doctor";

  switch (command) {
    case "doctor":
      await runDoctor(context);
      break;
    default:
      await runCliCommand(context, process.argv.slice(2));
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.stack ?? error.message : String(error);
  console.error(message);
  process.exitCode = 1;
});
