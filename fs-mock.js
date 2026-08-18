// Cloudflare Functions環境用のダミーfsモック
const noop = () => {};
const noopAsync = async () => {};

export const readFile = (path, opts, cb) => (cb || opts || noop)(null, '');
export const readFileSync = () => '';
export const writeFile = (path, data, opts, cb) => (cb || opts || noop)(null);
export const writeFileSync = noop;
export const existsSync = () => false;
export const statSync = () => ({ isFile: () => false, isDirectory: () => false });
export const promises = {
  readFile: noopAsync,
  writeFile: noopAsync,
  stat: noopAsync,
};

export default {
  readFile,
  readFileSync,
  writeFile,
  writeFileSync,
  existsSync,
  statSync,
  promises,
};
