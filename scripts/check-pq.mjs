/**
 * Post-quantum TLS check.
 *
 *   npm run check:pq                       # the services this site talks to
 *   npm run check:pq -- mysite.netlify.app # your live site
 *
 * For each host it attempts a TLS 1.3 handshake that offers ONLY the hybrid
 * post-quantum key exchange X25519MLKEM768 (X25519 + ML-KEM-768, FIPS 203).
 * If the handshake succeeds, traffic to that host is protected against
 * "harvest now, decrypt later" quantum attacks. Needs Node with OpenSSL 3.5+.
 */
import tls from 'node:tls'

const GROUP = 'X25519MLKEM768'
const defaults = ['api.anthropic.com', 'api.stripe.com', 'checkout.stripe.com', 'api.turso.tech']
const hosts = process.argv.slice(2).map((h) => h.replace(/^https?:\/\//, '').replace(/\/.*$/, ''))
const targets = hosts.length ? hosts : defaults

console.log(`OpenSSL ${process.versions.openssl} — testing ${GROUP}\n`)
let failed = 0
for (const host of targets) {
  const ok = await new Promise((resolve) => {
    const s = tls.connect({ host, port: 443, servername: host, ecdhCurve: GROUP, minVersion: 'TLSv1.3', timeout: 8000 }, () => {
      s.end()
      resolve(true)
    })
    s.on('error', () => resolve(false))
    s.on('timeout', () => (s.destroy(), resolve(false)))
  })
  if (!ok) failed++
  console.log(`${ok ? '✔ post-quantum' : '✘ classical only'}  ${host}`)
}
if (hosts.length && failed) process.exitCode = 1
