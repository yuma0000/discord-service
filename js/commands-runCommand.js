import { OriginalPlugin } from './nadesiko_function.js';
import { checkUserPermission } from './utils-permission.js';

// 1. 入力フォーム (Modal) の定義
export function getNadesikoModal(defaultCode = '') {
  return {
    type: 9, // APPLICATION_MODAL
    data: {
      custom_id: 'nako_modal',
      title: '🌸 なでしこ3 プログラム実行',
      components: [
        {
          type: 1, // ACTION_ROW
          components: [
            {
              type: 4, // TEXT_INPUT (多行入力)
              custom_id: 'nako_code_input',
              label: 'なでしこプログラムを入力してください',
              style: 2, // PARAGRAPH
              placeholder: '例:\n「こんにちは！」を表示。\n1から10までの合計を表示。',
              required: true,
              value: defaultCode || '「こんにちは、世界！」を表示。'
            }
          ]
        }
      ]
    }
  };
}

// 2. コード実行 & ボタン付き結果パネルの生成
export async function handleNadesikoCode(rawCode, userId) {
  const cleanCode = rawCode.replace(/^```(?:nako|nadesiko3|nadesiko)?\n?|\n?```$/g, '').trim();

  const forbiddenKeywords = ['ファイル', 'フォルダ', 'ディレクトリ', '保存', '読', '開', '書', '削除', '消す', 'SHELL', 'HTTP', '起動', 'プロセス'];

  if (!checkUserPermission(userId)) {
    for (const keyword of forbiddenKeywords) {
      if (cleanCode.includes(keyword)) {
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

  // 動的インポート
  const { CNako3 } = await import('./nadesiko3-bundle.mjs');
  const logs = [];
  const nako = new CNako3();
  nako.addBasicPlugins();

  if (OriginalPlugin) {
    try {
      nako.addPlugin(OriginalPlugin);
    } catch (e) {
      console.warn("OriginalPlugin 登録警告:", e.message);
    }
  }

  const stdoutListener = (data) => {
    const text = typeof data === 'object' ? (data.noColor || JSON.stringify(data)) : String(data);
    if (text) logs.push(text);
  };

  nako.logger.addListener('stdout', stdoutListener);

  try {
    await nako.runAsync(cleanCode, 'main.nako3');
    const output = logs.join('\n').trim() || '(表示出力なし)';
    const truncatedOutput = output.length > 1800 ? output.slice(0, 1800) + '\n... (省略されました)' : output;

    // 成功パネル (再編集ボタン付き)
    return {
      embeds: [
        {
          title: '🌸 なでしこ3 実行パネル',
          color: 0xFFB6C1,
          fields: [
            { name: '📥 入力コード', value: `\`\`\`text\n${cleanCode.slice(0, 500)}\n\`\`\`` },
            { name: '📤 実行結果 (表示)', value: `\`\`\`text\n${truncatedOutput}\n\`\`\`` }
          ],
          footer: { text: '下のボタンを押すとコードを編集・再実行できます' },
          timestamp: new Date().toISOString()
        }
      ],
      components: [
        {
          type: 1, // ACTION_ROW
          components: [
            {
              type: 2, // BUTTON
              custom_id: 'nako_reedit_button',
              label: '✏️ コードを編集・再実行',
              style: 1 // Primary (Blue)
            }
          ]
        }
      ]
    };

  } catch (err) {
    // エラーパネル (修正ボタン付き)
    return {
      embeds: [
        {
          title: '⚠️ なでしこ3 実行エラー',
          color: 0xFF5555,
          fields: [
            { name: '📥 入力コード', value: `\`\`\`text\n${cleanCode.slice(0, 500)}\n\`\`\`` },
            { name: '❌ エラー内容', value: `\`\`\`text\n${(err.message || String(err)).slice(0, 1000)}\n\`\`\`` }
          ],
          footer: { text: '下のボタンを押してコードを修正・再実行できます' },
          timestamp: new Date().toISOString()
        }
      ],
      components: [
        {
          type: 1,
          components: [
            {
              type: 2,
              custom_id: 'nako_reedit_button',
              label: '✏️ コードを修正・再実行',
              style: 4 // Danger (Red)
            }
          ]
        }
      ]
    };
  } finally {
    try {
      nako.logger.removeListener('stdout', stdoutListener);
    } catch (e) {}
  }
}
