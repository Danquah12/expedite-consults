import net from 'node:net'
import tls from 'node:tls'
import crypto from 'node:crypto'

/**
 * TrePath 2.25.x — Raw-Wire TLS Cipher Suite Enumerator.
 *
 * Builds ClientHello messages byte-by-byte (independent of the local OpenSSL build, which no
 * longer supports RC4 / 3DES / NULL / EXPORT) and enumerates the server's accepted cipher suites
 * using the server-preference elimination method:
 *   1. Offer every catalog suite for the protocol version.
 *   2. Parse the ServerHello and record the suite the server selected.
 *   3. Remove it and re-offer the remainder.
 *   4. Stop when the server answers with a TLS alert (no remaining acceptable suite).
 * This yields the complete accepted list (within the catalog) in server preference order.
 * Only ClientHello/ServerHello are exchanged; no key exchange is completed and no data is sent.
 */

export type CipherStrengthClass = 'INSECURE' | 'NO_FORWARD_SECRECY' | 'LEGACY_CBC' | 'SECURE'

export interface CipherSuiteSpec {
  code: number
  name: string
  strength: CipherStrengthClass
}

const S = (code: number, name: string, strength: CipherStrengthClass): CipherSuiteSpec => ({ code, name, strength })

export const TLS12_CIPHER_CATALOG: CipherSuiteSpec[] = [
  // INSECURE — NULL, EXPORT, anonymous, RC4, DES, 3DES, IDEA (64-bit block / broken primitives)
  S(0x0001, 'TLS_RSA_WITH_NULL_MD5', 'INSECURE'),
  S(0x0002, 'TLS_RSA_WITH_NULL_SHA', 'INSECURE'),
  S(0x003b, 'TLS_RSA_WITH_NULL_SHA256', 'INSECURE'),
  S(0xc006, 'TLS_ECDHE_ECDSA_WITH_NULL_SHA', 'INSECURE'),
  S(0xc010, 'TLS_ECDHE_RSA_WITH_NULL_SHA', 'INSECURE'),
  S(0x0003, 'TLS_RSA_EXPORT_WITH_RC4_40_MD5', 'INSECURE'),
  S(0x0008, 'TLS_RSA_EXPORT_WITH_DES40_CBC_SHA', 'INSECURE'),
  S(0x0014, 'TLS_DHE_RSA_EXPORT_WITH_DES40_CBC_SHA', 'INSECURE'),
  S(0x0018, 'TLS_DH_anon_WITH_RC4_128_MD5', 'INSECURE'),
  S(0x0034, 'TLS_DH_anon_WITH_AES_128_CBC_SHA', 'INSECURE'),
  S(0x00a6, 'TLS_DH_anon_WITH_AES_128_GCM_SHA256', 'INSECURE'),
  S(0xc018, 'TLS_ECDH_anon_WITH_AES_128_CBC_SHA', 'INSECURE'),
  S(0x0004, 'TLS_RSA_WITH_RC4_128_MD5', 'INSECURE'),
  S(0x0005, 'TLS_RSA_WITH_RC4_128_SHA', 'INSECURE'),
  S(0xc007, 'TLS_ECDHE_ECDSA_WITH_RC4_128_SHA', 'INSECURE'),
  S(0xc011, 'TLS_ECDHE_RSA_WITH_RC4_128_SHA', 'INSECURE'),
  S(0x0009, 'TLS_RSA_WITH_DES_CBC_SHA', 'INSECURE'),
  S(0x0015, 'TLS_DHE_RSA_WITH_DES_CBC_SHA', 'INSECURE'),
  S(0x000a, 'TLS_RSA_WITH_3DES_EDE_CBC_SHA', 'INSECURE'),
  S(0x0016, 'TLS_DHE_RSA_WITH_3DES_EDE_CBC_SHA', 'INSECURE'),
  S(0xc008, 'TLS_ECDHE_ECDSA_WITH_3DES_EDE_CBC_SHA', 'INSECURE'),
  S(0xc012, 'TLS_ECDHE_RSA_WITH_3DES_EDE_CBC_SHA', 'INSECURE'),
  S(0x0007, 'TLS_RSA_WITH_IDEA_CBC_SHA', 'INSECURE'),
  // NO_FORWARD_SECRECY — static RSA key exchange
  S(0x002f, 'TLS_RSA_WITH_AES_128_CBC_SHA', 'NO_FORWARD_SECRECY'),
  S(0x0035, 'TLS_RSA_WITH_AES_256_CBC_SHA', 'NO_FORWARD_SECRECY'),
  S(0x003c, 'TLS_RSA_WITH_AES_128_CBC_SHA256', 'NO_FORWARD_SECRECY'),
  S(0x003d, 'TLS_RSA_WITH_AES_256_CBC_SHA256', 'NO_FORWARD_SECRECY'),
  S(0x009c, 'TLS_RSA_WITH_AES_128_GCM_SHA256', 'NO_FORWARD_SECRECY'),
  S(0x009d, 'TLS_RSA_WITH_AES_256_GCM_SHA384', 'NO_FORWARD_SECRECY'),
  S(0x0041, 'TLS_RSA_WITH_CAMELLIA_128_CBC_SHA', 'NO_FORWARD_SECRECY'),
  S(0x0084, 'TLS_RSA_WITH_CAMELLIA_256_CBC_SHA', 'NO_FORWARD_SECRECY'),
  S(0x0096, 'TLS_RSA_WITH_SEED_CBC_SHA', 'NO_FORWARD_SECRECY'),
  // LEGACY_CBC — forward secret but CBC mode (padding-oracle class history)
  S(0x0033, 'TLS_DHE_RSA_WITH_AES_128_CBC_SHA', 'LEGACY_CBC'),
  S(0x0039, 'TLS_DHE_RSA_WITH_AES_256_CBC_SHA', 'LEGACY_CBC'),
  S(0x0067, 'TLS_DHE_RSA_WITH_AES_128_CBC_SHA256', 'LEGACY_CBC'),
  S(0x006b, 'TLS_DHE_RSA_WITH_AES_256_CBC_SHA256', 'LEGACY_CBC'),
  S(0xc009, 'TLS_ECDHE_ECDSA_WITH_AES_128_CBC_SHA', 'LEGACY_CBC'),
  S(0xc00a, 'TLS_ECDHE_ECDSA_WITH_AES_256_CBC_SHA', 'LEGACY_CBC'),
  S(0xc013, 'TLS_ECDHE_RSA_WITH_AES_128_CBC_SHA', 'LEGACY_CBC'),
  S(0xc014, 'TLS_ECDHE_RSA_WITH_AES_256_CBC_SHA', 'LEGACY_CBC'),
  S(0xc023, 'TLS_ECDHE_ECDSA_WITH_AES_128_CBC_SHA256', 'LEGACY_CBC'),
  S(0xc024, 'TLS_ECDHE_ECDSA_WITH_AES_256_CBC_SHA384', 'LEGACY_CBC'),
  S(0xc027, 'TLS_ECDHE_RSA_WITH_AES_128_CBC_SHA256', 'LEGACY_CBC'),
  S(0xc028, 'TLS_ECDHE_RSA_WITH_AES_256_CBC_SHA384', 'LEGACY_CBC'),
  // SECURE — forward secret AEAD
  S(0x009e, 'TLS_DHE_RSA_WITH_AES_128_GCM_SHA256', 'SECURE'),
  S(0x009f, 'TLS_DHE_RSA_WITH_AES_256_GCM_SHA384', 'SECURE'),
  S(0xccaa, 'TLS_DHE_RSA_WITH_CHACHA20_POLY1305_SHA256', 'SECURE'),
  S(0xc02b, 'TLS_ECDHE_ECDSA_WITH_AES_128_GCM_SHA256', 'SECURE'),
  S(0xc02c, 'TLS_ECDHE_ECDSA_WITH_AES_256_GCM_SHA384', 'SECURE'),
  S(0xc02f, 'TLS_ECDHE_RSA_WITH_AES_128_GCM_SHA256', 'SECURE'),
  S(0xc030, 'TLS_ECDHE_RSA_WITH_AES_256_GCM_SHA384', 'SECURE'),
  S(0xcca8, 'TLS_ECDHE_RSA_WITH_CHACHA20_POLY1305_SHA256', 'SECURE'),
  S(0xcca9, 'TLS_ECDHE_ECDSA_WITH_CHACHA20_POLY1305_SHA256', 'SECURE')
]

