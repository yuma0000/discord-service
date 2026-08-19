import fs from 'fs';

try {
  if (fs.existsSync('nadesiko3-bundle.mjs')) {
    let content = fs.readFileSync('nadesiko3-bundle.mjs', 'utf8');

    // ダミーのインラインオブジェクト定義
    const dummyFs = `{ existsSync: () => false, readFileSync: () => '', writeFileSync: () => {}, statSync: () => ({ isFile: () => false, isDirectory: () => false }), readdirSync: () => [], mkdirSync: () => {}, unlinkSync: () => {} }`;

    // 1. fs, fs2, fs3, node_fs 等の変数代入文を1行丸ごと置換 (例: var fs3 = __toESM(...); -> var fs3 = {...};)
    content = content.replace(/(?:var|const|let)\s+(fs\d*|node_fs\d*)\s*=\s*[^;]+;/g, (match, varName) => {
      return `var ${varName} = ${dummyFs};`;
    });

    // 2. import ステートメントの置換
    content = content
      .replace(/import\s+([a-zA-Z0-9_$]+)\s+from\s+['"](?:node:)?fs['"];?/g, `var $1 = ${dummyFs};`)
      .replace(/import\s+\*\s+as\s+([a-zA-Z0-9_$]+)\s+from\s+['"](?:node:)?fs['"];?/g, `var $1 = ${dummyFs};`);

    // 3. 単体 require("fs") の置換
    content = content.replace(/require\(['"](?:node:)?fs['"]\)/g, dummyFs);

    fs.writeFileSync('nadesiko3-bundle.mjs', content);
    console.log('✅ nadesiko3-bundle.mjs パッチ修正完了 (1行丸ごと置換版)！');
  }
} catch (err) {
  console.error('⚠️ パッチ処理エラー:', err.message);
}
