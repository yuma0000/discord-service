import { verifyKey, InteractionType, InteractionResponseType } from 'discord-interactions';
import { handleProfileCommands, handleProfileContextMenu } from '../js/commands-profileCommands.js';
import { handleCollectionCommands } from '../js/commands-collectionCommands.js';
import { handleSystemCommands } from '../js/commands-systemCommands.js';
import { handleNadesikoCommand } from '../js/commands-runCommand.js';
import { handleSvgCreation, handleMiqContextMenu } from '../js/commands-svgCommands.js';

// ★ Vercel の自動ボディパースを無効化（署名検証を100%正確に行うため）
export const config = {
  api: {
    bodyParser: false,
  },
};

// 生のリクエストストリームを読み込むヘルパー関数
async function getRawBody(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).send('Method Not Allowed');
  }

  const signature = req.headers['x-signature-ed25519'];
  const timestamp = req.headers['x-signature-timestamp'];
  
  // 生のボディを取得
  const rawBody = await getRawBody(req);

  // 1. Discord 署名検証 (Ed25519)
  const isValid = verifyKey(
    rawBody,
    signature,
    timestamp,
    process.env.DISCORD_PUBLIC_KEY
  );

  if (!isValid) {
    return res.status(401).send('Invalid request signature');
  }

  const interaction = JSON.parse(rawBody);

  // 2. PING (Discord検証用) -> PONG
  if (interaction.type === InteractionType.PING) {
    return res.status(200).json({ type: InteractionResponseType.PONG });
  }

  // 3. スラッシュコマンド & コンテキストメニュー処理
  if (interaction.type === InteractionType.APPLICATION_COMMAND) {
    const commandName = interaction.data.name;
    let result = null;

    if (commandName === '自己紹介') {
      result = await handleProfileCommands(interaction);
    } else if (commandName === 'ランダムメッセージ') {
      result = await handleCollectionCommands(interaction);
    } else if (commandName === 'name') {
      result = await handleSystemCommands(interaction);
    } else if (commandName === 'なでしこ') {
      result = await handleNadesikoCommand(interaction);
    } else if (commandName === 'svg作成') {
      result = await handleSvgCreation(interaction);
    } else if (commandName === 'Make_is_a_Quate') {
      result = await handleMiqContextMenu(interaction);
    } else if (commandName === '自己紹介を保存するよ！') {
      result = await handleProfileContextMenu(interaction);
    }

    const responseData = {};
    if (typeof result === 'string') {
      responseData.content = result;
    } else if (typeof result === 'object') {
      Object.assign(responseData, result);
    }

    return res.status(200).json({
      type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
      data: responseData
    });
  }

  return res.status(400).send('Unknown interaction type');
}
