import fs from 'fs';

try {
  if (fs.existsSync('nadesiko3-bundle.mjs')) {
    let content = fs.readFileSync('nadesiko3-bundle.mjs', 'utf8');

    // CJS / ESM 両対応のダミーオブジェクト定義
    const dummyFs = `{ default: { existsSync: () => false, readFileSync: () => '', writeFileSync: () => {}, statSync: () => ({ isFile: () => false, isDirectory: () => false }), readdirSync: () => [], mkdirSync: () => {}, unlinkSync: () => {} }, existsSync: () => false, readFileSync: () => '', writeFileSync: () => {}, statSync: () => ({ isFile: () => false, isDirectory: () => false }), readdirSync: () => [], mkdirSync: () => {}, unlinkSync: () => {} }`;

    // 他の行のカッコを巻き込まないよう「1行ずつ」安全に置換
    const lines = content.split('\n').map(line => {
      if (line.includes('fs')) {
        // 1. import 文の置換
        line = line.replace(/import\s+([a-zA-Z0-9_$]+)\s+from\s+['"](?:node:)?fs['"];?/g, `var $1 = ${dummyFs};`);
        line = line.replace(/import\s+\*\s+as\s+([a-zA-Z0-9_$]+)\s+from\s+['"](?:node:)?fs['"];?/g, `var $1 = ${dummyFs};`);

        // 2. require("node:fs") や require("fs") の置換
        line = line.replace(/require\(['"](?:node:)?fs['"]\)/g, dummyFs);
      }
      return line;
    });

    fs.writeFileSync('nadesiko3-bundle.mjs', lines.join('\n'));
    console.log('✅ nadesiko3-bundle.mjs 1行単位安全パッチ適用完了！');
  }
} catch (err) {
  console.error('⚠️ パッチ処理エラー:', err.message);
}
