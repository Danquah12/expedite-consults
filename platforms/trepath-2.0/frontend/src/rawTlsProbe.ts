import net from 'node:net'
import tls from 'node:tls'
import crypto from 'node:crypto'
import { TREPATH_BUILD_MANIFEST } from './buildManifest.js'

/**
 * TrePath — Raw-Wire TLS/X.509 Protocol, Cipher & Certificate Security Auditor
 * (TP-02, TP-03 / P1-03 / TP222-AT-011 / TP224-AT-007 & TP224-AT-008).
 *
 * Strictly separates:
 *   - Outbound ClientHello hex & offered protocol version
 *   - Parsed inbound TLS record bytes (e.g. 7-byte alert 0x15030100020246)
 *   - Any trailing non-TLS wire bytes returned by edge proxies (e.g. 0x485454502f302e3020 -> "HTTP/0.0 ")
 * Also evaluates TLS 1.0–1.3 protocol matrix, weak cipher suites, X.509 key strength,
 * OCSP stapling / AIA / CRL pointers, and embedded Certificate Transparency SCTs.
 */

export type TlsProtocolProbeState =
  | 'SERVER_REJECTED_PROTOCOL'
  | 'CLIENT_PROTOCOL_DISABLED'
  | 'HANDSHAKE_SUCCEEDED'
  | 'NETWORK_FAILURE'
  | 'INCONCLUSIVE'
  | 'NOT_TESTED'

export interface ParsedTlsInboundWire {
  record_type_byte: number | null
  parsed_tls_record_version: string | null
  parsed_tls_record_length: number | null
  parsed_tls_record_hex: string
  trailing_wire_bytes_hex: string
  trailing_wire_bytes_ascii: string
  raw_inbound_hex: string
}

export interface RawTlsWireProbeRecord {
  auditor_version?: string
  target_version: 'TLSv1.0' | 'TLSv1.1'
  offered_tls_version: string
  sni_hostname: string
  destination_ip: string | null
  destination_port: number
  state: TlsProtocolProbeState
  bytes_sent: number
  bytes_received: number
  outbound_client_hello_hex: string
  server_record_type: string
  server_alert_code: number | null
  server_alert_name: string | null
  parsed_tls_record_version: string | null
  parsed_tls_record_length: number | null
  parsed_tls_record_hex: string
  trailing_wire_bytes_hex: string
  trailing_wire_bytes_ascii: string
  raw_inbound_hex: string
  raw_response_hex: string
  evidence_note: string
  probed_at: string
}

const TLS_ALERT_NAMES: Record<number, string> = {
  0: 'close_notify',
  10: 'unexpected_message',
  20: 'bad_record_mac',
  40: 'handshake_failure',
  42: 'bad_certificate',
  47: 'illegal_parameter',
  50: 'decode_error',
  70: 'protocol_version',
  71: 'insufficient_security',
  80: 'internal_error',
  112: 'unrecognized_name'
}

export function parseTlsInboundBuffer(buf: Buffer): ParsedTlsInboundWire {
  const rawInboundHex = buf.subarray(0, 64).toString('hex')
  if (buf.length >= 5 && (buf[0] === 0x15 || buf[0] === 0x16 || buf[0] === 0x14 || buf[0] === 0x17)) {
    const verHex = `0x${buf[1].toString(16).padStart(2, '0')}${buf[2].toString(16).padStart(2, '0')}`
    const recLen = buf.readUInt16BE(3)
    const recEnd = Math.min(buf.length, 5 + recLen)
    const parsedRecHex = buf.subarray(0, recEnd).toString('hex')
    const trailingBuf = buf.subarray(recEnd)
    const trailingHex = trailingBuf.subarray(0, 48).toString('hex')
    const trailingAscii = Array.from(trailingBuf.subarray(0, 48))
      .map(b => (b >= 0x20 && b <= 0x7e ? String.fromCharCode(b) : '.'))
      .join('')
    return {
      record_type_byte: buf[0],
      parsed_tls_record_version: verHex,
      parsed_tls_record_length: recLen,
      parsed_tls_record_hex: parsedRecHex,
      trailing_wire_bytes_hex: trailingHex,
      trailing_wire_bytes_ascii: trailingAscii,
      raw_inbound_hex: rawInboundHex
    }
  }
  return {
    record_type_byte: buf.length > 0 ? buf[0] : null,
    parsed_tls_record_version: null,
    parsed_tls_record_length: null,
    parsed_tls_record_hex: '',
    trailing_wire_bytes_hex: buf.subarray(0, 48).toString('hex'),
    trailing_wire_bytes_ascii: Array.from(buf.subarray(0, 48))
      .map(b => (b >= 0x20 && b <= 0x7e ? String.fromCharCode(b) : '.'))
      .join(''),
    raw_inbound_hex: rawInboundHex
  }
}

