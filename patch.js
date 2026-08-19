import fs from 'fs';

try {
  if (fs.existsSync('nadesiko3-bundle.mjs')) {
    let content = fs.readFileSync('nadesiko3-bundle.mjs', 'utf8');

    // realpath および .native メソッドを備えた完全ダミー fs 定義
    const dummyFs = `{ default: { constants: { F_OK: 0, R_OK: 4, W_OK: 2, X_OK: 1, O_RDONLY: 0, O_WRONLY: 1, O_RDWR: 2, O_CREAT: 64, O_EXCL: 128 }, existsSync: () => false, readFileSync: () => '', writeFileSync: () => {}, statSync: () => ({ isFile: () => false, isDirectory: () => false, isSymbolicLink: () => false }), lstatSync: () => ({ isFile: () => false, isDirectory: () => false, isSymbolicLink: () => false }), fstatSync: () => ({ isFile: () => false, isDirectory: () => false, isSymbolicLink: () => false }), readdirSync: () => [], mkdirSync: () => {}, unlinkSync: () => {}, rmdirSync: () => {}, realpathSync: Object.assign(() => '', { native: () => '' }), realpath: Object.assign(() => '', { native: () => '' }), promises: { readFile: async () => '', writeFile: async () => {}, realpath: Object.assign(async () => '', { native: async () => '' }) } }, constants: { F_OK: 0, R_OK: 4, W_OK: 2, X_OK: 1, O_RDONLY: 0, O_WRONLY: 1, O_RDWR: 2, O_CREAT: 64, O_EXCL: 128 }, existsSync: () => false, readFileSync: () => '', writeFileSync: () => {}, statSync: () => ({ isFile: () => false, isDirectory: () => false, isSymbolicLink: () => false }), lstatSync: () => ({ isFile: () => false, isDirectory: () => false, isSymbolicLink: () => false }), fstatSync: () => ({ isFile: () => false, isDirectory: () => false, isSymbolicLink: () => false }), readdirSync: () => [], mkdirSync: () => {}, unlinkSync: () => {}, rmdirSync: () => {}, realpathSync: Object.assign(() => '', { native: () => '' }), realpath: Object.assign(() => '', { native: () => '' }), promises: { readFile: async () => '', writeFile: async () => {}, realpath: Object.assign(async () => '', { native: async () => '' }) } }`;

    const lines = content.split('\n').map(line => {
      // 1. .native 参照の安全化 (代入先 `= ...` ではない参照のみ安全化)
      if (line.includes('.native')) {
        line = line.replace(/([a-zA-Z0-9_$.]+)\.native(?!\s*=[^=])/g, '($1 ? $1.native : undefined)');
      }

      // 2. hasOwnProperty の完全安全化
      if (line.includes('.hasOwnProperty(')) {
        line = line.replace(/([a-zA-Z0-9_$.]+)\.hasOwnProperty\(/g, 'Object.prototype.hasOwnProperty.call($1, ');
      }

      if (line.includes('fs')) {
        // 3. import 文の置換
        line = line.replace(/import\s+([a-zA-Z0-9_$]+)\s+from\s+['"](?:node:)?fs['"];?/g, `var $1 = ${dummyFs};`);
        line = line.replace(/import\s+\*\s+as\s+([a-zA-Z0-9_$]+)\s+from\s+['"](?:node:)?fs['"];?/g, `var $1 = ${dummyFs};`);

        // 4. __toESM(require("node:fs")) 等の関数呼び出し置換
        line = line.replace(/__toESM\s*\(\s*(?:__require|require)\s*\(\s*['"](?:node:)?fs['"]\s*\)\s*\)/g, dummyFs);

        // 5. require("node:fs") 単体の置換
        line = line.replace(/require\(['"](?:node:)?fs['"]\)/g, dummyFs);

        // 6. 崩れ文字 __{ の自動修復
        line = line.replace(/__(?:toESM|require)?\s*\{/g, '{');
        line = line.replace(/_+\{/g, '{');
      }
      return line;
    });

    fs.writeFileSync('nadesiko3-bundle.mjs', lines.join('\n'));
    console.log('✅ nadesiko3-bundle.mjs パッチ修正完了 (fs.realpath.native 完全対応版)！');
  }
} catch (err) {
  console.error('⚠️ パッチ処理エラー:', err.message);
    }
