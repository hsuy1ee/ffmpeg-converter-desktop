import { copyFile, mkdir, readdir, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(scriptDir, "..");

const copyJobs = [
  {
    from: path.join(projectRoot, "src", "desktop", "preload.cjs"),
    to: path.join(projectRoot, "dist", "desktop", "preload.cjs")
  },
  {
    from: path.join(projectRoot, "src", "desktop", "renderer"),
    to: path.join(projectRoot, "dist", "desktop", "renderer")
  }
];

await Promise.all(copyJobs.map(({ from, to }) => copyRecursive(from, to)));

async function copyRecursive(fromPath, toPath) {
  const info = await stat(fromPath);

  if (info.isDirectory()) {
    await mkdir(toPath, { recursive: true });
    const entries = await readdir(fromPath, { withFileTypes: true });
    await Promise.all(
      entries.map((entry) =>
        copyRecursive(path.join(fromPath, entry.name), path.join(toPath, entry.name))
      )
    );
    return;
  }

  await mkdir(path.dirname(toPath), { recursive: true });
  await copyFile(fromPath, toPath);
}
