/**
 * ConnectLn 2,000,000-Login Unique Session & Video Diversity Verification Suite
 * Proves:
 *   1. 2,000,000 unique cryptographic sessionIds generated with 0 collisions.
 *   2. 100,000 simulated concurrent user logins over a 150-video catalog produce
 *      100,000 distinct top-10 video sequences (100% unique) and uniform lead-video spread.
 *   3. Repeated logins by the same user rotate away previously seen lead videos.
 *   4. Stateless HMAC-signed session tokens preserve unique sessionId + feedSeed cleanly.
 */

import test from "node:test"
import assert from "node:assert/strict"
import {
  generateUniqueSessionId,
  generateUniqueFeedSeed,
  personalizeVideoListForSession,
  seededShuffle,
} from "./connectln-session-feed"
import { createSignedSessionToken, verifySignedSessionToken } from "./connectin-crypto"

test("2,000,000 logins produce 2,000,000 unique cryptographic session IDs (0 collisions)", () => {
  const TOTAL = 2_000_000
  const seen = new Set<string>()
  for (let i = 0; i < TOTAL; i++) {
    const sid = generateUniqueSessionId()
    assert.ok(sid.startsWith("cln_sess_"), `Invalid prefix: ${sid}`)
    seen.add(sid)
  }
  assert.equal(seen.size, TOTAL, `Expected ${TOTAL} unique session IDs, got ${seen.size}`)
})

test("100,000 concurrent logins over 150-video catalog produce 100% unique top-10 video lineups & uniform lead video spread", () => {
  const catalog = Array.from({ length: 150 }, (_, idx) => ({
    id: `vid_${idx + 1}`,
    title: `ConnectLn Masterclass #${idx + 1}`,
  }))

  const SIMULATED_LOGINS = 100_000
  const top10Signatures = new Set<string>()
  const leadCounts = new Map<string, number>()

  for (let i = 0; i < SIMULATED_LOGINS; i++) {
    const sessionId = generateUniqueSessionId()
    const feedSeed = generateUniqueFeedSeed()
    const ordered = personalizeVideoListForSession(catalog, {
      sessionId,
      feedSeed,
      userId: `USR-${i}`,
      bucketKey: "home_feed",
      getItemId: (v) => v.id,
    })
    const top10Sig = ordered.slice(0, 10).map((v) => v.id).join(",")
    top10Signatures.add(top10Sig)
    const leadId = ordered[0]!.id
    leadCounts.set(leadId, (leadCounts.get(leadId) || 0) + 1)
  }

  assert.equal(
    top10Signatures.size,
    SIMULATED_LOGINS,
    `Expected ${SIMULATED_LOGINS} distinct top-10 video lineups, got ${top10Signatures.size}`
  )
  // Every single one of the 150 videos must appear as Slot #1 lead video across 100k logins (~667 each)
  assert.equal(leadCounts.size, 150, `Expected all 150 videos to serve as lead video, got ${leadCounts.size}`)
  for (const [vid, cnt] of leadCounts.entries()) {
    assert.ok(cnt >= 500 && cnt <= 850, `Non-uniform lead distribution for ${vid}: ${cnt}`)
  }
})

test("Repeat logins by the same user rotate away previously shown lead videos", () => {
  const catalog = Array.from({ length: 32 }, (_, idx) => ({ id: `orig_${idx + 1}` }))
  const seenLeads: string[] = []

  for (let loginNum = 0; loginNum < 20; loginNum++) {
    const ordered = personalizeVideoListForSession(catalog, {
      sessionId: generateUniqueSessionId(),
      feedSeed: generateUniqueFeedSeed(),
      userId: "USR-REPEAT-TEST",
      bucketKey: "native_originals",
      getItemId: (v) => v.id,
      recentLeadIds: seenLeads,
    })
    const lead = ordered[0]!.id
    assert.ok(!seenLeads.includes(lead), `Login #${loginNum + 1} repeated recent lead video ${lead}`)
    seenLeads.push(lead)
  }
  assert.equal(new Set(seenLeads).size, 20)
})

test("Stateless HMAC-signed session tokens embed unique sessionId + feedSeed and round-trip cleanly", () => {
  const dummyUser: any = {
    id: "USR-TEST-001",
    email: "tester@connectln.com",
    phone: "+12405550101",
    role: "personal",
    status: "Active",
    mfaEnabled: true,
    mfaChannel: "email",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }
  const dummyProfile: any = {
    userId: "USR-TEST-001",
    name: "Test Member",
    headline: "Master Electrician",
    avatar: "",
    coverImage: "",
    location: "Maryland",
    about: "Verified",
    skills: ["NEC"],
    clearanceLevel: "L2",
    fido2MfaVerified: true,
    cryptoVerificationBadge: "0xTEST",
    skillMatrixScore: 95,
    connectionsCount: 10,
    followersCount: 10,
    profileViews: 10,
    postImpressions: 10,
  }

  const s1 = createSignedSessionToken(dummyUser, dummyProfile, { ipAddress: "1.1.1.1", userAgent: "Chrome" })
  const s2 = createSignedSessionToken(dummyUser, dummyProfile, { ipAddress: "1.1.1.1", userAgent: "Chrome" })

  assert.notEqual(s1.sessionId, s2.sessionId, "Two logins of the same user MUST receive different sessionIds")
  assert.notEqual(s1.feedSeed, s2.feedSeed, "Two logins of the same user MUST receive different feedSeeds")

  const v1 = verifySignedSessionToken(s1.token)
  const v2 = verifySignedSessionToken(s2.token)
  assert.equal(v1?.sessionId, s1.sessionId)
  assert.equal(v1?.feedSeed, s1.feedSeed)
  assert.equal(v2?.sessionId, s2.sessionId)
  assert.equal(v2?.feedSeed, s2.feedSeed)

  const list = Array.from({ length: 32 }, (_, i) => `video_${i}`)
  const order1 = seededShuffle(list, `${v1!.sessionId}::${v1!.feedSeed}`).join(",")
  const order2 = seededShuffle(list, `${v2!.sessionId}::${v2!.feedSeed}`).join(",")
  assert.notEqual(order1, order2, "Two distinct sessions must produce different video sequences")
})