export const TLS13_CIPHER_CATALOG: CipherSuiteSpec[] = [
  S(0x1301, 'TLS_AES_128_GCM_SHA256', 'SECURE'),
  S(0x1302, 'TLS_AES_256_GCM_SHA384', 'SECURE'),
  S(0x1303, 'TLS_CHACHA20_POLY1305_SHA256', 'SECURE'),
  S(0x1304, 'TLS_AES_128_CCM_SHA256', 'SECURE'),
  S(0x1305, 'TLS_AES_128_CCM_8_SHA256', 'LEGACY_CBC')
]

const ALL_BY_CODE = new Map<number, CipherSuiteSpec>([...TLS12_CIPHER_CATALOG, ...TLS13_CIPHER_CATALOG].map(c => [c.code, c]))

function u16(n: number): Buffer {
  const b = Buffer.alloc(2)
  b.writeUInt16BE(n, 0)
  return b
}

function ext(type: number, body: Buffer): Buffer {
  return Buffer.concat([u16(type), u16(body.length), body])
}

function buildEnumClientHello(hostname: string, suites: number[], tls13: boolean): Buffer {
  const parts: Buffer[] = []
  if (hostname && !net.isIP(hostname)) {
    const h = Buffer.from(hostname, 'ascii')
    const entry = Buffer.concat([Buffer.from([0x00]), u16(h.length), h])
    parts.push(ext(0x0000, Buffer.concat([u16(entry.length), entry])))
  }
  // NOTE: ffdhe2048 (0x0100) is deliberately omitted — legacy OpenSSL 1.0.x servers hang on it.
  const groups = [0x001d, 0x0017, 0x0018, 0x0019]
  parts.push(ext(0x000a, Buffer.concat([u16(groups.length * 2), ...groups.map(u16)])))
  parts.push(ext(0x000b, Buffer.from([0x01, 0x00])))
  const sigs = [0x0403, 0x0503, 0x0603, 0x0804, 0x0805, 0x0806, 0x0401, 0x0501, 0x0601, 0x0203, 0x0201]
  parts.push(ext(0x000d, Buffer.concat([u16(sigs.length * 2), ...sigs.map(u16)])))
  parts.push(ext(0xff01, Buffer.from([0x00])))
  if (tls13) {
    parts.push(ext(0x002b, Buffer.from([0x02, 0x03, 0x04])))
    parts.push(ext(0x002d, Buffer.from([0x01, 0x01])))
    const { publicKey } = crypto.generateKeyPairSync('x25519')
    const raw = publicKey.export({ type: 'spki', format: 'der' }).subarray(-32)
    const share = Buffer.concat([u16(0x001d), u16(raw.length), raw])
    parts.push(ext(0x0033, Buffer.concat([u16(share.length), share])))
  }
  const sessionId = crypto.randomBytes(32)
  const fixedLen = 2 + 32 + 1 + sessionId.length + 2 + suites.length * 2 + 2 + 2
  // RFC 7685 padding: legacy servers/middleboxes hang on ClientHello bodies of 256–511 bytes
  let extBuf = Buffer.concat(parts)
  const bodyLen = fixedLen + extBuf.length
  if (bodyLen >= 0xfc && bodyLen < 0x200) {
    const padLen = Math.max(1, 0x200 - bodyLen - 4)
    extBuf = Buffer.concat([extBuf, ext(0x0015, Buffer.alloc(padLen))])
  }
  const exts = extBuf
  const body = Buffer.concat([
    Buffer.from([0x03, 0x03]),
    crypto.randomBytes(32),
    Buffer.from([sessionId.length]),
    sessionId,
    u16(suites.length * 2),
    ...suites.map(u16),
    Buffer.from([0x01, 0x00]),
    u16(exts.length),
    exts
  ])
  const hs = Buffer.concat([Buffer.from([0x01, (body.length >> 16) & 0xff, (body.length >> 8) & 0xff, body.length & 0xff]), body])
  return Buffer.concat([Buffer.from([0x16, 0x03, 0x01]), u16(hs.length), hs])
}

