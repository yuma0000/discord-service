import fs from 'fs';

try {
  if (fs.existsSync('nadesiko3-bundle.mjs')) {
    let content = fs.readFileSync('nadesiko3-bundle.mjs', 'utf8');

    // CJS / ESM 両対応のダミーオブジェクト定義
    const dummyFs = `{ default: { existsSync: () => false, readFileSync: () => '', writeFileSync: () => {}, statSync: () => ({ isFile: () => false, isDirectory: () => false }), readdirSync: () => [], mkdirSync: () => {}, unlinkSync: () => {} }, existsSync: () => false, readFileSync: () => '', writeFileSync: () => {}, statSync: () => ({ isFile: () => false, isDirectory: () => false }), readdirSync: () => [], mkdirSync: () => {}, unlinkSync: () => {} }`;

    const lines = content.split('\n').map(line => {
      if (line.includes('fs')) {
        // 1. import 文の置換
        line = line.replace(/import\s+([a-zA-Z0-9_$]+)\s+from\s+['"](?:node:)?fs['"];?/g, `var $1 = ${dummyFs};`);
        line = line.replace(/import\s+\*\s+as\s+([a-zA-Z0-9_$]+)\s+from\s+['"](?:node:)?fs['"];?/g, `var $1 = ${dummyFs};`);

        // 2. __toESM(require("node:fs")) 等の関数呼び出し置換
        line = line.replace(/__toESM\s*\(\s*(?:__require|require)\s*\(\s*['"](?:node:)?fs['"]\s*\)\s*\)/g, dummyFs);

        // 3. require("node:fs") 単体の置換
        line = line.replace(/require\(['"](?:node:)?fs['"]\)/g, dummyFs);

        // 4. 過去のパッチで残ってしまった __{ や __toESM{ の崩れを強制修復
        line = line.replace(/__(?:toESM|require)?\s*\{/g, '{');
        line = line.replace(/_+\{/g, '{');
      }
      return line;
    });

    fs.writeFileSync('nadesiko3-bundle.mjs', lines.join('\n'));
    console.log('✅ nadesiko3-bundle.mjs パッチ修正完了 (崩れ文字クリーンアップ適用済み)！');
  }
} catch (err) {
  console.error('⚠️ パッチ処理エラー:', err.message);
}
