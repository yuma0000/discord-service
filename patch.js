import fs from 'fs';

try {
  if (fs.existsSync('nadesiko3-bundle.mjs')) {
    let content = fs.readFileSync('nadesiko3-bundle.mjs', 'utf8');

    // ダミーのインラインオブジェクト定義
    const dummyFs = `{ existsSync: () => false, readFileSync: () => '', writeFileSync: () => {}, statSync: () => ({ isFile: () => false, isDirectory: () => false }), readdirSync: () => [], mkdirSync: () => {}, unlinkSync: () => {} }`;

    // 1. __toESM(require("fs")) や __toESM(__require("fs")) などのラッパー関数全体を最優先で置換
    content = content.replace(/__toESM\s*\(\s*(?:__require|require)\s*\(\s*['"](?:node:)?fs['"]\s*\)\s*\)/g, dummyFs);
    content = content.replace(/(?:__require|require)\s*\(\s*['"](?:node:)?fs['"]\s*\)/g, dummyFs);

    // 2. _fs =, _fs2 =, var fs3 = 等のすべての代入文（var有無問わず）を1行丸ごと置換
    content = content.replace(/(?:(?:var|const|let)\s+)?(_*node_fs\d*|_?fs\d*)\s*=\s*[^;]+;/g, (match, varName) => {
      const hasDeclaration = match.startsWith('var') || match.startsWith('const') || match.startsWith('let');
      return `${hasDeclaration ? '' : 'var '}${varName} = ${dummyFs};`;
    });

    // 3. import 文の置換
    content = content
      .replace(/import\s+([a-zA-Z0-9_$]+)\s+from\s+['"](?:node:)?fs['"];?/g, `var $1 = ${dummyFs};`)
      .replace(/import\s+\*\s+as\s+([a-zA-Z0-9_$]+)\s+from\s+['"](?:node:)?fs['"];?/g, `var $1 = ${dummyFs};`);

    fs.writeFileSync('nadesiko3-bundle.mjs', content);
    console.log('✅ nadesiko3-bundle.mjs パッチ修正完了 (_fs代入文対応版)！');
  }
} catch (err) {
  console.error('⚠️ パッチ処理エラー:', err.message);
}