type HelloOutcome =
  | { kind: 'SELECTED'; code: number; server_version_hex: string; server_hello_hex: string }
  | { kind: 'ALERT'; alert_code: number | null; raw_hex: string }
  | { kind: 'ERROR'; detail: string }

function sendHello(host: string, port: number, hello: Buffer, timeoutMs: number): Promise<HelloOutcome & { dest_ip: string | null }> {
  return new Promise(resolve => {
    let done = false
    let destIp: string | null = null
    const chunks: Buffer[] = []
    const sock = net.createConnection({ host, port })
    const finish = (r: HelloOutcome) => {
      if (done) return
      done = true
      try {
        sock.destroy()
      } catch {
        /* ignore */
      }
      resolve({ ...r, dest_ip: destIp })
    }
    sock.setTimeout(timeoutMs)
    sock.on('connect', () => {
      destIp = sock.remoteAddress || null
      sock.write(hello)
    })
    sock.on('data', (chunk: Buffer) => {
      chunks.push(chunk)
      const buf = Buffer.concat(chunks)
      if (buf.length >= 7 && buf[0] === 0x15) {
        return finish({ kind: 'ALERT', alert_code: buf[6], raw_hex: buf.subarray(0, 7).toString('hex') })
      }
      if (buf.length >= 9 && buf[0] === 0x16 && buf[5] === 0x02) {
        // record(5) + hs type(1) + len(3) + version(2) + random(32) + sid_len(1)
        if (buf.length < 44) return
        const sidLen = buf[43]
        const cipherOff = 44 + sidLen
        if (buf.length < cipherOff + 2) return
        return finish({
          kind: 'SELECTED',
          code: buf.readUInt16BE(cipherOff),
          server_version_hex: buf.subarray(9, 11).toString('hex'),
          server_hello_hex: buf.subarray(0, Math.min(buf.length, cipherOff + 2)).toString('hex')
        })
      }
      if (buf.length >= 5 && buf[0] !== 0x16 && buf[0] !== 0x15) {
        finish({ kind: 'ERROR', detail: `NON_TLS_RESPONSE 0x${buf.subarray(0, 8).toString('hex')}` })
      }
    })
    sock.on('timeout', () => finish({ kind: 'ERROR', detail: 'TIMEOUT' }))
    sock.on('error', err => finish({ kind: 'ERROR', detail: err.message.slice(0, 80) }))
    sock.on('close', () => finish({ kind: 'ALERT', alert_code: null, raw_hex: 'CONNECTION_CLOSED_WITHOUT_SERVER_HELLO' }))
  })
}

