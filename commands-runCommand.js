import { OriginalPlugin } from './nadesiko_function.js';
import { checkUserPermission } from './utils-permission.js';

export async function handleNadesikoCommand(interaction) {
  // Workers環境で __dirname と process.cwd() をモック
  if (typeof globalThis.__dirname === 'undefined') {
    globalThis.__dirname = '/';
  }
  if (typeof process.cwd === 'undefined') {
    process.cwd = () => '/';
  }
  
  // 動的インポート（遅延読み込み）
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
    await nako.runReset(rawCode, 'main.nako3');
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
