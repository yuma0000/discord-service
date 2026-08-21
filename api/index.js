import { verifyKey, InteractionType, InteractionResponseType } from 'discord-interactions';
import { handleProfileCommands, handleProfileContextMenu } from '../js/commands-profileCommands.js';
import { handleCollectionCommands } from '../js/commands-collectionCommands.js';
import { handleSystemCommands } from '../js/commands-systemCommands.js';
import { 
  handleNadesikoCode, 
  buildNadesikoLibraryPanel, 
  getNadesikoSaveModal 
} from '../js/commands-runCommand.js';
import { saveNakoScript, getNakoScriptById, searchNakoScripts } from '../js/services-firebase.js';
import { handleSvgCreation, handleMiqContextMenu } from '../js/commands-svgCommands.js';

export const config = {
  api: { bodyParser: false }
};

async function getRawBody(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).send('Method Not Allowed');

  const signature = req.headers['x-signature-ed25519'];
  const timestamp = req.headers['x-signature-timestamp'];
  const rawBody = await getRawBody(req);

  if (!verifyKey(rawBody, signature, timestamp, process.env.DISCORD_PUBLIC_KEY)) {
    return res.status(401).send('Invalid request signature');
  }

  const interaction = JSON.parse(rawBody);

  // 1. PING (Type 1)
  if (interaction.type === InteractionType.PING) {
    return res.status(200).json({ type: InteractionResponseType.PONG });
  }

  // ★ 2. オートコンプリート処理 (Type 4: APPLICATION_COMMAND_AUTOCOMPLETE)
  if (interaction.type === InteractionType.APPLICATION_COMMAND_AUTOCOMPLETE) {
    const focusedOption = (interaction.data.options || []).find(o => o.focused);

    if (focusedOption && focusedOption.name === 'code') {
      const queryStr = focusedOption.value || '';
      const scripts = await searchNakoScripts(queryStr);

      // Discordに表示する選択肢候補 (最大25件)
      const choices = scripts.map(s => ({
        name: `🌸 ${s.name.slice(0, 30)} | ${s.code.replace(/\n/g, ' ').slice(0, 40)}`,
        value: s.code // 選択されたらそのコードが直接入力される
      }));

      return res.status(200).json({
        type: InteractionResponseType.APPLICATION_COMMAND_AUTOCOMPLETE_RESULT, // Type 8
        data: {
          choices: choices.slice(0, 25)
        }
      });
    }
  }

  // 3. スラッシュコマンド (Type 2)
  if (interaction.type === InteractionType.APPLICATION_COMMAND) {
    const commandName = interaction.data.name;

    if (commandName === 'なでしこ') {
      const options = interaction.data.options || [];
      const codeOpt = options.find(o => o.name === 'code');
      const isEphemeral = options.find(o => o.name === 'ephemeral')?.value || false;

      // オートコンプリートや直接入力でコードが渡された場合
      if (codeOpt && codeOpt.value) {
        const userId = interaction.member?.user?.id || interaction.user?.id;
        const responseData = await handleNadesikoCode(codeOpt.value, userId);
        if (isEphemeral) responseData.flags = 64;

        return res.status(200).json({
          type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
          data: responseData
        });
      } 
      // 空欄の場合はライブラリパネルを表示
      else {
        const panelData = await buildNadesikoLibraryPanel();
        return res.status(200).json({
          type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
          data: panelData
        });
      }
    }

    // 他のコマンド...
    let result = null;
    if (commandName === '自己紹介') {
      result = await handleProfileCommands(interaction);
    } else if (commandName === 'ランダムメッセージ') {
      result = await handleCollectionCommands(interaction);
    } else if (commandName === 'name') {
      result = await handleSystemCommands(interaction);
    } else if (commandName === 'svg作成') {
      result = await handleSvgCreation(interaction);
    } else if (commandName === 'Make_is_a_Quate') {
      result = await handleMiqContextMenu(interaction);
    } else if (commandName === '自己紹介を保存するよ！') {
      result = await handleProfileContextMenu(interaction);
    }

    const responseData = {};
    if (typeof result === 'string') responseData.content = result;
    else if (typeof result === 'object') Object.assign(responseData, result);

    return res.status(200).json({
      type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
      data: responseData
    });
  }

  // 4. ドロップダウン & ボタン処理 (Type 3)
  if (interaction.type === InteractionType.MESSAGE_COMPONENT) {
    const customId = interaction.data.custom_id;
    const userId = interaction.member?.user?.id || interaction.user?.id;

    if (customId === 'nako_script_select') {
      const selectedValue = interaction.data.values[0];

      if (selectedValue === 'action_create_new') {
        return res.status(200).json(getNadesikoSaveModal());
      } else if (selectedValue.startsWith('script_')) {
        const scriptId = selectedValue.replace('script_', '');
        const scriptData = await getNakoScriptById(scriptId);

        if (!scriptData) {
          return res.status(200).json({
            type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
            data: { content: '⚠️ スクリプトが見つかりませんでした。', flags: 64 }
          });
        }

        const responseData = await handleNadesikoExecution(scriptData.code, userId, scriptData.name);
        return res.status(200).json({
          type: InteractionResponseType.UPDATE_MESSAGE, // 7: メッセージ上書き更新
          data: responseData
        });
      }
    }

    if (customId === 'nako_create_button' || customId === 'nako_save_button') {
      return res.status(200).json(getNadesikoSaveModal());
    } else if (customId === 'nako_library_button' || customId === 'nako_library_refresh') {
      const panelData = await buildNadesikoLibraryPanel();
      return res.status(200).json({
        type: InteractionResponseType.UPDATE_MESSAGE, // 7: メッセージ上書き更新
        data: panelData
      });
    }
  }

  // 5. モーダル送信処理 (Type 5)
  if (interaction.type === InteractionType.MODAL_SUBMIT) {
    const customId = interaction.data.custom_id;

    if (customId === 'nako_save_modal') {
      const components = interaction.data.components;
      const title = components[0].components[0].value;
      const code = components[1].components[0].value;
      const userId = interaction.member?.user?.id || interaction.user?.id;

      await saveNakoScript(userId, title, code);
      const responseData = await handleNadesikoExecution(code, userId, `${title} (保存完了)`);

      return res.status(200).json({
        type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
        data: responseData
      });
    }
  }

  return res.status(400).send('Unknown interaction type');
  }