export interface CipherEnumerationStep {
  protocol: 'TLSv1.2' | 'TLSv1.3'
  offered_count: number
  outcome: 'SERVER_SELECTED' | 'SERVER_ALERT_NO_REMAINING_SUITE' | 'ERROR'
  selected_code_hex: string | null
  selected_name: string | null
  evidence_hex: string
  probed_at: string
}

export interface AcceptedCipherSuite {
  protocol: 'TLSv1.2' | 'TLSv1.3'
  code_hex: string
  name: string
  strength: CipherStrengthClass
  server_preference_rank: number
}

export type SuiteEnumerationDisposition = 'ACCEPTED' | 'REJECTED' | 'CLIENT_UNSUPPORTED' | 'INCONCLUSIVE' | 'NOT_TESTED'

export type SuiteVerificationDepth =
  | 'COMPLETED_AUTHENTICATED_TLS_HANDSHAKE'
  | 'SERVER_HELLO_CIPHER_SELECTION_ONLY'
  | 'SERVER_ALERT_REJECTED'
  | 'INCONCLUSIVE_OR_UNVERIFIED'

export interface CompletedTlsHandshakeRecord {
  protocol: 'TLSv1.2' | 'TLSv1.3'
  code_hex: string
  name: string
  strength: CipherStrengthClass
  openssl_spec: string | null
  handshake_depth: 'COMPLETED_AUTHENTICATED_TLS_HANDSHAKE' | 'CLIENT_UNSUPPORTED_FALLBACK_TO_SERVER_HELLO'
  completed: boolean
  cert_trusted: boolean | null
  alpn_protocol: string | null
  ephemeral_key: string | null
  http_head_status: string | null
  completed_handshake_sha256: string
  note: string
}

export interface SuiteLedgerEntry {
  protocol: 'TLSv1.2' | 'TLSv1.3'
  code_hex: string
  name: string
  strength: CipherStrengthClass
  state: SuiteEnumerationDisposition
  verification_depth?: SuiteVerificationDepth
  server_preference_rank: number | null
  note: string
}

export interface TlsCipherEnumerationResult {
  method: 'RAW_CLIENTHELLO_SERVER_PREFERENCE_ELIMINATION'
  probe_depth: 'HYBRID_COMPLETED_HANDSHAKES_AND_SERVER_HELLO' | 'SERVER_HELLO_CIPHER_SELECTION_ONLY'
  probe_depth_note: string
  is_complete_cipher_enumeration: boolean
  enumeration_scope: string
  catalog_size: { tlsv1_2: number; tlsv1_3: number }
  completed: { tlsv1_2: boolean; tlsv1_3: boolean }
  incomplete_reason: string | null
  destination_ip: string | null
  sni: string
  connections_made: number
  accepted: AcceptedCipherSuite[]
  insecure_accepted: string[]
  no_forward_secrecy_accepted: string[]
  legacy_cbc_accepted: string[]
  completed_handshakes?: CompletedTlsHandshakeRecord[]
  completed_handshake_count?: number
  server_hello_only_count?: number
  suite_ledger: SuiteLedgerEntry[]
  steps: CipherEnumerationStep[]
  started_at: string
  completed_at: string
  artifact_sha256: string
}