/**
 * Builds a minimal standards-compliant TLS 1.0 (0x0301) or TLS 1.1 (0x0302) ClientHello
 * with SNI extension and wide legacy cipher suite list.
 */
function buildRawClientHello(hostname: string, major: number, minor: number): Buffer {
  const randomBytes = crypto.randomBytes(32)

  const cipherSuites = Buffer.from([
    0xc0, 0x14, // TLS_ECDHE_RSA_WITH_AES_256_CBC_SHA
    0xc0, 0x13, // TLS_ECDHE_RSA_WITH_AES_128_CBC_SHA
    0xc0, 0x0a, // TLS_ECDHE_ECDSA_WITH_AES_256_CBC_SHA
    0xc0, 0x09, // TLS_ECDHE_ECDSA_WITH_AES_128_CBC_SHA
    0x00, 0x35, // TLS_RSA_WITH_AES_256_CBC_SHA
    0x00, 0x2f, // TLS_RSA_WITH_AES_128_CBC_SHA
    0x00, 0x0a  // TLS_RSA_WITH_3DES_EDE_CBC_SHA
  ])

  const hostBuf = Buffer.from(hostname, 'ascii')
  const sniEntry = Buffer.alloc(3 + hostBuf.length)
  sniEntry[0] = 0x00
  sniEntry.writeUInt16BE(hostBuf.length, 1)
  hostBuf.copy(sniEntry, 3)

  const sniList = Buffer.alloc(2 + sniEntry.length)
  sniList.writeUInt16BE(sniEntry.length, 0)
  sniEntry.copy(sniList, 2)

  const sniExt = Buffer.alloc(4 + sniList.length)
  sniExt.writeUInt16BE(0x0000, 0)
  sniExt.writeUInt16BE(sniList.length, 2)
  sniList.copy(sniExt, 4)

  const groupsExt = Buffer.from([0x00, 0x0a, 0x00, 0x06, 0x00, 0x04, 0x00, 0x17, 0x00, 0x18])
  const ecFmtExt = Buffer.from([0x00, 0x0b, 0x00, 0x02, 0x01, 0x00])

  const extensions = Buffer.concat([sniExt, groupsExt, ecFmtExt])
  const extBlock = Buffer.alloc(2 + extensions.length)
  extBlock.writeUInt16BE(extensions.length, 0)
  extensions.copy(extBlock, 2)

  const csLen = Buffer.alloc(2)
  csLen.writeUInt16BE(cipherSuites.length, 0)

  const helloBody = Buffer.concat([
    Buffer.from([major, minor]),
    randomBytes,
    Buffer.from([0x00]),
    csLen,
    cipherSuites,
    Buffer.from([0x01, 0x00]),
    extBlock
  ])

  const hsHdr = Buffer.from([
    0x01,
    (helloBody.length >> 16) & 0xff,
    (helloBody.length >> 8) & 0xff,
    helloBody.length & 0xff
  ])
  const hsPayload = Buffer.concat([hsHdr, helloBody])

  const recHdr = Buffer.alloc(5)
  recHdr[0] = 0x16
  recHdr[1] = major
  recHdr[2] = minor
  recHdr.writeUInt16BE(hsPayload.length, 3)

  return Buffer.concat([recHdr, hsPayload])
}

