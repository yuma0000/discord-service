import { verifyKey, InteractionType, InteractionResponseType } from 'discord-interactions';
import { handleProfileCommands, handleProfileContextMenu } from '../js/commands-profileCommands.js';
import { handleCollectionCommands } from '../js/commands-collectionCommands.js';
import { handleSystemCommands } from '../js/commands-systemCommands.js';
import { handleNadesikoCommand } from '../js/commands-runCommand.js';
import { DISCORD_PUBLIC_KEY } from '../js/config.js';

export default async function handler(req, res) {
  // POST リクエスト以外は拒否
  if (req.method !== 'POST') {
    return res.status(405).send('Method Not Allowed');
  }

  const signature = req.headers['x-signature-ed25519'];
  const timestamp = req.headers['x-signature-timestamp'];
  
  // Vercel では req.body が自動的にオブジェクト化されている場合があるため文字列化
  const rawBody = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);

  // 1. Discord 署名検証
  const isValid = verifyKey(
    rawBody,
    signature,
    timestamp,
    DISCORD_PUBLIC_KEY
  );

  if (!isValid) {
    return res.status(401).send('Invalid request signature');
  }

  const interaction = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;

  // 2. PING (Discord検証用) -> PONG
  if (interaction.type === InteractionType.PING) {
    return res.status(200).json({ type: InteractionResponseType.PONG });
  }

  // 3. スラッシュコマンドの処理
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
