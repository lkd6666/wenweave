import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

interface LayoutCaptureDownloadMetadata {
  file_name?: unknown
}

function layoutCaptureExtensionDownloadUrl() {
  try {
    const metadata = JSON.parse(readFileSync(
      new URL('./public/downloads/layout-capture-extension.json', import.meta.url),
      'utf8',
    )) as LayoutCaptureDownloadMetadata
    if (typeof metadata.file_name === 'string'
      && /^layout-capture-extension-[0-9]+(?:\.[0-9]+){0,3}\.zip$/.test(metadata.file_name)) {
      return `/downloads/${metadata.file_name}`
    }
  } catch {
    // The extension build runs before production Vite builds; development can use the stable fallback.
  }
  return '/downloads/layout-capture-extension.zip'
}

import type { Plugin } from 'vite'

const WECHAT_COMPLIANCE_VIRTUAL_ID = 'virtual:wechat-compliance-bundle'
const RESOLVED_WECHAT_COMPLIANCE_VIRTUAL_ID = `\0${WECHAT_COMPLIANCE_VIRTUAL_ID}`
const WECHAT_COMPLIANCE_BUNDLE_PATH = fileURLToPath(
  new URL('../_third_party/verify-article-structure-spec/cli/dist/verify-article-structure.browser.js', import.meta.url),
)

function wechatComplianceBundlePlugin(): Plugin {
  return {
    name: 'wechat-compliance-bundle',
    resolveId(id) {
      if (id === WECHAT_COMPLIANCE_VIRTUAL_ID) return RESOLVED_WECHAT_COMPLIANCE_VIRTUAL_ID
      return null
    },
    load(id) {
      if (id !== RESOLVED_WECHAT_COMPLIANCE_VIRTUAL_ID) return null
      const source = readFileSync(WECHAT_COMPLIANCE_BUNDLE_PATH, 'utf8')
      return `export default ${JSON.stringify(source)};`
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), wechatComplianceBundlePlugin()],
  define: {
    __LAYOUT_CAPTURE_EXTENSION_DOWNLOAD_URL__: JSON.stringify(layoutCaptureExtensionDownloadUrl()),
  },
  server: {
    port: 5173,
    proxy: {
      // 开发环境下把 /api 请求转发给本机 FastAPI 后端，避免手动配置 CORS 域名。
      '/api': {
        // 默认指向本项目启动的 MySQL 后端；需要覆盖时设置 VITE_API_PROXY_TARGET。
        target: process.env.VITE_API_PROXY_TARGET ?? 'http://127.0.0.1:8002',
        changeOrigin: true,
      },
    },
  },
  build: {
    // 生产构建输出到 frontend/dist，由后端 FastAPI 的 StaticFiles 挂载托管，实现单体部署。
    outDir: 'dist',
  },
})