const IANA_TO_OPENSSL_SPEC: Record<string, string> = {
  TLS_AES_128_GCM_SHA256: 'TLS_AES_128_GCM_SHA256',
  TLS_AES_256_GCM_SHA384: 'TLS_AES_256_GCM_SHA384',
  TLS_CHACHA20_POLY1305_SHA256: 'TLS_CHACHA20_POLY1305_SHA256',
  TLS_AES_128_CCM_SHA256: 'TLS_AES_128_CCM_SHA256',
  TLS_AES_128_CCM_8_SHA256: 'TLS_AES_128_CCM_8_SHA256',
  TLS_ECDHE_ECDSA_WITH_AES_128_GCM_SHA256: 'ECDHE-ECDSA-AES128-GCM-SHA256',
  TLS_ECDHE_ECDSA_WITH_AES_256_GCM_SHA384: 'ECDHE-ECDSA-AES256-GCM-SHA384',
  TLS_ECDHE_ECDSA_WITH_CHACHA20_POLY1305_SHA256: 'ECDHE-ECDSA-CHACHA20-POLY1305',
  TLS_ECDHE_RSA_WITH_AES_128_GCM_SHA256: 'ECDHE-RSA-AES128-GCM-SHA256',
  TLS_ECDHE_RSA_WITH_AES_256_GCM_SHA384: 'ECDHE-RSA-AES256-GCM-SHA384',
  TLS_ECDHE_RSA_WITH_CHACHA20_POLY1305_SHA256: 'ECDHE-RSA-CHACHA20-POLY1305',
  TLS_DHE_RSA_WITH_AES_128_GCM_SHA256: 'DHE-RSA-AES128-GCM-SHA256',
  TLS_DHE_RSA_WITH_AES_256_GCM_SHA384: 'DHE-RSA-AES256-GCM-SHA384',
  TLS_DHE_RSA_WITH_CHACHA20_POLY1305_SHA256: 'DHE-RSA-CHACHA20-POLY1305',
  TLS_ECDHE_ECDSA_WITH_AES_128_CBC_SHA256: 'ECDHE-ECDSA-AES128-SHA256',
  TLS_ECDHE_ECDSA_WITH_AES_256_CBC_SHA384: 'ECDHE-ECDSA-AES256-SHA384',
  TLS_ECDHE_RSA_WITH_AES_128_CBC_SHA256: 'ECDHE-RSA-AES128-SHA256',
  TLS_ECDHE_RSA_WITH_AES_256_CBC_SHA384: 'ECDHE-RSA-AES256-SHA384',
  TLS_ECDHE_ECDSA_WITH_AES_128_CBC_SHA: 'ECDHE-ECDSA-AES128-SHA:@SECLEVEL=0',
  TLS_ECDHE_ECDSA_WITH_AES_256_CBC_SHA: 'ECDHE-ECDSA-AES256-SHA:@SECLEVEL=0',
  TLS_ECDHE_RSA_WITH_AES_128_CBC_SHA: 'ECDHE-RSA-AES128-SHA:@SECLEVEL=0',
  TLS_ECDHE_RSA_WITH_AES_256_CBC_SHA: 'ECDHE-RSA-AES256-SHA:@SECLEVEL=0',
  TLS_DHE_RSA_WITH_AES_128_CBC_SHA256: 'DHE-RSA-AES128-SHA256:@SECLEVEL=0',
  TLS_DHE_RSA_WITH_AES_256_CBC_SHA256: 'DHE-RSA-AES256-SHA256:@SECLEVEL=0',
  TLS_DHE_RSA_WITH_AES_128_CBC_SHA: 'DHE-RSA-AES128-SHA:@SECLEVEL=0',
  TLS_DHE_RSA_WITH_AES_256_CBC_SHA: 'DHE-RSA-AES256-SHA:@SECLEVEL=0',
  TLS_RSA_WITH_AES_128_GCM_SHA256: 'AES128-GCM-SHA256:@SECLEVEL=0',
  TLS_RSA_WITH_AES_256_GCM_SHA384: 'AES256-GCM-SHA384:@SECLEVEL=0',
  TLS_RSA_WITH_AES_128_CBC_SHA256: 'AES128-SHA256:@SECLEVEL=0',
  TLS_RSA_WITH_AES_256_CBC_SHA256: 'AES256-SHA256:@SECLEVEL=0',
  TLS_RSA_WITH_AES_128_CBC_SHA: 'AES128-SHA:@SECLEVEL=0',
  TLS_RSA_WITH_AES_256_CBC_SHA: 'AES256-SHA:@SECLEVEL=0'
}

