const fs = require('fs');
const readline = require('readline');

async function findRef() {
  const fileStream = fs.createReadStream('C:/Users/asied/.gemini/antigravity/brain/dfa3cd60-160d-474b-a72d-a3d7664c35f0/.system_generated/logs/transcript.jsonl');
  const rl = readline.createInterface({ input: fileStream, crlfDelay: Infinity });

  for await (const line of rl) {
    if (line.includes('1767')) {
      const obj = JSON.parse(line);
      console.log('step:', obj.step_index, 'type:', obj.type);
      const str = JSON.stringify(obj);
      let p = 0;
      while ((p = str.indexOf('1767', p)) !== -1) {
        console.log(str.substring(Math.max(0, p - 60), p + 60));
        p += 4;
      }
    }
  }
}
findRef();
