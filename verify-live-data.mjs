import {readFile, appendFile} from "node:fs/promises";

const files = process.argv.slice(2);
const expected = new Map(await Promise.all(files.map(async file => [file, await readFile(new URL(file, import.meta.url))])));
let missing = files;
// A site build usually takes under a minute but can take five. Callers ask for a
// new build when this gives up, and that cancels the one still running.
const attempts = 48;
for (let attempt = 0; attempt < attempts; attempt++) {
  const results = await Promise.all(files.map(async file => {
    try {
      const response = await fetch("https://markfmyerss.github.io/save-your-season/" + file + "?verify=" + Date.now(), {signal:AbortSignal.timeout(15000)});
      return response.ok && expected.get(file).equals(Buffer.from(await response.arrayBuffer())) ? null : file;
    } catch { return file; }
  }));
  missing = results.filter(Boolean);
  if (!missing.length) {
    const message = "Verified live Pages files: " + files.join(", ");
    console.log(message);
    if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, "- " + message + "\n");
    break;
  }
  if (attempt < attempts - 1) await new Promise(resolve => setTimeout(resolve, 5000));
}
if (missing.length) {
  console.error("::error::Pages does not serve the expected files: " + missing.join(", "));
  process.exitCode = 1;
}