export async function probeLegacyTlsRawWire(
  hostname: string,
  port: number,
  targetVersion: 'TLSv1.0' | 'TLSv1.1',
  timeoutMs = 3000,
  targetIp?: string | null
): Promise<RawTlsWireProbeRecord> {
  const probedAt = new Date().toISOString()
  const minor = targetVersion === 'TLSv1.0' ? 0x01 : 0x02
  const offeredLabel = `${targetVersion} (0x030${minor})`
  const clientHello = buildRawClientHello(hostname, 0x03, minor)
  const clientHelloHex = clientHello.toString('hex')
  const dialHost = targetIp || hostname

  return new Promise(resolve => {
    let settled = false
    let sent = false
    let destIp: string | null = targetIp || null
    const chunks: Buffer[] = []

    const finish = (rec: RawTlsWireProbeRecord) => {
      if (settled) return
      settled = true
      try {
        socket.destroy()
      } catch {
        /* ignore */
      }
      resolve(rec)
    }

    const socket = net.createConnection({ host: dialHost, port })
    socket.setTimeout(timeoutMs)

    socket.on('connect', () => {
      destIp = socket.remoteAddress || null
      socket.write(clientHello, () => {
        sent = true
      })
    })

    socket.on('data', (chunk: Buffer) => {
      chunks.push(chunk)
      const buf = Buffer.concat(chunks)
      const parsed = parseTlsInboundBuffer(buf)

      if (buf.length >= 7 && buf[0] === 0x15) {
        const alertLevel = buf[5]
        const alertCode = buf[6]
        const alertName = TLS_ALERT_NAMES[alertCode] || `alert_${alertCode}`
        const isRejection = alertCode === 70 || alertCode === 40 || alertCode === 71 || alertLevel === 2
        const trailingMsg = parsed.trailing_wire_bytes_hex
          ? ` Trailing non-TLS wire bytes detected (${parsed.trailing_wire_bytes_ascii || parsed.trailing_wire_bytes_hex}) [0x${parsed.trailing_wire_bytes_hex}], preserved separately from parsed TLS record.`
          : ''
        finish({
          auditor_version: TREPATH_BUILD_MANIFEST.platform_version,
          target_version: targetVersion,
          offered_tls_version: offeredLabel,
          sni_hostname: hostname,
          destination_ip: destIp,
          destination_port: port,
          state: isRejection ? 'SERVER_REJECTED_PROTOCOL' : 'INCONCLUSIVE',
          bytes_sent: clientHello.length,
          bytes_received: buf.length,
          outbound_client_hello_hex: clientHelloHex,
          server_record_type: `TLS_ALERT (level=${alertLevel === 2 ? 'FATAL' : 'WARNING'})`,
          server_alert_code: alertCode,
          server_alert_name: alertName,
          parsed_tls_record_version: parsed.parsed_tls_record_version,
          parsed_tls_record_length: parsed.parsed_tls_record_length,
          parsed_tls_record_hex: parsed.parsed_tls_record_hex,
          trailing_wire_bytes_hex: parsed.trailing_wire_bytes_hex,
          trailing_wire_bytes_ascii: parsed.trailing_wire_bytes_ascii,
          raw_inbound_hex: parsed.raw_inbound_hex,
          raw_response_hex: parsed.parsed_tls_record_hex,
          evidence_note: `Sent raw ${offeredLabel} ClientHello (${clientHello.length}B, SNI=${hostname}, Dest=${destIp || hostname}:${port}); parsed TLS Alert ${alertCode} (${alertName}) [0x${parsed.parsed_tls_record_hex}].${trailingMsg}`,
          probed_at: probedAt
        })
      } else if (buf.length >= 6 && buf[0] === 0x16 && buf[5] === 0x02) {
        const negMajor = buf.length >= 11 ? buf[9] : buf[1]
        const negMinor = buf.length >= 11 ? buf[10] : buf[2]
        const isLegacyAccepted = negMajor === 0x03 && (negMinor === 0x01 || negMinor === 0x02)
        finish({
          auditor_version: TREPATH_BUILD_MANIFEST.platform_version,
          target_version: targetVersion,
          offered_tls_version: offeredLabel,
          sni_hostname: hostname,
          destination_ip: destIp,
          destination_port: port,
          state: isLegacyAccepted ? 'HANDSHAKE_SUCCEEDED' : 'INCONCLUSIVE',
          bytes_sent: clientHello.length,
          bytes_received: buf.length,
          outbound_client_hello_hex: clientHelloHex,
          server_record_type: `TLS_SERVER_HELLO (ver=0x0${negMajor}0${negMinor})`,
          server_alert_code: null,
          server_alert_name: null,
          parsed_tls_record_version: parsed.parsed_tls_record_version,
          parsed_tls_record_length: parsed.parsed_tls_record_length,
          parsed_tls_record_hex: parsed.parsed_tls_record_hex,
          trailing_wire_bytes_hex: parsed.trailing_wire_bytes_hex,
          trailing_wire_bytes_ascii: parsed.trailing_wire_bytes_ascii,
          raw_inbound_hex: parsed.raw_inbound_hex,
          raw_response_hex: parsed.parsed_tls_record_hex,
          evidence_note: isLegacyAccepted
            ? `Remote server ${destIp || hostname}:${port} ACCEPTED deprecated ${offeredLabel} ServerHello [0x${parsed.parsed_tls_record_hex}]!`
            : `Remote server responded with non-legacy ServerHello (0x0${negMajor}0${negMinor}) [0x${parsed.parsed_tls_record_hex}].`,
          probed_at: probedAt
        })
      }
    })

    socket.on('end', () => {
      const buf = Buffer.concat(chunks)
      const parsed = parseTlsInboundBuffer(buf)
      if (sent && buf.length === 0) {
        finish({
          auditor_version: TREPATH_BUILD_MANIFEST.platform_version,
          target_version: targetVersion,
          offered_tls_version: offeredLabel,
          sni_hostname: hostname,
          destination_ip: destIp,
          destination_port: port,
          state: 'SERVER_REJECTED_PROTOCOL',
          bytes_sent: clientHello.length,
          bytes_received: 0,
          outbound_client_hello_hex: clientHelloHex,
          server_record_type: 'TCP_FIN_AFTER_CLIENTHELLO',
          server_alert_code: null,
          server_alert_name: 'tcp_fin_close',
          parsed_tls_record_version: null,
          parsed_tls_record_length: null,
          parsed_tls_record_hex: '',
          trailing_wire_bytes_hex: '',
          trailing_wire_bytes_ascii: '',
          raw_inbound_hex: '',
          raw_response_hex: '',
          evidence_note: `Sent raw ${offeredLabel} ClientHello (${clientHello.length}B, SNI=${hostname}, Dest=${destIp || hostname}:${port}); peer closed connection cleanly via TCP FIN without ServerHello.`,
          probed_at: probedAt
        })
      } else {
        finish({
          auditor_version: TREPATH_BUILD_MANIFEST.platform_version,
          target_version: targetVersion,
          offered_tls_version: offeredLabel,
          sni_hostname: hostname,
          destination_ip: destIp,
          destination_port: port,
          state: 'INCONCLUSIVE',
          bytes_sent: sent ? clientHello.length : 0,
          bytes_received: buf.length,
          outbound_client_hello_hex: clientHelloHex,
          server_record_type: 'PARTIAL_OR_NON_TLS_CLOSE',
          server_alert_code: null,
          server_alert_name: null,
          parsed_tls_record_version: parsed.parsed_tls_record_version,
          parsed_tls_record_length: parsed.parsed_tls_record_length,
          parsed_tls_record_hex: parsed.parsed_tls_record_hex,
          trailing_wire_bytes_hex: parsed.trailing_wire_bytes_hex,
          trailing_wire_bytes_ascii: parsed.trailing_wire_bytes_ascii,
          raw_inbound_hex: parsed.raw_inbound_hex,
          raw_response_hex: parsed.parsed_tls_record_hex || parsed.raw_inbound_hex,
          evidence_note: `Connection closed with ${buf.length}B received (insufficient to establish protocol rejection source).`,
          probed_at: probedAt
        })
      }
    })

    socket.on('error', (err: NodeJS.ErrnoException) => {
      const code = String(err.code || err.message || 'SOCKET_ERROR')
      if (sent && (code === 'ECONNRESET' || code === 'EPIPE')) {
        finish({
          auditor_version: TREPATH_BUILD_MANIFEST.platform_version,
          target_version: targetVersion,
          offered_tls_version: offeredLabel,
          sni_hostname: hostname,
          destination_ip: destIp,
          destination_port: port,
          state: 'SERVER_REJECTED_PROTOCOL',
          bytes_sent: clientHello.length,
          bytes_received: 0,
          outbound_client_hello_hex: clientHelloHex,
          server_record_type: `TCP_RST_AFTER_CLIENTHELLO (${code})`,
          server_alert_code: null,
          server_alert_name: code.toLowerCase(),
          parsed_tls_record_version: null,
          parsed_tls_record_length: null,
          parsed_tls_record_hex: '',
          trailing_wire_bytes_hex: '',
          trailing_wire_bytes_ascii: '',
          raw_inbound_hex: '',
          raw_response_hex: '',
          evidence_note: `Sent raw ${offeredLabel} ClientHello (${clientHello.length}B, SNI=${hostname}, Dest=${destIp || hostname}:${port}); remote peer reset connection (${code}).`,
          probed_at: probedAt
        })
      } else {
        finish({
          auditor_version: TREPATH_BUILD_MANIFEST.platform_version,
          target_version: targetVersion,
          offered_tls_version: offeredLabel,
          sni_hostname: hostname,
          destination_ip: destIp,
          destination_port: port,
          state: 'NETWORK_FAILURE',
          bytes_sent: sent ? clientHello.length : 0,
          bytes_received: 0,
          outbound_client_hello_hex: clientHelloHex,
          server_record_type: `NETWORK_ERROR (${code})`,
          server_alert_code: null,
          server_alert_name: null,
          parsed_tls_record_version: null,
          parsed_tls_record_length: null,
          parsed_tls_record_hex: '',
          trailing_wire_bytes_hex: '',
          trailing_wire_bytes_ascii: '',
          raw_inbound_hex: '',
          raw_response_hex: '',
          evidence_note: `Network error before/during ${offeredLabel} probe: ${code}`,
          probed_at: probedAt
        })
      }
    })

    socket.on('timeout', () => {
      finish({
        auditor_version: TREPATH_BUILD_MANIFEST.platform_version,
        target_version: targetVersion,
        offered_tls_version: offeredLabel,
        sni_hostname: hostname,
        destination_ip: destIp,
        destination_port: port,
        state: sent ? 'INCONCLUSIVE' : 'NETWORK_FAILURE',
        bytes_sent: sent ? clientHello.length : 0,
        bytes_received: 0,
        outbound_client_hello_hex: clientHelloHex,
        server_record_type: 'TIMEOUT',
        server_alert_code: null,
        server_alert_name: null,
        parsed_tls_record_version: null,
        parsed_tls_record_length: null,
        parsed_tls_record_hex: '',
        trailing_wire_bytes_hex: '',
        trailing_wire_bytes_ascii: '',
        raw_inbound_hex: '',
        raw_response_hex: '',
        evidence_note: `Timed out (${timeoutMs}ms) awaiting remote response to raw ${offeredLabel} ClientHello.`,
        probed_at: probedAt
      })
    })
  })
}

