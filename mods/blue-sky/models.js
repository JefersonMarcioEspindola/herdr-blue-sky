// The models each installed tool offers for the day summary, and which is the lightest.
// The same file is in worklog and blue-sky (a mod only imports from its own folder): keep both alike.

import { exec } from "herdr";

export const CLAUDE = [["haiku", "Haiku"], ["sonnet", "Sonnet"], ["opus", "Opus"], ["fable", "Fable"]];

export const installed = (name) => exec("sh", ["-c", `command -v ${name}`]).then((r) => r.code === 0, () => false);

// `agy models` prints "id<TAB>Name" lines.
export function parseAgy(text) {
  return String(text ?? "").split("\n").map((line) => line.split("\t").map((s) => s.trim())).filter(([id, name]) => id && name);
}

// Antigravity's lightest: Hydrogen (or a Flash) at low effort; never another vendor's model.
export function lightest(list) {
  const ids = list.map(([id]) => id).filter((id) => id.startsWith("gemini"));
  for (const wanted of [/flash-lite/, /hydrogen.*-low$/, /hydrogen/, /flash.*-low$/, /flash/, /-low$/]) {
    const found = ids.find((id) => wanted.test(id));
    if (found) return found;
  }
  return ids[0] ?? null;
}

export async function agyModels() {
  const r = await exec("agy", ["models"], { timeout: 60000 }).catch(() => null);
  return r?.code === 0 ? parseAgy(r.stdout) : [];
}

// A saved choice: "auto", "off" or "tool:model". Older configs held just "haiku", "sonnet"...
export function normalize(value) {
  const v = String(value || "auto");
  return v === "auto" || v === "off" || v.includes(":") ? v : `claude:${v}`;
}
