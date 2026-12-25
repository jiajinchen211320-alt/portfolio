import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const execFileAsync = promisify(execFile);

function devPublishPlugin(): Plugin {
  return {
    name: 'dev-publish-snapshot',
    apply: 'serve',
    configureServer(server) {
      const rootDir = process.cwd();
      const pubDir = path.join(rootDir, 'public', 'published');
      const tmpDir = path.join(rootDir, '.tmp-media');

      server.middlewares.use('/__publish_snapshot_start', (_req, res) => {
        fs.mkdirSync(pubDir, { recursive: true });
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ ok: true }));
      });

      server.middlewares.use('/__publish_snapshot_asset', (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end('Method not allowed');
          return;
        }
        const urlObj = new URL(req.url || '/', 'http://localhost');
        const rawName = (urlObj.searchParams.get('name') || 'asset.bin').replace(
          /[^a-zA-Z0-9._-]/g,
          '_'
        );
        const targetPath = path.join(pubDir, rawName);
        fs.mkdirSync(pubDir, { recursive: true });

        const chunks: Buffer[] = [];
        req.on('data', (chunk: Buffer) => chunks.push(chunk));
        req.on('end', async () => {
          try {
            const buf = Buffer.concat(chunks);
            const isVideo = /\.(mp4|mov|m4v|webm)$/i.test(rawName);
            const maxGitBytes = 90 * 1024 * 1024;

            if (buf.length <= maxGitBytes) {
              fs.writeFileSync(targetPath, buf);
              res.setHeader('Content-Type', 'application/json');
              res.end(
                JSON.stringify({
                  ok: true,
                  url: `published/${rawName}`,
                  sizeMB: Number((buf.length / (1024 * 1024)).toFixed(1)),
                })
              );
              return;
            }

            if (isVideo && fs.existsSync('/usr/bin/avconvert')) {
              fs.mkdirSync(tmpDir, { recursive: true });
              const srcTmp = path.join(tmpDir, `src-${rawName}`);
              fs.writeFileSync(srcTmp, buf);

              const outName = rawName.replace(/\.[^.]+$/, '.mp4');
              const outPath = path.join(pubDir, outName);

              for (const preset of [
                'Preset1280x720',
                'PresetMediumQuality',
                'Preset960x540',
              ]) {
                try {
                  if (fs.existsSync(outPath)) fs.unlinkSync(outPath);
                  await execFileAsync(
                    '/usr/bin/avconvert',
                    ['-s', srcTmp, '-o', outPath, '-p', preset],
                    { timeout: 180000 }
                  );
                  if (fs.existsSync(outPath) && fs.statSync(outPath).size <= maxGitBytes) {
                    fs.rmSync(srcTmp, { force: true });
                    res.setHeader('Content-Type', 'application/json');
                    res.end(
                      JSON.stringify({
                        ok: true,
                        compressed: true,
                        url: `published/${outName}`,
                        sizeMB: Number(
                          (fs.statSync(outPath).size / (1024 * 1024)).toFixed(1)
                        ),
                      })
                    );
                    return;
                  }
                } catch {
                  // try next preset
                }
              }
              fs.rmSync(srcTmp, { force: true });
              if (fs.existsSync(outPath)) fs.rmSync(outPath, { force: true });
            }

            res.statusCode = 413;
            res.setHeader('Content-Type', 'application/json');
            res.end(
              JSON.stringify({
                ok: false,
                reason: 'too-large',
                sizeMB: Number((buf.length / (1024 * 1024)).toFixed(1)),
              })
            );
          } catch (err) {
            res.statusCode = 500;
            res.end(String(err));
          }
        });
      });

      server.middlewares.use('/__publish_snapshot_json', (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end('Method not allowed');
          return;
        }
        const chunks: Buffer[] = [];
        req.on('data', (chunk: Buffer) => chunks.push(chunk));
        req.on('end', () => {
          fs.mkdirSync(pubDir, { recursive: true });
          const body = Buffer.concat(chunks).toString('utf8');
          fs.writeFileSync(path.join(pubDir, 'portfolio.json'), body, 'utf8');
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: true }));
        });
      });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), devPublishPlugin()],
  server: {
    port: 5173,
    host: true,
  },
});
