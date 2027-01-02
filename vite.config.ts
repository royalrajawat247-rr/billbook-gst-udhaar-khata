import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
      {
        name: 'inject-sw-image-precache',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const swPath = path.join(distDir, 'sw.js');
          if (!fs.existsSync(distDir) || !fs.existsSync(swPath)) {
            return;
          }

          const IMAGE_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.svg']);
          const urls = new Set<string>();

          const collectImages = (dir: string, recursive: boolean) => {
            if (!fs.existsSync(dir)) return;
            for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
              const fullPath = path.join(dir, entry.name);
              if (entry.isDirectory()) {
                if (recursive) {
                  collectImages(fullPath, true);
                }
                continue;
              }
              if (IMAGE_EXTS.has(path.extname(entry.name).toLowerCase())) {
                const rel = path.relative(distDir, fullPath).split(path.sep).join('/');
                urls.add(`/${rel}`);
              }
            }
          };

          // Collect top-level dist images, Vite-bundled assets, and public icons
          // (intentionally excludes dist/src/ unused source sprite sheets).
          collectImages(distDir, false);
          collectImages(path.join(distDir, 'assets'), true);
          collectImages(path.join(distDir, 'icons'), true);

          const sortedUrls = Array.from(urls).sort();
          const swSource = fs.readFileSync(swPath, 'utf8');
          const injected = swSource.replace(
            /const IMAGE_PRECACHE_URLS = \[[\s\S]*?\];/,
            `const IMAGE_PRECACHE_URLS = ${JSON.stringify(sortedUrls, null, 2)};`
          );
          if (injected !== swSource) {
            fs.writeFileSync(swPath, injected, 'utf8');
          }
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