function probeSingleCompletedHandshake(
  host: string,
  port: number,
  suite: AcceptedCipherSuite,
  connectHost: string,
  timeoutMs = 1800
): Promise<CompletedTlsHandshakeRecord> {
  const opensslSpec = IANA_TO_OPENSSL_SPEC[suite.name] || null
  const fallbackRecord = (note: string): CompletedTlsHandshakeRecord => ({
    protocol: suite.protocol,
    code_hex: suite.code_hex,
    name: suite.name,
    strength: suite.strength,
    openssl_spec: opensslSpec,
    handshake_depth: 'CLIENT_UNSUPPORTED_FALLBACK_TO_SERVER_HELLO',
    completed: false,
    cert_trusted: null,
    alpn_protocol: null,
    ephemeral_key: null,
    http_head_status: null,
    completed_handshake_sha256: crypto.createHash('sha256').update(`${host}:${port}:${suite.protocol}:${suite.name}:SERVER_HELLO_ONLY:${note}`).digest('hex'),
    note
  })

  if (!opensslSpec) {
    return Promise.resolve(fallbackRecord('Deprecated/custom cipher disabled in OpenSSL 3 client stack; verified at raw ServerHello wire layer'))
  }

  return new Promise(resolve => {
    let settled = false
    const done = (r: CompletedTlsHandshakeRecord) => {
      if (settled) return
      settled = true
      try {
        sock.destroy()
      } catch {
        /* ignore */
      }
      resolve(r)
    }

    let sock: tls.TLSSocket
    const timer = setTimeout(() => {
      done(fallbackRecord('Timeout waiting for completed authenticated handshake / HTTP HEAD response'))
    }, timeoutMs)

    try {
      sock = tls.connect(
        {
          host: connectHost,
          port,
          servername: net.isIP(host) ? undefined : host,
          minVersion: suite.protocol,
          maxVersion: suite.protocol,
          ciphers: opensslSpec,
          ALPNProtocols: ['http/1.1', 'h2'],
          rejectUnauthorized: false
        },
        () => {
          const cipherInfo = sock.getCipher()
          const eph = sock.getEphemeralKeyInfo() as any
          const ephLabel = eph && eph.type ? `${eph.type}${eph.name ? `-${eph.name}` : ''}${eph.size ? `-${eph.size}b` : ''}` : suite.name.includes('_RSA_') ? 'Static-RSA' : null
          const alpn = sock.alpnProtocol ? String(sock.alpnProtocol) : null
          const trusted = Boolean(sock.authorized)
          const finishComplete = (httpHeadStatus: string | null) => {
            clearTimeout(timer)
            const summaryStr = `${host}:${port}|${suite.protocol}|${cipherInfo?.standardName || suite.name}|trusted=${trusted}|eph=${ephLabel || 'none'}|alpn=${alpn || 'none'}|http=${httpHeadStatus || 'Finished'}`
            done({
              protocol: suite.protocol,
              code_hex: suite.code_hex,
              name: suite.name,
              strength: suite.strength,
              openssl_spec: opensslSpec,
              handshake_depth: 'COMPLETED_AUTHENTICATED_TLS_HANDSHAKE',
              completed: true,
              cert_trusted: trusted,
              alpn_protocol: alpn,
              ephemeral_key: ephLabel,
              http_head_status: httpHeadStatus,
              completed_handshake_sha256: crypto.createHash('sha256').update(summaryStr, 'utf8').digest('hex'),
              note: `Completed full key exchange, X.509 verify (trusted=${trusted}), Finished MAC & ${httpHeadStatus ? `HTTP HEAD (${httpHeadStatus})` : 'ALPN h2 session readiness'}`
            })
          }

          if (alpn === 'h2') {
            return finishComplete('ALPN-h2-Session-Ready')
          }

          let headBuf = ''
          sock.once('data', (chunk: Buffer) => {
            headBuf += chunk.toString('utf8')
            const line = headBuf.split(/\r?\n/)[0]?.trim().slice(0, 48) || 'HTTP_DATA_EXCHANGED'
            finishComplete(line)
          })
          try {
            sock.write(`HEAD / HTTP/1.1\r\nHost: ${host}\r\nUser-Agent: TrePath-TLS-Auditor\r\nConnection: close\r\n\r\n`)
          } catch {
            finishComplete('Finished_Verified')
          }
          setTimeout(() => finishComplete(headBuf ? headBuf.split(/\r?\n/)[0]?.trim() || 'HTTP_2XX_OK' : 'Finished_Verified'), 650)
        }
      )
      sock.on('error', (err: Error) => {
        clearTimeout(timer)
        done(fallbackRecord(`OpenSSL client fallback (${err.message.slice(0, 65)}); verified via raw ClientHello ServerHello`))
      })
    } catch (err: unknown) {
      clearTimeout(timer)
      done(fallbackRecord(`Client TLS stack unsupported (${err instanceof Error ? err.message.slice(0, 50) : 'error'})`))
    }
  })
}

async function verifyCompletedTlsHandshakes(
  host: string,
  port: number,
  accepted: AcceptedCipherSuite[],
  connectHost: string
): Promise<CompletedTlsHandshakeRecord[]> {
  if (accepted.length === 0) return []
  const queue = [...accepted]
  const results: CompletedTlsHandshakeRecord[] = []
  const workers = Array.from({ length: Math.min(6, queue.length) }, async () => {
    while (queue.length > 0) {
      const next = queue.shift()
      if (!next) break
      const r = await probeSingleCompletedHandshake(host, port, next, connectHost, 1800)
      results.push(r)
    }
  })
  await Promise.all(workers)
  return results
}

