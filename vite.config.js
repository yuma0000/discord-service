import { defineConfig } from 'vite';
import path from 'path';

export default defineConfig({
  resolve: {
    alias: {
      fs: path.resolve(__dirname, './fs-mock.js'),
      'node:fs': path.resolve(__dirname, './fs-mock.js'),
    },
  },
});
