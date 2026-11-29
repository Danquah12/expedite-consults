import net from 'node:net'
import crypto from 'node:crypto'

/**
 * TrePath 2.22.0 — Raw-Wire RFC 2246 (TLS 1.0) & RFC 4346 (TLS 1.1) Protocol Rejection Verifier
 * (P0-13 / TP221-AUDIT-007 / TP222-AT-011).
 *
 * Bypasses local OpenSSL SECLEVEL=2 client restrictions by transmitting an actual raw TCP
 * TLS ClientHello record with explicit legacy version bytes (0x0301 or 0x0302) and parsing
 * the exact remote server TLS Alert Record or ServerHello returned over the wire.
 * This proves whether rejection came from the REMOTE SERVER vs LOCAL CLIENT.
 */

export type TlsProtocolProbeState =
  | 'SERVER_REJECTED_PROTOCOL'
  | 'CLIENT_PROTOCOL_DISABLED'
  | 'HANDSHAKE_SUCCEEDED'
  | 'NETWORK_FAILURE'
  | 'INCONCLUSIVE'
  | 'NOT_TESTED'

export interface RawTlsWireProbeRecord {
  target_version: 'TLSv1.0' | 'TLSv1.1'
  state: TlsProtocolProbeState
  bytes_sent: number
  bytes_received: number
  server_record_type: string
  server_alert_code: number | null
  server_alert_name: string | null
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

/**
 * Builds a minimal standards-compliant TLS 1.0 (0x0301) or TLS 1.1 (0x0302) ClientHello
 * with SNI extension and wide legacy cipher suite list so any server supporting TLS 1.0/1.1
 * will answer with ServerHello, whereas hardened servers return Fatal Alert 70 (protocol_version)
 * or 40 (handshake_failure) or terminate TCP after inspecting the ClientHello.
 */
function buildRawClientHello(hostname: string, major: number, minor: number): Buffer {
  const randomBytes = crypto.randomBytes(32)

  // Broad legacy + standard cipher suites supported by TLS 1.0/1.1 servers
  const cipherSuites = Buffer.from([
    0xc0, 0x14, // TLS_ECDHE_RSA_WITH_AES_256_CBC_SHA
    0xc0, 0x13, // TLS_ECDHE_RSA_WITH_AES_128_CBC_SHA
    0xc0, 0x0a, // TLS_ECDHE_ECDSA_WITH_AES_256_CBC_SHA
    0xc0, 0x09, // TLS_ECDHE_ECDSA_WITH_AES_128_CBC_SHA
    0x00, 0x35, // TLS_RSA_WITH_AES_256_CBC_SHA
    0x00, 0x2f, // TLS_RSA_WITH_AES_128_CBC_SHA
    0x00, 0x0a  // TLS_RSA_WITH_3DES_EDE_CBC_SHA
  ])

  // SNI extension (RFC 6066)
  const hostBuf = Buffer.from(hostname, 'ascii')
  const sniEntry = Buffer.alloc(3 + hostBuf.length)
  sniEntry[0] = 0x00 // host_name
  sniEntry.writeUInt16BE(hostBuf.length, 1)
  hostBuf.copy(sniEntry, 3)

  const sniList = Buffer.alloc(2 + sniEntry.length)
  sniList.writeUInt16BE(sniEntry.length, 0)
  sniEntry.copy(sniList, 2)

  const sniExt = Buffer.alloc(4 + sniList.length)
  sniExt.writeUInt16BE(0x0000, 0) // server_name extension
  sniExt.writeUInt16BE(sniList.length, 2)
  sniList.copy(sniExt, 4)

  // EC supported_groups (secp256r1, secp384r1)
  const groupsExt = Buffer.from([0x00, 0x0a, 0x00, 0x06, 0x00, 0x04, 0x00, 0x17, 0x00, 0x18])
  // EC point formats (uncompressed)
  const ecFmtExt = Buffer.from([0x00, 0x0b, 0x00, 0x02, 0x01, 0x00])

  const extensions = Buffer.concat([sniExt, groupsExt, ecFmtExt])
  const extBlock = Buffer.alloc(2 + extensions.length)
  extBlock.writeUInt16BE(extensions.length, 0)
  extensions.copy(extBlock, 2)

  const csLen = Buffer.alloc(2)
  csLen.writeUInt16BE(cipherSuites.length, 0)

  const helloBody = Buffer.concat([
    Buffer.from([major, minor]), // ClientHello.client_version
    randomBytes,
    Buffer.from([0x00]),         // session_id length = 0
    csLen,
    cipherSuites,
    Buffer.from([0x01, 0x00]),   // compression_methods: 1 byte, null
    extBlock
  ])

  // Handshake header (type = 0x01 ClientHello, 3-byte length)
  const hsHdr = Buffer.from([
    0x01,
    (helloBody.length >> 16) & 0xff,
    (helloBody.length >> 8) & 0xff,
    helloBody.length & 0xff
  ])
  const hsPayload = Buffer.concat([hsHdr, helloBody])

  // TLS Plaintext Record header (type = 0x16 Handshake, version = major.minor, 2-byte length)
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
  timeoutMs = 3000
): Promise<RawTlsWireProbeRecord> {
  const probedAt = new Date().toISOString()
  const minor = targetVersion === 'TLSv1.0' ? 0x01 : 0x02
  const clientHello = buildRawClientHello(hostname, 0x03, minor)

  return new Promise(resolve => {
    let settled = false
    let sent = false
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

    const socket = net.createConnection({ host: hostname, port })
    socket.setTimeout(timeoutMs)

    socket.on('connect', () => {
      socket.write(clientHello, () => {
        sent = true
      })
    })

    socket.on('data', chunk => {
      chunks.push(chunk)
      const buf = Buffer.concat(chunks)
      if (buf.length >= 7 && buf[0] === 0x15) {
        // TLS Alert Record (0x15): [type=0x15, verMajor, verMinor, lenHi, lenLo, alertLevel, alertDesc]
        const alertLevel = buf[5]
        const alertCode = buf[6]
        const alertName = TLS_ALERT_NAMES[alertCode] || `alert_${alertCode}`
        const hex = buf.subarray(0, 16).toString('hex')
        const isRejection = alertCode === 70 || alertCode === 40 || alertCode === 71 || alertLevel === 2
        finish({
          target_version: targetVersion,
          state: isRejection ? 'SERVER_REJECTED_PROTOCOL' : 'INCONCLUSIVE',
          bytes_sent: clientHello.length,
          bytes_received: buf.length,
          server_record_type: `TLS_ALERT (level=${alertLevel === 2 ? 'FATAL' : 'WARNING'})`,
          server_alert_code: alertCode,
          server_alert_name: alertName,
          raw_response_hex: hex,
          evidence_note: `Raw ${targetVersion} ClientHello (${clientHello.length}B) sent over TCP; remote server replied with TLS Alert ${alertCode} (${alertName}) [0x${hex}].`,
          probed_at: probedAt
        })
      } else if (buf.length >= 6 && buf[0] === 0x16 && buf[5] === 0x02) {
        // TLS Handshake Record (0x16) containing ServerHello (0x02)
        const negMajor = buf.length >= 11 ? buf[9] : buf[1]
        const negMinor = buf.length >= 11 ? buf[10] : buf[2]
        const hex = buf.subarray(0, 24).toString('hex')
        const isLegacyAccepted = negMajor === 0x03 && (negMinor === 0x01 || negMinor === 0x02)
        finish({
          target_version: targetVersion,
          state: isLegacyAccepted ? 'HANDSHAKE_SUCCEEDED' : 'INCONCLUSIVE',
          bytes_sent: clientHello.length,
          bytes_received: buf.length,
          server_record_type: `TLS_SERVER_HELLO (ver=0x0${negMajor}0${negMinor})`,
          server_alert_code: null,
          server_alert_name: null,
          raw_response_hex: hex,
          evidence_note: isLegacyAccepted
            ? `Remote server ACCEPTED deprecated ${targetVersion} ServerHello [0x${hex}]!`
            : `Remote server responded with non-legacy ServerHello (0x0${negMajor}0${negMinor}) [0x${hex}].`,
          probed_at: probedAt
        })
      }
    })

    socket.on('end', () => {
      const buf = Buffer.concat(chunks)
      if (sent && buf.length === 0) {
        finish({
          target_version: targetVersion,
          state: 'SERVER_REJECTED_PROTOCOL',
          bytes_sent: clientHello.length,
          bytes_received: 0,
          server_record_type: 'TCP_FIN_AFTER_CLIENTHELLO',
          server_alert_code: null,
          server_alert_name: 'tcp_fin_close',
          raw_response_hex: '',
          evidence_note: `Raw ${targetVersion} ClientHello (${clientHello.length}B) delivered; remote peer closed TCP connection immediately (TCP FIN) without ServerHello.`,
          probed_at: probedAt
        })
      } else {
        finish({
          target_version: targetVersion,
          state: 'INCONCLUSIVE',
          bytes_sent: sent ? clientHello.length : 0,
          bytes_received: buf.length,
          server_record_type: 'PARTIAL_OR_NON_TLS_CLOSE',
          server_alert_code: null,
          server_alert_name: null,
          raw_response_hex: buf.subarray(0, 16).toString('hex'),
          evidence_note: `Connection closed with ${buf.length}B received (insufficient to establish protocol rejection source).`,
          probed_at: probedAt
        })
      }
    })

    socket.on('error', (err: NodeJS.ErrnoException) => {
      const code = String(err.code || err.message || 'SOCKET_ERROR')
      if (sent && (code === 'ECONNRESET' || code === 'EPIPE')) {
        finish({
          target_version: targetVersion,
          state: 'SERVER_REJECTED_PROTOCOL',
          bytes_sent: clientHello.length,
          bytes_received: 0,
          server_record_type: `TCP_RST_AFTER_CLIENTHELLO (${code})`,
          server_alert_code: null,
          server_alert_name: code.toLowerCase(),
          raw_response_hex: '',
          evidence_note: `Raw ${targetVersion} ClientHello (${clientHello.length}B) delivered; remote peer reset TCP connection (${code}) rejecting legacy handshake.`,
          probed_at: probedAt
        })
      } else {
        finish({
          target_version: targetVersion,
          state: 'NETWORK_FAILURE',
          bytes_sent: sent ? clientHello.length : 0,
          bytes_received: 0,
          server_record_type: `NETWORK_ERROR (${code})`,
          server_alert_code: null,
          server_alert_name: null,
          raw_response_hex: '',
          evidence_note: `Network error before/during ${targetVersion} probe: ${code}`,
          probed_at: probedAt
        })
      }
    })

    socket.on('timeout', () => {
      finish({
        target_version: targetVersion,
        state: sent ? 'INCONCLUSIVE' : 'NETWORK_FAILURE',
        bytes_sent: sent ? clientHello.length : 0,
        bytes_received: 0,
        server_record_type: 'TIMEOUT',
        server_alert_code: null,
        server_alert_name: null,
        raw_response_hex: '',
        evidence_note: `Timed out (${timeoutMs}ms) awaiting remote response to raw ${targetVersion} ClientHello.`,
        probed_at: probedAt
      })
    })
  })
}
