import { defineConfig } from 'vite'
import { devtools } from '@tanstack/devtools-vite'

import { tanstackRouter } from '@tanstack/router-plugin/vite'

import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { twd } from 'twd-js/vite-plugin';
import istanbul from 'vite-plugin-istanbul';

// CI=true instruments the dev server for coverage. TanStack's dev-only transforms
// would distort it: code splitting hides the route components, and console piping
// adds its own code to the entry files.
const config = defineConfig(({ command }) => {
  const coverage = command === 'serve' && Boolean(process.env.CI)

  return {
    resolve: { tsconfigPaths: true },
    server: {
      proxy: {
        '/api': {
          target: 'http://localhost:3001',
          changeOrigin: true,
        },
      },
    },
    plugins: [
      devtools({ consolePiping: { enabled: !coverage } }),
      tailwindcss(),
      twd({
        testFilePattern: '/**/*.twd.test.{ts,tsx}',
        open: true,
        position: 'left',
        search: true, // filter box
        pace: true, // speed selector
      }),
      tanstackRouter({ target: 'react', autoCodeSplitting: !coverage }),
      viteReact(),
      istanbul({
        include: 'src/*',
        exclude: ['node_modules', '**/*.twd.test.ts'],
        requireEnv: !process.env.CI,
        extension: ['.ts', '.tsx'],
        checkProd: false,
      }),
    ],
  }
})

export default config
