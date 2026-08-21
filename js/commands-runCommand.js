import { OriginalPlugin } from './nadesiko_function.js';
import { checkUserPermission } from './utils-permission.js';
import { saveNakoScript, getNakoScripts, getNakoScriptById } from './services-firebase.js';

// 1. コード直接入力用 Modal 画面の定義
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

// 2. 保存・新規作成用 Modal 画面の定義
export function getNadesikoSaveModal(defaultName = '', defaultCode = '') {
  return {
    type: 9, // APPLICATION_MODAL
    data: {
      custom_id: 'nako_save_modal',
      title: '💾 なでしこプログラムの保存・作成',
      components: [
        {
          type: 1,
          components: [
            {
              type: 4,
              custom_id: 'nako_title_input',
              label: 'プログラムの名前 (タイトル)',
              style: 1, // SHORT
              placeholder: '例: おみくじプログラム',
              required: true,
              value: defaultName
            }
          ]
        },
        {
          type: 1,
          components: [
            {
              type: 4,
              custom_id: 'nako_code_input',
              label: 'なでしこコード',
              style: 2, // PARAGRAPH
              placeholder: '「大吉」を表示。',
              required: true,
              value: defaultCode || '「こんにちは、世界！」を表示。'
            }
          ]
        }
      ]
    }
  };
}

// 3. ドロップダウン選択肢付き共有ライブラリパネルの生成
export async function buildNadesikoLibraryPanel() {
  const scripts = await getNakoScripts(20);

  const options = [
    {
      label: '➕ 新規プログラムを作成・保存する',
      value: 'action_create_new',
      description: '名前を付けて新しいコードをデータベースへ保存します',
      emoji: { name: '➕' }
    }
  ];

  for (const s of scripts) {
    options.push({
      label: String(s.name || '無題').slice(0, 100),
      value: `script_${s.id}`,
      description: `コード: ${String(s.code || '').replace(/\n/g, ' ').slice(0, 80)}`,
      emoji: { name: '🌸' }
    });
  }

  return {
    embeds: [
      {
        title: '🌸 なでしこ3 共有プログラムライブラリ',
        description: [
          '保存されているプログラムを**ドロップダウンメニューから選択すると即座に実行**されます！',
          '',
          `**📚 登録済みプログラム**: \`${scripts.length} 件\``
        ].join('\n'),
        color: 0xFFB6C1,
        footer: { text: '選択肢から選ぶか「新規作成」ボタンを押してください' },
        timestamp: new Date().toISOString()
      }
    ],
    components: [
      {
        type: 1, // Action Row
        components: [
          {
            type: 3, // String Select Menu (ドロップダウン)
            custom_id: 'nako_script_select',
            placeholder: '👉 実行したいプログラムを選択してください',
            options: options.slice(0, 25) // Discord上限25件
          }
        ]
      },
      {
        type: 1,
        components: [
          {
            type: 2,
            custom_id: 'nako_create_button',
            label: '➕ 新規作成・保存',
            style: 3 // Success (Green)
          },
          {
            type: 2,
            custom_id: 'nako_library_refresh',
            label: '🔄 ライブラリ更新',
            style: 2 // Secondary (Grey)
          }
        ]
      }
    ]
  };
}

// 4. なでしこコードの実行処理 & 結果出力 (再編集・保存・ライブラリボタン付き)
export async function handleNadesikoCode(rawCode, userId, scriptTitle = null) {
  const cleanCode = (rawCode || '').replace(/^```(?:nako|nadesiko3|nadesiko)?\n?|\n?```$/g, '').trim();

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

  // 正しいログキャプチャ (nako.logger)
  const stdoutListener = (data) => {
    const text = typeof data === 'object' ? (data.noColor || JSON.stringify(data)) : String(data);
    if (text) logs.push(text);
  };

  nako.logger.addListener('stdout', stdoutListener);

  try {
    await nako.runAsync(cleanCode, 'main.nako3');
    const output = logs.join('\n').trim() || '(表示出力なし)';
    const truncatedOutput = output.length > 1800 ? output.slice(0, 1800) + '\n... (省略されました)' : output;

    return {
      embeds: [
        {
          title: scriptTitle ? `🌸 【${scriptTitle}】実行結果` : '🌸 なでしこ3 実行結果',
          color: 0xFFB6C1,
          fields: [
            { name: '📥 実行コード', value: `\`\`\`text\n${cleanCode.slice(0, 500)}\n\`\`\`` },
            { name: '📤 実行出力', value: `\`\`\`text\n${truncatedOutput}\n\`\`\`` }
          ],
          footer: { text: '下のボタンを押して編集・再実行や保存ができます' },
          timestamp: new Date().toISOString()
        }
      ],
      components: [
        {
          type: 1, // Action Row
          components: [
            {
              type: 2,
              custom_id: 'nako_reedit_button',
              label: '✏️ コードを編集・再実行',
              style: 1 // Primary (Blue)
            },
            {
              type: 2,
              custom_id: 'nako_save_button',
              label: '💾 このコードを名前付き保存',
              style: 3 // Success (Green)
            },
            {
              type: 2,
              custom_id: 'nako_library_button',
              label: '📚 ライブラリ一覧へ戻る',
              style: 2 // Secondary (Grey)
            }
          ]
        }
      ]
    };

  } catch (err) {
    return {
      embeds: [
        {
          title: '⚠️ なでしこ3 実行エラー',
          color: 0xFF5555,
          fields: [
            { name: '📥 実行コード', value: `\`\`\`text\n${cleanCode.slice(0, 500)}\n\`\`\`` },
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
            },
            {
              type: 2,
              custom_id: 'nako_library_button',
              label: '📚 ライブラリ一覧へ戻る',
              style: 2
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

// エイリアス関数 (呼び出し名の違いに対応)
export const handleNadesikoExecution = handleNadesikoCode;
