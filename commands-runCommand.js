import { OriginalPlugin } from './nadesiko_function.js';
import { checkUserPermission } from './utils-permission.js';

export async function handleNadesikoCommand(interaction) {
  // 動的インポート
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

  // プラグイン登録 (安全ガード付き)
  if (OriginalPlugin) {
    try {
      nako.addPlugin(OriginalPlugin);
    } catch (e) {
      console.warn("OriginalPlugin 登録警告:", e.message);
    }
  }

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
    await nako.runAsync(rawCode);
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
