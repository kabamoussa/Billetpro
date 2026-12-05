import fs from "node:fs";
import vm from "node:vm";

const html = fs.readFileSync("index.html", "utf8");
const blocks = [...html.matchAll(/<script(?:\\s[^>]*)?>([\\s\\S]*?)<\\/script>/gi)]
  .map(match => match[1].trim())
  .filter(Boolean);

if (!blocks.length) {
  throw new Error("No inline JavaScript blocks found in index.html");
}

for (let i = 0; i < blocks.length; i++) {
  new vm.Script(blocks[i], { filename: `index.html:inline-script-${i + 1}.js` });
}
console.log(`JavaScript syntax OK: ${blocks.length} inline script block(s).`);