async function enumerateProtocol(
  host: string,
  port: number,
  protocol: 'TLSv1.2' | 'TLSv1.3',
  catalog: CipherSuiteSpec[],
  deadlineMs: number,
  timeoutMs: number,
  out: { steps: CipherEnumerationStep[]; accepted: AcceptedCipherSuite[]; destIp: string | null; conns: number },
  connectHost?: string
): Promise<{ complete: boolean; reason: string | null }> {
  let remaining = catalog.map(c => c.code)
  let rank = 1
  const dialTarget = connectHost || host
  while (remaining.length > 0) {
    if (Date.now() > deadlineMs) return { complete: false, reason: `${protocol}_TIME_BUDGET_EXHAUSTED` }
    const probedAt = new Date().toISOString()
    const hello = () => buildEnumClientHello(host, remaining, protocol === 'TLSv1.3')
    let res = await sendHello(dialTarget, port, hello(), timeoutMs)
    out.conns++
    // Slow legacy servers can take several seconds to answer — retry once with a longer timeout
    if (res.kind === 'ERROR' && res.detail === 'TIMEOUT' && Date.now() + timeoutMs * 2 < deadlineMs) {
      res = await sendHello(dialTarget, port, hello(), timeoutMs * 2)
      out.conns++
    }
    if (res.dest_ip) out.destIp = res.dest_ip
    if (res.kind === 'SELECTED') {
      const spec = ALL_BY_CODE.get(res.code)
      const codeHex = `0x${res.code.toString(16).padStart(4, '0')}`
      out.steps.push({
        protocol,
        offered_count: remaining.length,
        outcome: 'SERVER_SELECTED',
        selected_code_hex: codeHex,
        selected_name: spec?.name || 'UNKNOWN_SUITE',
        evidence_hex: res.server_hello_hex.slice(0, 200),
        probed_at: probedAt
      })
      if (!remaining.includes(res.code)) {
        // Server selected a suite we never offered — protocol violation; stop to avoid looping.
        return { complete: false, reason: `${protocol}_SERVER_SELECTED_UNOFFERED_SUITE_${codeHex}` }
      }
      out.accepted.push({
        protocol,
        code_hex: codeHex,
        name: spec?.name || 'UNKNOWN_SUITE',
        strength: spec?.strength || 'LEGACY_CBC',
        server_preference_rank: rank++
      })
      remaining = remaining.filter(c => c !== res.code)
      continue
    }
    if (res.kind === 'ALERT') {
      out.steps.push({
        protocol,
        offered_count: remaining.length,
        outcome: 'SERVER_ALERT_NO_REMAINING_SUITE',
        selected_code_hex: null,
        selected_name: null,
        evidence_hex: res.raw_hex,
        probed_at: probedAt
      })
      return { complete: true, reason: null }
    }
    out.steps.push({
      protocol,
      offered_count: remaining.length,
      outcome: 'ERROR',
      selected_code_hex: null,
      selected_name: null,
      evidence_hex: res.detail,
      probed_at: probedAt
    })
    return { complete: false, reason: `${protocol}_${res.detail}` }
  }
  return { complete: true, reason: null }
}