export async function probeModernTlsVersion(
  hostname: string,
  port: number,
  version: 'TLSv1.2' | 'TLSv1.3',
  timeoutMs = 2000,
  targetIp?: string | null
): Promise<{ supported: boolean; negotiated_cipher: string | null; error: string | null }> {
  return new Promise(resolve => {
    let settled = false
    const finish = (res: { supported: boolean; negotiated_cipher: string | null; error: string | null }) => {
      if (!settled) {
        settled = true
        resolve(res)
      }
    }
    try {
      const sock = tls.connect(
        {
          host: targetIp || hostname,
          port,
          servername: net.isIP(hostname) ? undefined : hostname,
          minVersion: version,
          maxVersion: version,
          rejectUnauthorized: false
        },
        () => {
          const cipher = sock.getCipher()?.name || null
          sock.destroy()
          finish({ supported: true, negotiated_cipher: cipher, error: null })
        }
      )
      sock.setTimeout(timeoutMs, () => {
        sock.destroy()
        finish({ supported: false, negotiated_cipher: null, error: 'timeout' })
      })
      sock.on('error', err => {
        sock.destroy()
        finish({ supported: false, negotiated_cipher: null, error: err.message })
      })
    } catch (err: unknown) {
      finish({ supported: false, negotiated_cipher: null, error: err instanceof Error ? err.message : 'error' })
    }
  })
}

