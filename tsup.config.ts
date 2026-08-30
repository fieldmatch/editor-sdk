import { defineConfig } from 'tsup'

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    client: 'src/client.tsx',
    server: 'src/server.ts',
    security: 'src/security.ts',
  },
  format: ['esm'],
  target: 'es2022',
  dts: true,
  sourcemap: true,
  clean: true,
  splitting: true,
  external: ['react', 'zod'],
  esbuildOptions(options) {
    options.jsx = 'automatic'
  },
})
