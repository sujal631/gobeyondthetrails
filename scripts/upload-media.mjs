// Copies the photos in media/ to the Cloudflare R2 (or any S3-compatible) bucket.
//   node --env-file=deploy/r2.env scripts/upload-media.mjs           upload what is missing
//   node scripts/upload-media.mjs --dry-run                          just list, no keys needed
import { HeadObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'

const TYPES = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.avif': 'image/avif', '.gif': 'image/gif' }
const dry = process.argv.includes('--dry-run')
const files = (await readdir('media')).filter((f) => TYPES[path.extname(f).toLowerCase()])
if (dry) {
  console.log(`${files.length} photo files would be uploaded.`)
  process.exit(0)
}

const { S3_BUCKET, S3_ENDPOINT, S3_REGION, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY } = process.env
const missing = ['S3_BUCKET', 'S3_ENDPOINT', 'S3_ACCESS_KEY_ID', 'S3_SECRET_ACCESS_KEY'].filter((k) => !process.env[k])
if (missing.length) throw new Error(`Fill in ${missing.join(', ')} in deploy/r2.env first.`)

const s3 = new S3Client({
  endpoint: S3_ENDPOINT,
  region: S3_REGION || 'auto',
  forcePathStyle: true,
  credentials: { accessKeyId: S3_ACCESS_KEY_ID, secretAccessKey: S3_SECRET_ACCESS_KEY },
})

let sent = 0
let already = 0
for (const file of files) {
  const found = await s3.send(new HeadObjectCommand({ Bucket: S3_BUCKET, Key: file })).then(
    () => true,
    (e) => {
      if (e.$metadata?.httpStatusCode === 404) return false
      throw e
    },
  )
  if (found) {
    already++
    continue
  }
  await s3.send(new PutObjectCommand({ Bucket: S3_BUCKET, Key: file, Body: await readFile(path.join('media', file)), ContentType: TYPES[path.extname(file).toLowerCase()] }))
  sent++
  process.stdout.write(`\r${sent + already} of ${files.length}`)
}
console.log(`\nDone: ${sent} uploaded, ${already} were already there.`)