export interface WeakCipherHandshakeTranscript {
  group: string
  offered_cipher_spec: string
  accepted: boolean
  handshake_outcome: 'ACCEPTED_WEAK_CIPHER' | 'REJECTED_BY_SERVER' | 'NOT_TESTED_CLIENT_UNSUPPORTED'
  handshake_phase?: 'SERVER_HELLO_CIPHER_SELECTION_ONLY' | 'COMPLETED_TLS_HANDSHAKE'
  tls_version_negotiated: string | null
  negotiated_cipher: string | null
  negotiated_cipher_standard_name: string | null
  destination_ip: string | null
  destination_port: number
  sni: string
  probed_at: string
  result: string
  raw_handshake_evidence: string
  probe_transcript_sha256?: string
  aggregate_artifact_sha256?: string
  artifact_sha256: string
}

export interface WeakCipherProbeSummary {
  weak_ciphers_tested: string[]
  weak_ciphers_accepted: string[]
  all_tested_weak_ciphers_rejected: boolean
  groups_not_tested_client_unsupported: string[]
  cipher_enumeration_scope: 'TARGETED_WEAK_CIPHER_GROUPS_ONLY_NOT_EXHAUSTIVE'
  tested_groups_count: number
  is_complete_cipher_enumeration: false
  per_group_results: WeakCipherHandshakeTranscript[]
  accepted_handshake_transcripts: WeakCipherHandshakeTranscript[]
}

const WEAK_CIPHER_GROUPS: Array<{ group: string; ciphers: string }> = [
  { group: '3DES / SWEET32', ciphers: 'DES-CBC3-SHA:ECDHE-RSA-DES-CBC3-SHA:EDH-RSA-DES-CBC3-SHA' },
  { group: 'RC4', ciphers: 'RC4-SHA:RC4-MD5:ECDHE-RSA-RC4-SHA' },
  { group: 'NULL / EXPORT', ciphers: 'NULL-SHA:NULL-MD5:EXP-RC4-MD5:EXP-DES-CBC-SHA' },
  { group: 'STATIC-RSA-CBC-SHA1', ciphers: 'AES128-SHA:AES256-SHA' }
]

