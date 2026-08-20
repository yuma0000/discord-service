import { verifyKey, InteractionType, InteractionResponseType } from 'discord-interactions';
import { handleProfileCommands, handleProfileContextMenu } from '../js/commands-profileCommands.js';
import { handleCollectionCommands } from '../js/commands-collectionCommands.js';
import { handleSystemCommands } from '../js/commands-systemCommands.js';
import { handleNadesikoCode, getNadesikoModal } from '../js/commands-runCommand.js';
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

   // 2. スラッシュコマンド (Type 2)
  if (interaction.type === InteractionType.APPLICATION_COMMAND) {
    const commandName = interaction.data.name;

    if (commandName === 'なでしこ') {
      const options = interaction.data.options || [];
      const codeOpt = options.find(o => o.name === 'code');
      const isEphemeral = options.find(o => o.name === 'ephemeral')?.value || false;

      // 【パターン A】 /なでしこ code: ... が直接入力された場合 ➔ 即時実行して結果パネルを返す
      if (codeOpt && codeOpt.value) {
        const userId = interaction.member?.user?.id || interaction.user?.id;
        const responseData = await handleNadesikoCode(codeOpt.value, userId);
        if (isEphemeral) responseData.flags = 64;

        return res.status(200).json({
          type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
          data: responseData
        });
      } 
      // 【パターン B】 /なでしこ だけ実行された場合 ➔ 入力フォーム (Modal) を開く
      else {
        return res.status(200).json(getNadesikoModal());
      }
    }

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


  // 3. ボタン押下イベント (Type 3: MESSAGE_COMPONENT)
  if (interaction.type === InteractionType.MESSAGE_COMPONENT) {
    const customId = interaction.data.custom_id;

    // 「編集・再実行」ボタンが押されたら入力フォームを開く
    if (customId === 'nako_reedit_button') {
      return res.status(200).json(getNadesikoModal());
    }
  }

  // 4. モーダル（フォーム送信）イベント (Type 5: MODAL_SUBMIT)
  if (interaction.type === InteractionType.MODAL_SUBMIT) {
    const customId = interaction.data.custom_id;

    if (customId === 'nako_modal') {
      // フォームに入力されたコードを取得
      const rawCode = interaction.data.components[0].components[0].value;
      const userId = interaction.member?.user?.id || interaction.user?.id;

      // コードの実行と結果パネルの返却
      const responseData = await handleNadesikoCode(rawCode, userId);

      return res.status(200).json({
        type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
        data: responseData
      });
    }
  }

  return res.status(400).send('Unknown interaction type');
