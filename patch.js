import fs from 'fs';

try {
  if (fs.existsSync('nadesiko3-bundle.mjs')) {
    let content = fs.readFileSync('nadesiko3-bundle.mjs', 'utf8');
    content = content
      .replaceAll('node:fs', './mock-fs.js')
      .replaceAll("'fs'", "'./mock-fs.js'")
      .replaceAll('"fs"', '"./mock-fs.js"');

    fs.writeFileSync('nadesiko3-bundle.mjs', content);
    console.log('✅ nadesiko3-bundle.mjs パッチ適用完了');
  }
} catch (e) {
  console.error('Patch error:', e.message);
}
