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
  
  // ★ 基本命令プラグインの登録（「表示」等の標準関数を有効化）
  nako.addBasicPlugins();

  // ★ カスタムプラグインの登録
  if (OriginalPlugin) {
    try {
      nako.addPlugin(OriginalPlugin);
    } catch (e) {
      console.warn("OriginalPlugin 登録警告:", e.message);
    }
  }

  // ★ 正しい出力受信用リスナー (nako.setPrint ではなく logger を使用)
  const stdoutListener = (data) => {
    const text = typeof data === 'object' ? (data.noColor || JSON.stringify(data)) : String(data);
    if (text) logs.push(text);
  };

  nako.logger.addListener('stdout', stdoutListener);

  try {
    await nako.runAsync(rawCode, 'main.nako3');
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
  } finally {
    // リスナー解除 (メモリリーク防止)
    try {
      nako.logger.removeListener('stdout', stdoutListener);
    } catch (e) {}
  }
  }
