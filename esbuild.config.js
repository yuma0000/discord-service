import esbuild from 'esbuild';
import path from 'path';

esbuild.build({
  entryPoints: ['index.js'],
  bundle: true,
  outfile: '_worker.js',
  alias: {
    fs: path.resolve('./fs-mock.js'),
    'node:fs': path.resolve('./fs-mock.js'),
  },
});
