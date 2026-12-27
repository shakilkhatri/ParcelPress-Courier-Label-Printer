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
      // Inline compiled JS and CSS into dist/index.html and build/index.html so the
      // production build is a single self-contained offline HTML file with zero external dependencies.
      {
        name: 'inline-single-file-html-build',
        apply: 'build',
        enforce: 'post',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const indexPath = path.join(distDir, 'index.html');
          if (!fs.existsSync(indexPath)) {
            return;
          }
          let html = fs.readFileSync(indexPath, 'utf-8');

          // Inline stylesheet links
          html = html.replace(
            /<link\s+[^>]*rel=["']stylesheet["'][^>]*href=["']([^"']+)["'][^>]*>/gi,
            (match, href: string) => {
              if (/^https?:\/\//i.test(href)) return match;
              const assetPath = path.join(distDir, href.replace(/^\//, ''));
              if (!fs.existsSync(assetPath)) return match;
              const css = fs.readFileSync(assetPath, 'utf-8');
              return `<style>${css}</style>`;
            },
          );

          // Inline local module script tags
          html = html.replace(
            /<script\s+[^>]*src=["']([^"']+)["'][^>]*><\/script>/gi,
            (match, src: string) => {
              if (/^https?:\/\//i.test(src)) return match;
              const assetPath = path.join(distDir, src.replace(/^\//, ''));
              if (!fs.existsSync(assetPath)) return match;
              const js = fs.readFileSync(assetPath, 'utf-8').replace(/<\/script>/gi, '<\\/script>');
              return `<script type="module">${js}</script>`;
            },
          );

          fs.writeFileSync(indexPath, html, 'utf-8');

          // Also emit a standalone single-file HTML into /build/index.html
          const buildDir = path.resolve(__dirname, 'build');
          fs.mkdirSync(buildDir, {recursive: true});
          fs.writeFileSync(path.join(buildDir, 'index.html'), html, 'utf-8');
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
