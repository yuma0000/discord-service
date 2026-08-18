import { OriginalPlugin } from './nadesiko_function.js';
import { checkUserPermission } from './utils-permission.js';

// === fs モック（インメモリストレージ） ===
const memStore = new Map();

const fsMock = {
  readFileSync(path, ...args) {
    if (memStore.has(path)) return memStore.get(path);
    // ファイルが存在しない場合は空文字を返す（エラー回避）
    return '';
  },
  writeFileSync(path, data) {
    memStore.set(path, data);
  },
  existsSync(path) {
    return memStore.has(path);
  },
  mkdirSync() {},
  readdirSync() { return []; },
  statSync(path) {
    return {
      isFile: () => true,
      isDirectory: () => false,
      size: memStore.has(path) ? memStore.get(path).length : 0,
      mtime: new Date(),
    };
  },
  unlinkSync(path) {
    memStore.delete(path);
  },
};

// Node.js fs モジュールをモックに置き換え
if (typeof globalThis.process !== 'undefined') {
  // process.versions に fs がバインドされるのを防ぐ
}

// esbuild バンドル内の fs を置き換える
globalThis.require = globalThis.require || {};
globalThis.require.fs = fsMock;

// node:fs も置き換え
import { createRequire } from 'node:module';
if (typeof createRequire === 'function') {
  try {
    const req = createRequire('/');
    // プロキシで fs をトラップ
  } catch (e) {}
}

export async function handleNadesikoCommand(interaction) {
  // Workers環境のモック
  if (typeof globalThis.__dirname === 'undefined') {
    globalThis.__dirname = '/';
  }
  if (typeof process.cwd === 'undefined') {
    process.cwd = () => '/';
  }

  const { CNako3 } = await import('./nadesiko3-bundle.mjs');

  const options = interaction.data.options || [];
  const codeOpt = options.find(o => o.name === 'code');
  let rawCode = codeOpt ? codeOpt.value : '';

  rawCode = rawCode.replace(/^```(?:nako|nadesiko3|nadesiko)?\n?|\n?```$/g, '').trim();

  const forbiddenKeywords = ['ファイル', 'フォルダ', 'ディレクトリ', '保存', '読', '開', '書', '削除', '消す', 'SHELL', 'HTTP', '起動', 'プロセス'];
  const userId = interaction.member?.user?.id || interaction.user?.id;

  if (!checkUserPermission(userId)) {
    for (const keyword of forbiddenKeywords) {
      if (rawCode.includes(keyword)) {
        return {
          embeds: [{
            title: '⚠️ なでしこ3 単語制限',
            color: 0xFF5555,
            fields: [{ name: '❌ エラー内容', value: `「**${keyword}**」の単語使用は禁止されています。` }]
          }]
        };
      }
    }
  }

  const logs = [];
  const nako = new CNako3();
  nako.addPlugin(OriginalPlugin);
  nako.setPrint((data) => {
    const text = typeof data === 'object' ? JSON.stringify(data) : String(data);
    if (text) logs.push(text);
  });

  try {
    await nako.runReset(rawCode, '');
    const output = logs.join('\n').trim() || '(表示出力なし)';
    return output.length > 1800 ? output.slice(0, 1800) + '\n... (省略されました)' : output;
  } catch (err) {
    return {
      embeds: [{
        title: '⚠️ なでしこ3 実行エラー',
        color: 0xFF5555,
        fields: [{ name: '❌ エラー内容', value: `\`\`\`text\n${(err.message || String(err)).slice(0, 1000)}\n\`\`\`` }]
      }]
    };
  }
}
