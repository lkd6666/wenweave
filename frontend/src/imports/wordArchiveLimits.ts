import JSZip from 'jszip'

export async function checkWordExpansion(buffer: ArrayBuffer): Promise<void> {
  const zip = await JSZip.loadAsync(buffer)
  const entries = Object.values(zip.files).filter((entry) => !entry.dir)
  if (entries.length > 2_000) throw new Error('Word 文件包含过多压缩条目')
  let total = 0
  for (const entry of entries) {
    const limit = /\.(?:xml|rels)$/i.test(entry.name) ? 8 * 1024 * 1024 : 50 * 1024 * 1024
    // JSZip exposes the browser stream at runtime but omits it from JSZipObject's types.
    const stream = (entry as JSZip.JSZipObject & {
      internalStream(kind: 'uint8array'): JSZip.JSZipStreamHelper<Uint8Array>
    }).internalStream('uint8array')
    await new Promise<void>((resolve, reject) => {
      let size = 0
      stream.on('data', (chunk) => {
        size += chunk.byteLength
        total += chunk.byteLength
        if (size > limit || total > 150 * 1024 * 1024) {
          stream.pause()
          reject(new Error('Word 文件解压后超过大小限制'))
        }
      }).on('end', resolve).on('error', reject).resume()
    })
  }
}