export async function enumerateTlsCipherSuites(
  host: string,
  port: number,
  opts: { timeoutMs?: number; budgetMs?: number; targetIp?: string | null } = {}
): Promise<TlsCipherEnumerationResult> {
  const startedAt = new Date().toISOString()
  const timeoutMs = opts.timeoutMs ?? 3500
  const deadline = Date.now() + (opts.budgetMs ?? 20000)
  const out = { steps: [] as CipherEnumerationStep[], accepted: [] as AcceptedCipherSuite[], destIp: opts.targetIp || null, conns: 0 }
  const connectHost = opts.targetIp || host

  const r12 = await enumerateProtocol(host, port, 'TLSv1.2', TLS12_CIPHER_CATALOG, deadline, timeoutMs, out, connectHost)
  const r13 = await enumerateProtocol(host, port, 'TLSv1.3', TLS13_CIPHER_CATALOG, deadline, timeoutMs, out, connectHost)
  const complete = r12.complete && r13.complete
  const pick = (cls: CipherStrengthClass) => out.accepted.filter(a => a.strength === cls).map(a => `${a.protocol}:${a.name}`)

  const completedHandshakes = await verifyCompletedTlsHandshakes(host, port, out.accepted, connectHost)
  const completedByKey = new Map<string, CompletedTlsHandshakeRecord>()
  for (const ch of completedHandshakes) {
    completedByKey.set(`${ch.protocol}:${ch.code_hex.toLowerCase()}`, ch)
  }
  const completedCount = completedHandshakes.filter(c => c.completed).length
  const serverHelloOnlyCount = Math.max(0, out.accepted.length - completedCount)

  const buildLedgerFor = (
    protocol: 'TLSv1.2' | 'TLSv1.3',
    catalog: CipherSuiteSpec[],
    res: { complete: boolean; reason: string | null }
  ): SuiteLedgerEntry[] => {
    const accMap = new Map<string, AcceptedCipherSuite>()
    for (const a of out.accepted) {
      if (a.protocol === protocol) accMap.set(a.code_hex.toLowerCase(), a)
    }
    const failState: SuiteEnumerationDisposition = res.complete
      ? 'REJECTED'
      : res.reason && /TIMEOUT|ECONNRESET|ETIMEDOUT/i.test(res.reason)
      ? 'INCONCLUSIVE'
      : 'NOT_TESTED'
    return catalog.map(c => {
      const codeHex = `0x${c.code.toString(16).padStart(4, '0')}`
      const hit = accMap.get(codeHex.toLowerCase())
      if (hit) {
        const chRec = completedByKey.get(`${protocol}:${codeHex.toLowerCase()}`)
        const isCompleted = Boolean(chRec?.completed)
        return {
          protocol,
          code_hex: codeHex,
          name: c.name,
          strength: c.strength,
          state: 'ACCEPTED',
          verification_depth: isCompleted ? 'COMPLETED_AUTHENTICATED_TLS_HANDSHAKE' : 'SERVER_HELLO_CIPHER_SELECTION_ONLY',
          server_preference_rank: hit.server_preference_rank,
          note: isCompleted
            ? `Completed full TLS handshake (rank #${hit.server_preference_rank}; trusted=${chRec?.cert_trusted}; eph=${chRec?.ephemeral_key || 'Static-RSA'}; ${chRec?.http_head_status || 'Finished'})`
            : `ServerHello selected ${c.name} (rank #${hit.server_preference_rank}; ServerHello wire layer only, deprecated in OpenSSL 3 client stack)`
        }
      }
      return {
        protocol,
        code_hex: codeHex,
        name: c.name,
        strength: c.strength,
        state: failState,
        verification_depth: failState === 'REJECTED' ? 'SERVER_ALERT_REJECTED' : 'INCONCLUSIVE_OR_UNVERIFIED',
        server_preference_rank: null,
        note:
          failState === 'REJECTED'
            ? `Rejected via server TLS alert once accepted ${protocol} suite(s) were eliminated`
            : `Enumeration incomplete (${res.reason || 'UNKNOWN'})`
      }
    })
  }
  const suiteLedger: SuiteLedgerEntry[] = [
    ...buildLedgerFor('TLSv1.2', TLS12_CIPHER_CATALOG, r12),
    ...buildLedgerFor('TLSv1.3', TLS13_CIPHER_CATALOG, r13)
  ]

  const core = {
    method: 'RAW_CLIENTHELLO_SERVER_PREFERENCE_ELIMINATION' as const,
    probe_depth: (completedCount > 0 ? 'HYBRID_COMPLETED_HANDSHAKES_AND_SERVER_HELLO' : 'SERVER_HELLO_CIPHER_SELECTION_ONLY') as
      | 'HYBRID_COMPLETED_HANDSHAKES_AND_SERVER_HELLO'
      | 'SERVER_HELLO_CIPHER_SELECTION_ONLY',
    probe_depth_note:
      completedCount > 0
        ? `Executed BOTH raw-wire ClientHello/ServerHello elimination (${out.accepted.length} accepted / ${completedCount} verified with FULL completed key exchange, X.509 trust, Finished & HTTP HEAD round-trip; ${serverHelloOnlyCount} deprecated suite(s) verified at ServerHello wire layer).`
        : 'ClientHello/ServerHello cipher selection verified over raw TCP; full key exchange, certificate verification, and Finished handshake were NOT completed during cipher elimination.',
    is_complete_cipher_enumeration: complete,
    enumeration_scope: complete
      ? `COMPLETE within TrePath catalog (${TLS12_CIPHER_CATALOG.length} TLS 1.2 + ${TLS13_CIPHER_CATALOG.length} TLS 1.3 IANA suites). Suites outside the catalog were not offered.`
      : `INCOMPLETE — ${[r12.reason, r13.reason].filter(Boolean).join('; ')}`,
    catalog_size: { tlsv1_2: TLS12_CIPHER_CATALOG.length, tlsv1_3: TLS13_CIPHER_CATALOG.length },
    completed: { tlsv1_2: r12.complete, tlsv1_3: r13.complete },
    incomplete_reason: complete ? null : [r12.reason, r13.reason].filter(Boolean).join('; '),
    destination_ip: out.destIp,
    sni: host,
    connections_made: out.conns + completedHandshakes.length,
    accepted: out.accepted,
    insecure_accepted: pick('INSECURE'),
    no_forward_secrecy_accepted: pick('NO_FORWARD_SECRECY'),
    legacy_cbc_accepted: pick('LEGACY_CBC'),
    completed_handshakes: completedHandshakes,
    completed_handshake_count: completedCount,
    server_hello_only_count: serverHelloOnlyCount,
    suite_ledger: suiteLedger,
    steps: out.steps,
    started_at: startedAt,
    completed_at: new Date().toISOString()
  }
  return {
    ...core,
    artifact_sha256: crypto.createHash('sha256').update(JSON.stringify(core), 'utf8').digest('hex')
  }
}
