import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'fs';
import path from 'path';
import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const pkg = JSON.parse(readFileSync(path.resolve(__dirname, 'package.json'), 'utf-8')) as {
  version?: string;
};

function createVersionManifestPlugin(
  buildId: string,
  version: string,
  versionLabel: string,
): Plugin {
  const payload = JSON.stringify(
    {
      version,
      versionLabel,
      buildId,
      builtAt: new Date().toISOString(),
    },
    null,
    2,
  );

  return {
    name: 'version-manifest',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const cleanUrl = req.url?.split('?')[0] ?? '';
        if (cleanUrl === '/version.json' || cleanUrl.endsWith('/version.json')) {
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('Cache-Control', 'no-store');
          res.end(payload);
          return;
        }
        next();
      });
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: payload,
      });
    },
  };
}

function createHtmlVersionPlugin(appVersionLabel: string): Plugin {
  return {
    name: 'inject-app-version-html',
    transformIndexHtml(html: string): string {
      return html.replace(/V58 PRO/g, appVersionLabel);
    },
  };
}

export default defineConfig(() => {
  const appVersion = pkg.version ?? '58.0.0';
  const majorVersion = appVersion.split('.')[0] || '58';
  const runNumber = process.env.GITHUB_RUN_NUMBER?.trim();
  const appVersionLabel = runNumber
    ? `V${majorVersion}.${runNumber} PRO`
    : `V${majorVersion} PRO`;
  const buildId =
    process.env.GITHUB_RUN_ID ||
    process.env.GITHUB_SHA?.slice(0, 8) ||
    Date.now().toString();

  return {
    base: './',
    define: {
      __APP_BUILD_ID__: JSON.stringify(buildId),
      __APP_VERSION_LABEL__: JSON.stringify(appVersionLabel),
    },
    build: {
      outDir: 'dist',
      assetsDir: 'assets',
      rollupOptions: {
        output: {
          manualChunks: {
            firebase: ['firebase/app', 'firebase/auth', 'firebase/firestore'],
            motion: ['motion'],
            ui: ['lucide-react', '@base-ui/react'],
          },
        },
      },
    },
    plugins: [
      react(),
      tailwindcss(),
      createVersionManifestPlugin(buildId, appVersion, appVersionLabel),
      createHtmlVersionPlugin(appVersionLabel),
      VitePWA({
        registerType: 'autoUpdate',
        workbox: {
          cleanupOutdatedCaches: true,
          clientsClaim: true,
          skipWaiting: true,
          globIgnores: ['**/version.json'],
          navigateFallbackDenylist: [/\.(?:js|json|webmanifest|png|ico|css|svg)$/i],
        },
        devOptions: {
          enabled: false
        },
        manifest: {
          name: `Nómina Stellantis ${appVersionLabel}`,
          short_name: 'Nómina',
          description: 'Herramienta de cálculo y proyección de turnos',
          theme_color: '#050505',
          background_color: '#050505',
          display: 'fullscreen',
          display_override: ['fullscreen', 'standalone'],
          orientation: 'any',
          start_url: './',
          scope: './',
          icons: [
            {
              src: 'icono.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any maskable'
            },
            {
              src: 'icono.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any maskable'
            }
          ]
        }
      })
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
    },
  };
});