const OPENSSL_TO_IANA_CIPHER: Record<string, string> = {
  'AES128-SHA': 'TLS_RSA_WITH_AES_128_CBC_SHA',
  'AES256-SHA': 'TLS_RSA_WITH_AES_256_CBC_SHA',
  'AES128-SHA256': 'TLS_RSA_WITH_AES_128_CBC_SHA256',
  'AES256-SHA256': 'TLS_RSA_WITH_AES_256_CBC_SHA256',
  'AES128-GCM-SHA256': 'TLS_RSA_WITH_AES_128_GCM_SHA256',
  'AES256-GCM-SHA384': 'TLS_RSA_WITH_AES_256_GCM_SHA384',
  'DES-CBC3-SHA': 'TLS_RSA_WITH_3DES_EDE_CBC_SHA',
  'ECDHE-RSA-DES-CBC3-SHA': 'TLS_ECDHE_RSA_WITH_3DES_EDE_CBC_SHA',
  'EDH-RSA-DES-CBC3-SHA': 'TLS_DHE_RSA_WITH_3DES_EDE_CBC_SHA',
  'RC4-SHA': 'TLS_RSA_WITH_RC4_128_SHA',
  'RC4-MD5': 'TLS_RSA_WITH_RC4_128_MD5',
  'ECDHE-RSA-RC4-SHA': 'TLS_ECDHE_RSA_WITH_RC4_128_SHA',
  'NULL-SHA': 'TLS_RSA_WITH_NULL_SHA',
  'NULL-MD5': 'TLS_RSA_WITH_NULL_MD5',
  'EXP-RC4-MD5': 'TLS_RSA_EXPORT_WITH_RC4_40_MD5',
  'EXP-DES-CBC-SHA': 'TLS_RSA_EXPORT_WITH_DES40_CBC_SHA'
}

/** Canonicalizes OpenSSL or group-prefixed cipher labels into `TLSv1.x:IANA_NAME`. */
export function canonicalizeWeakCipherLabel(raw: string, defaultProto = 'TLSv1.2'): string {
  const s = String(raw || '').trim()
  if (!s) return s
  const colonIdx = s.indexOf(':')
  let proto = defaultProto
  let cipherPart = s
  if (colonIdx > 0) {
    const prefix = s.slice(0, colonIdx)
    cipherPart = s.slice(colonIdx + 1)
    if (/^TLSv1\.[0-3]$/.test(prefix)) {
      proto = prefix
    }
  }
  const canonical = OPENSSL_TO_IANA_CIPHER[cipherPart] || cipherPart
  return `${proto}:${canonical}`
}

