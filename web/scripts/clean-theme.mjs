// Removes the previous build of the default theme, but keeps its theme.json.
import { readdirSync, rmSync } from "node:fs";
import { join } from "node:path";

const folder = join(import.meta.dirname, "..", "..", "themes", "default");

for (const entry of readdirSync(folder)) {
  if (entry !== "theme.json")
    rmSync(join(folder, entry), { recursive: true, force: true });
}
