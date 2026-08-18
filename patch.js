import fs from 'fs';

try {
  if (fs.existsSync('nadesiko3-bundle.mjs')) {
    let content = fs.readFileSync('nadesiko3-bundle.mjs', 'utf8');

    // ダミーのインラインオブジェクト定義
    const dummyFs = `{ existsSync: () => false, readFileSync: () => '', writeFileSync: () => {}, statSync: () => ({ isFile: () => false, isDirectory: () => false }), readdirSync: () => [], mkdirSync: () => {}, unlinkSync: () => {} }`;

    // 1. __toESM(require("node:fs")) や __toESM(require("fs")) 全体を置換
    content = content.replace(/__toESM\(require\(['"](?:node:)?fs['"]\)\)/g, dummyFs);

    // 2. 単体 require("node:fs") や require("fs") を置換
    content = content.replace(/require\(['"](?:node:)?fs['"]\)/g, dummyFs);

    // 3. import ステートメントを置換
    content = content
      .replace(/import\s+([a-zA-Z0-9_$]+)\s+from\s+['"](?:node:)?fs['"];?/g, `const $1 = ${dummyFs};`)
      .replace(/import\s+\*\s+as\s+([a-zA-Z0-9_$]+)\s+from\s+['"](?:node:)?fs['"];?/g, `const $1 = ${dummyFs};`);

    fs.writeFileSync('nadesiko3-bundle.mjs', content);
    console.log('✅ nadesiko3-bundle.mjs パッチ修正完了！');
  }
} catch (err) {
  console.error('⚠️ パッチ処理エラー:', err.message);
}
