import { AwsClient } from 'aws4fetch'

const fail = (status: number) => Object.assign(new Error(`r2 ${status}`), { endpoint: 'storage', status }) // endpoint and status reach the log and last_error ('r2' would be dropped for its digit)

// Cloudflare R2 over the S3 API. Keys are relative paths such as fit/<id>.zip. Errors carry only the status.
export class R2 {
  private c: AwsClient
  private base: string
  private f: typeof fetch
  constructor(o: { accountId: string; bucket: string; accessKeyId: string; secretAccessKey: string; fetch?: typeof fetch }) {
    this.c = new AwsClient({ accessKeyId: o.accessKeyId, secretAccessKey: o.secretAccessKey, service: 's3', region: 'auto' })
    this.base = `https://${o.accountId}.r2.cloudflarestorage.com/${o.bucket}`
    this.f = o.fetch ?? fetch
  }
  private async send(method: string, key: string, body?: Uint8Array) {
    let r: Response
    for (let i = 0; ; i++) { // R2 returns the odd transient 5xx
      r = await this.f(await this.c.sign(`${this.base}/${key}`, { method, body: body as BodyInit | undefined }))
      if (r.status < 500 || i === 2) return r
      await new Promise((ok) => setTimeout(ok, 500 * (i + 1)))
    }
  }
  async exists(key: string) {
    const r = await this.send('HEAD', key)
    if (r.status === 404) return false
    if (!r.ok) throw fail(r.status)
    return true
  }
  async get(key: string) {
    const r = await this.send('GET', key)
    if (r.status === 404) return null
    if (!r.ok) throw fail(r.status)
    return new Uint8Array(await r.arrayBuffer())
  }
  async put(key: string, body: Uint8Array) {
    const r = await this.send('PUT', key, body)
    if (!r.ok) throw fail(r.status)
  }
}
