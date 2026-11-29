const fs = require('fs');
const readline = require('readline');

async function readSteps() {
  const fileStream = fs.createReadStream('C:/Users/asied/.gemini/antigravity/brain/dfa3cd60-160d-474b-a72d-a3d7664c35f0/.system_generated/logs/transcript.jsonl');
  const rl = readline.createInterface({ input: fileStream, crlfDelay: Infinity });

  for await (const line of rl) {
    const obj = JSON.parse(line);
    if (obj.tool_calls) {
      for (const tc of obj.tool_calls) {
        console.log('STEP', obj.step_index, tc.name, tc.args.intention || tc.args.script?.substring(0, 100));
      }
    }
  }
}
readSteps();
