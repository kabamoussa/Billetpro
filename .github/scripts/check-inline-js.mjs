import fs from "node:fs";
import vm from "node:vm";

const files = ["index.html", "payment-result.html"];

for (const file of files) {
  const html = fs.readFileSync(file, "utf8");
  const scriptPattern = /<script\b[^>]*>([\s\S]*?)<\/script>/gi;
  const blocks = [...html.matchAll(scriptPattern)]
    .map(match => match[1].trim())
    .filter(Boolean);

  if (!blocks.length) {
    throw new Error(`No inline JavaScript blocks found in ${file}`);
  }

  for (let i = 0; i < blocks.length; i++) {
    new vm.Script(blocks[i], { filename: `${file}:inline-script-${i + 1}.js` });
  }

  console.log(`JavaScript syntax OK: ${file} (${blocks.length} block(s)).`);
}
