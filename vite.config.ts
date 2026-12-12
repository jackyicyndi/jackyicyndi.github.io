import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Vite 配置：开发服务器端口固定成 5173，方便记住预览地址。
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    // 默认只接受 localhost 的 Host 头；用隧道临时分享给别人时，
    // 需要把隧道域名加进来，否则会返回 403 Blocked request。
    allowedHosts: ['.app.lhr.life', '.trycloudflare.com'],
    watch: {
      // Windows 上编辑器保存时会产生临时文件/隐藏目录，被文件监听器抓到会报
      // EBUSY 并让整个 dev server 直接退出。这里统一忽略掉，避免踩坑。
      ignored: ['**/.*', '**/.*.tmpdir/**', '**/node_modules/**'],
    },
  },
  // 打包后用 `vite preview` 出来的静态站点，也允许隧道域名访问。
  preview: {
    port: 4173,
    strictPort: true,
    allowedHosts: ['.app.lhr.life', '.trycloudflare.com'],
  },
})
