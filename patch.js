import fs from 'fs';

try {
  if (fs.existsSync('nadesiko3-bundle.mjs')) {
    let content = fs.readFileSync('nadesiko3-bundle.mjs', 'utf8');

    // ダミーのインラインオブジェクト定義
    const dummyFs = `{ existsSync: () => false, readFileSync: () => '', writeFileSync: () => {}, statSync: () => ({ isFile: () => false, isDirectory: () => false }), readdirSync: () => [], mkdirSync: () => {}, unlinkSync: () => {} }`;

    // import ステートメントおよび require を直接インラインオブジェクトの変数定義に置換
    content = content
      .replace(/import\s+([a-zA-Z0-9_$]+)\s+from\s+['"](?:node:)?fs['"];?/g, `const $1 = ${dummyFs};`)
      .replace(/import\s+\*\s+as\s+([a-zA-Z0-9_$]+)\s+from\s+['"](?:node:)?fs['"];?/g, `const $1 = ${dummyFs};`)
      .replace(/require\(['"](?:node:)?fs['"]\)/g, dummyFs);

    fs.writeFileSync('nadesiko3-bundle.mjs', content);
    console.log('✅ nadesiko3-bundle.mjs インラインパッチ適用完了！');
  }
} catch (err) {
  console.error('⚠️ パッチ処理エラー:', err.message);
}
