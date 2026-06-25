import { defineConfig } from 'vite'
import { devtools } from '@tanstack/devtools-vite'

import { tanstackStart } from '@tanstack/react-start/plugin/vite'

import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const config = defineConfig({
  resolve: { tsconfigPaths: true },
  // Better Auth must be bundled for SSR to avoid module-resolution issues.
  ssr: { noExternal: ['@convex-dev/better-auth'] },
  plugins: [devtools(), tailwindcss(), tanstackStart(), viteReact()],
})

export default config
