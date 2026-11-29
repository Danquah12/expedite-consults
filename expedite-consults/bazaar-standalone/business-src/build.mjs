import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '../..');
const esbuild = require(path.join(repoRoot, 'node_modules/esbuild'));

const aliasPlugin = {
  name: 'bazaar-business-aliases',
  setup(build) {
    build.onResolve({ filter: /^next\/link$/ }, () => ({
      path: path.join(__dirname, 'next-link-shim.tsx'),
    }));
    build.onResolve({ filter: /^@\/lib\/upload-media-client$/ }, () => ({
      path: path.join(__dirname, 'upload-media-shim.ts'),
    }));
  },
};

const result = await esbuild.build({
  entryPoints: [path.join(__dirname, 'entry.tsx')],
  outfile: path.join(__dirname, '../business-app.js'),
  bundle: true,
  minify: true,
  format: 'iife',
  jsx: 'automatic',
  target: ['es2020'],
  nodePaths: [
    path.join(repoRoot, 'node_modules'),
    path.join(repoRoot, 'vibeloop-platform/node_modules'),
  ],
  define: {
    'process.env.NODE_ENV': '"production"',
  },
  plugins: [aliasPlugin],
  metafile: true,
});

const outKeys = Object.keys(result.metafile?.outputs || {});
for (const k of outKeys) {
  const bytes = result.metafile.outputs[k].bytes;
  console.log('BUILT:', k, (bytes / 1024).toFixed(1) + ' KB');
}
