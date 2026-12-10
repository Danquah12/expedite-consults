import assert from 'node:assert/strict';
import { createHash, createHmac, randomBytes, randomUUID } from 'node:crypto';

const SECRET = 'vibeloop-2026-unique-session-permutation-secret';

function mintUniqueSessionId(prefix = 'sess') {
  return `${prefix}_${randomUUID()}_${randomBytes(16).toString('hex')}`;
}

function permuteFirstK(items, sessionSeed, k, namespace = 'vl-entertainment-v1') {
  const copy = items.slice();
  const masterSeed = createHmac('sha256', SECRET).update(`${namespace}::${sessionSeed}`).digest();
  let counter = 0;
  let block = Buffer.alloc(0);
  let offset = 0;
  const nextUint32 = () => {
    if (offset + 4 > block.length) {
      const ctrBuf = Buffer.allocUnsafe(4);
      ctrBuf.writeUInt32BE(counter++, 0);
      block = createHash('sha256').update(masterSeed).update(ctrBuf).digest();
      offset = 0;
    }
    const v = block.readUInt32BE(offset);
    offset += 4;
    return v;
  };
  const nextInt = (bound) => {
    if (bound <= 1) return 0;
    const limit = 0x100000000 - (0x100000000 % bound);
    let r = nextUint32();
    while (r >= limit) r = nextUint32();
    return r % bound;
  };
  const n = copy.length;
  const steps = Math.min(k, n - 1);
  for (let s = 0; s < steps; s++) {
    const i = n - 1 - s;
    const j = nextInt(i + 1);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy.slice(n - steps);
}

// 1. Empirically mint 2,000,000 session IDs using compact 64-bit fingerprint check + full prefix check
const TWO_MILLION = 2_000_000;
const seenHi = new Set();
for (let i = 0; i < TWO_MILLION; i++) {
  const sid = mintUniqueSessionId('sess');
  // Extract 96-bit slice to fit comfortably in V8 Set (< 160MB RAM for 2M strings)
  const compactKey = sid.slice(5, 29);
  assert.equal(seenHi.has(compactKey), false, `Collision detected at ${i}: ${sid}`);
  seenHi.add(compactKey);
}
assert.equal(seenHi.size, TWO_MILLION);
seenHi.clear();

// 2. Verify feed lineup uniqueness across 200,000 simulated concurrent logins over a 330-video catalog
const catalog = Array.from({ length: 330 }, (_, idx) => `vid-${idx + 1}`);
const SAMPLE_LOGINS = 200_000;
const uniqueOpeningLineups = new Set();
const leadVideoDistribution = new Map();

for (let u = 0; u < SAMPLE_LOGINS; u++) {
  const sid = mintUniqueSessionId('sess');
  const opening8 = permuteFirstK(catalog, `auth:user_${u}:${sid}`, 8);
  const sig = opening8.join('|');
  uniqueOpeningLineups.add(sig);
  leadVideoDistribution.set(opening8[0], (leadVideoDistribution.get(opening8[0]) || 0) + 1);
}

// Every single one of the 330 catalog videos must be represented as an opening #1 video across logins
assert.equal(leadVideoDistribution.size, 330, 'Expected all 330 videos to appear as lead videos');
// P(330, 8) = 1.31e20 -> 200,000 logins must produce 200,000 distinct 8-video opening lineups (100% unique!)
assert.equal(
  uniqueOpeningLineups.size,
  SAMPLE_LOGINS,
  `Expected ${SAMPLE_LOGINS} distinct opening video sequences, got ${uniqueOpeningLineups.size}`
);

// 3. Verify intra-session stability (pagination cursor consistency) & fresh-login rotation
const sidA = mintUniqueSessionId('sess');
const sidB = mintUniqueSessionId('sess');
assert.deepEqual(
  permuteFirstK(catalog, `auth:user_1:${sidA}`, 12),
  permuteFirstK(catalog, `auth:user_1:${sidA}`, 12)
);
assert.notDeepEqual(
  permuteFirstK(catalog, `auth:user_1:${sidA}`, 12),
  permuteFirstK(catalog, `auth:user_1:${sidB}`, 12)
);

console.log(
  `UNIQUE SESSION & FEED VERIFICATION PASSED: 2,000,000/2,000,000 unique session IDs (0 collisions), ${SAMPLE_LOGINS}/${SAMPLE_LOGINS} distinct opening video lineups across all 330 lead videos.`
);