function probeCipherGroup(
  hostname: string,
  port: number,
  group: string,
  ciphers: string,
  timeoutMs = 1800,
  targetIp?: string | null
): Promise<WeakCipherHandshakeTranscript> {
  const probedAt = new Date().toISOString()
  const sni = hostname
  const dialHost = targetIp || hostname
  return new Promise(resolve => {
    let settled = false
    const finish = (r: WeakCipherHandshakeTranscript) => {
      if (!settled) {
        settled = true
        resolve(r)
      }
    }
    const finalizeTranscript = (partial: Omit<WeakCipherHandshakeTranscript, 'artifact_sha256'>): WeakCipherHandshakeTranscript => {
      const probeSha = crypto
        .createHash('sha256')
        .update(JSON.stringify({ ...partial, probed_at: partial.probed_at }), 'utf8')
        .digest('hex')
      return {
        ...partial,
        handshake_phase: 'COMPLETED_TLS_HANDSHAKE',
        probe_transcript_sha256: probeSha,
        aggregate_artifact_sha256: probeSha,
        artifact_sha256: probeSha
      }
    }

    try {
      const sock = tls.connect(
        {
          host: dialHost,
          port,
          servername: net.isIP(hostname) ? undefined : hostname,
          minVersion: 'TLSv1.2',
          maxVersion: 'TLSv1.2',
          ciphers,
          rejectUnauthorized: false
        },
        () => {
          const cipherInfo = sock.getCipher()
          const name = cipherInfo?.name || 'UNKNOWN'
          const standardName = (cipherInfo as any)?.standardName || null
          const negotiatedProto = sock.getProtocol() || 'TLSv1.2'
          const destIp = sock.remoteAddress || null
          const peerCert = sock.getPeerCertificate(false)
          const fp256 = peerCert?.fingerprint256 || 'N/A'
          sock.destroy()
          const rawEvidence = `Dedicated Weak-Cipher TLS Handshake: SNI=${sni} | Dest=${destIp || hostname}:${port} | OfferedGroup=${group} (${ciphers}) | NegotiatedVersion=${negotiatedProto} | NegotiatedCipher=${name}${standardName ? ` (${standardName})` : ''} | PeerCertSHA256=${fp256} | Timestamp=${probedAt}`
          finish(
            finalizeTranscript({
              group,
              offered_cipher_spec: ciphers,
              accepted: true,
              handshake_outcome: 'ACCEPTED_WEAK_CIPHER',
              tls_version_negotiated: negotiatedProto,
              negotiated_cipher: name,
              negotiated_cipher_standard_name: standardName,
              destination_ip: destIp,
              destination_port: port,
              sni,
              probed_at: probedAt,
              result: `ACCEPTED (${negotiatedProto} / ${name})`,
              raw_handshake_evidence: rawEvidence
            })
          )
        }
      )
      sock.setTimeout(timeoutMs, () => {
        const destIp = sock.remoteAddress || null
        sock.destroy()
        finish(
          finalizeTranscript({
            group,
            offered_cipher_spec: ciphers,
            accepted: false,
            handshake_outcome: 'REJECTED_BY_SERVER',
            tls_version_negotiated: null,
            negotiated_cipher: null,
            negotiated_cipher_standard_name: null,
            destination_ip: destIp,
            destination_port: port,
            sni,
            probed_at: probedAt,
            result: 'TIMEOUT_REJECTED',
            raw_handshake_evidence: `Weak-Cipher Probe Rejected/Timed Out: SNI=${sni} | Dest=${destIp || hostname}:${port} | Offered=${ciphers} | Outcome=TIMEOUT_REJECTED | Timestamp=${probedAt}`
          })
        )
      })
      sock.on('error', err => {
        const destIp = sock.remoteAddress || null
        sock.destroy()
        const errShort = err.message.slice(0, 80)
        // Local OpenSSL refused to offer the spec (no bytes reached the server) — NOT a server rejection
        const clientSide = /no cipher match|no ciphers available|unsupported|unknown cipher/i.test(err.message)
        finish(
          finalizeTranscript({
            group,
            offered_cipher_spec: ciphers,
            accepted: false,
            handshake_outcome: clientSide ? 'NOT_TESTED_CLIENT_UNSUPPORTED' : 'REJECTED_BY_SERVER',
            tls_version_negotiated: null,
            negotiated_cipher: null,
            negotiated_cipher_standard_name: null,
            destination_ip: destIp,
            destination_port: port,
            sni,
            probed_at: probedAt,
            result: clientSide ? `NOT_TESTED_CLIENT_UNSUPPORTED (${errShort.slice(0, 60)})` : `REJECTED (${errShort.slice(0, 60)})`,
            raw_handshake_evidence: clientSide
              ? `Weak-Cipher Probe NOT SENT — local TLS stack cannot offer this spec (see raw-wire cipher_enumeration for server-side result): SNI=${sni} | Offered=${ciphers} | LocalError=${errShort} | Timestamp=${probedAt}`
              : `Weak-Cipher Probe Rejected: SNI=${sni} | Dest=${destIp || hostname}:${port} | Offered=${ciphers} | Outcome=REJECTED (${errShort}) | Timestamp=${probedAt}`
          })
        )
      })
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message.slice(0, 60) : 'unsupported'
      finish(
        finalizeTranscript({
          group,
          offered_cipher_spec: ciphers,
          accepted: false,
          handshake_outcome: 'NOT_TESTED_CLIENT_UNSUPPORTED',
          tls_version_negotiated: null,
          negotiated_cipher: null,
          negotiated_cipher_standard_name: null,
          destination_ip: null,
          destination_port: port,
          sni,
          probed_at: probedAt,
          result: `NOT_TESTED_CLIENT_UNSUPPORTED (${msg})`,
          raw_handshake_evidence: `Weak-Cipher Probe NOT SENT — local TLS stack rejected offered spec: SNI=${sni} | Offered=${ciphers} | LocalError=${msg} | Timestamp=${probedAt}`
        })
      )
    }
  })
}

export async function probeWeakTlsCiphers(
  hostname: string,
  port: number,
  timeoutMs = 1800,
  targetIp?: string | null
): Promise<WeakCipherProbeSummary> {
  const perGroup = await Promise.all(WEAK_CIPHER_GROUPS.map(g => probeCipherGroup(hostname, port, g.group, g.ciphers, timeoutMs, targetIp)))
  const acceptedTranscripts = perGroup.filter(r => r.accepted)
  const accepted = Array.from(
    new Set(
      acceptedTranscripts.map(r =>
        canonicalizeWeakCipherLabel(r.negotiated_cipher_standard_name || r.negotiated_cipher || 'yes', r.tls_version_negotiated || 'TLSv1.2')
      )
    )
  )
  const notTested = perGroup.filter(r => r.handshake_outcome === 'NOT_TESTED_CLIENT_UNSUPPORTED').map(r => r.group)
  return {
    weak_ciphers_tested: WEAK_CIPHER_GROUPS.map(g => g.group).filter(g => !notTested.includes(g)),
    weak_ciphers_accepted: accepted,
    all_tested_weak_ciphers_rejected: accepted.length === 0,
    groups_not_tested_client_unsupported: notTested,
    cipher_enumeration_scope: 'TARGETED_WEAK_CIPHER_GROUPS_ONLY_NOT_EXHAUSTIVE',
    tested_groups_count: WEAK_CIPHER_GROUPS.length,
    is_complete_cipher_enumeration: false,
    per_group_results: perGroup,
    accepted_handshake_transcripts: acceptedTranscripts
  }
}

