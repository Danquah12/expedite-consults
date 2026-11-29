const fs = require('fs');
const readline = require('readline');

async function readSteps() {
  const fileStream = fs.createReadStream('C:/Users/asied/.gemini/antigravity/brain/dfa3cd60-160d-474b-a72d-a3d7664c35f0/.system_generated/logs/transcript.jsonl');
  const rl = readline.createInterface({ input: fileStream, crlfDelay: Infinity });

  for await (const line of rl) {
    const obj = JSON.parse(line);
    if (obj.step_index === 2) {
      console.log('Step 2 text:');
      const lines = (obj.content || '').split('\n');
      for (const l of lines) {
        if (l.includes('Alert') || l.includes('ref=e7') || l.includes('e7')) {
          console.log(l);
        }
      }
    }
  }
}
readSteps();