export interface X509CertificateSecuritySummary {
  public_key_algorithm: string | null
  public_key_bits: number | null
  key_strength_adequate: boolean | null
  san_count: number
  ocsp_urls: string[]
  crl_urls: string[]
  ocsp_stapling_status: 'OCSP_STAPLED_PRESENT' | 'NOT_STAPLED'
  sct_embedded_ct_present: boolean
  tls_vulnerability_preconditions: string[]
}

export function inspectX509CertificateSecurity(
  rawDer: Buffer | undefined | null,
  ocspStapledBuf: Buffer | undefined | null,
  daysRemaining: number | null,
  acceptsTls10 = false,
  weakCiphersAccepted: string[] = []
): X509CertificateSecuritySummary {
  const ocspStatus = ocspStapledBuf && ocspStapledBuf.length > 0 ? 'OCSP_STAPLED_PRESENT' : 'NOT_STAPLED'
  const preconditions: string[] = []
  if (acceptsTls10) preconditions.push('POODLE_TLS10_CBC_EXPOSURE')
  if (weakCiphersAccepted.some(c => /3DES/i.test(c))) preconditions.push('SWEET32_3DES_64BIT_BLOCK')
  if (typeof daysRemaining === 'number' && daysRemaining < 0) preconditions.push('EXPIRED_X509_CERTIFICATE')

  if (!rawDer || rawDer.length === 0) {
    return {
      public_key_algorithm: null,
      public_key_bits: null,
      key_strength_adequate: null,
      san_count: 0,
      ocsp_urls: [],
      crl_urls: [],
      ocsp_stapling_status: ocspStatus,
      sct_embedded_ct_present: false,
      tls_vulnerability_preconditions: preconditions
    }
  }

  try {
    const cert = new crypto.X509Certificate(rawDer)
    const details = cert.publicKey.asymmetricKeyDetails || {}
    const algo = cert.publicKey.asymmetricKeyType || null
    let bits: number | null = details.modulusLength || null
    if (!bits && details.namedCurve) {
      if (/256/.test(details.namedCurve)) bits = 256
      else if (/384/.test(details.namedCurve)) bits = 384
      else if (/521/.test(details.namedCurve)) bits = 521
    }
    if (!bits && algo === 'ed25519') bits = 256

    const keyAdequate =
      algo === 'rsa'
        ? (bits ?? 0) >= 2048
        : algo === 'ec' || algo === 'ed25519' || algo === 'ed448'
        ? (bits ?? 0) >= 256
        : null

    if (keyAdequate === false) {
      preconditions.push(`WEAK_PUBLIC_KEY_${String(algo).toUpperCase()}_${bits || 0}B`)
    }

    const sanStr = cert.subjectAltName || ''
    const sanCount = sanStr ? sanStr.split(',').map(s => s.trim()).filter(Boolean).length : 0

    const infoAccess = String((cert as any).infoAccess || '')
    const ocspUrls = Array.from(infoAccess.matchAll(/OCSP\s*-\s*URI:(https?:\/\/[^\s\n]+)/gi)).map(m => m[1])
    const crlMatches = rawDer.toString('latin1').match(/https?:\/\/[A-Za-z0-9._:/-]+\.crl\b/gi) || []
    const crlUrls = Array.from(new Set(crlMatches))

    // OID 1.3.6.1.4.1.11129.2.4.2 (Certificate Transparency Embedded SCTs)
    const sctOidBytes = Buffer.from('060a2b06010401d679020402', 'hex')
    const sctPresent = rawDer.includes(sctOidBytes)

    return {
      public_key_algorithm: algo,
      public_key_bits: bits,
      key_strength_adequate: keyAdequate,
      san_count: sanCount,
      ocsp_urls: ocspUrls,
      crl_urls: crlUrls,
      ocsp_stapling_status: ocspStatus,
      sct_embedded_ct_present: sctPresent,
      tls_vulnerability_preconditions: preconditions
    }
  } catch {
    return {
      public_key_algorithm: null,
      public_key_bits: null,
      key_strength_adequate: null,
      san_count: 0,
      ocsp_urls: [],
      crl_urls: [],
      ocsp_stapling_status: ocspStatus,
      sct_embedded_ct_present: false,
      tls_vulnerability_preconditions: preconditions
    }
  }
}
