import { verifyKey, InteractionType, InteractionResponseType } from 'discord-interactions';
import { handleProfileCommands, handleProfileContextMenu } from '../commands-profileCommands.js';
import { handleCollectionCommands } from '../commands-collectionCommands.js';
import { handleSystemCommands } from '../commands-systemCommands.js';
import { handleNadesikoCommand } from '../commands-runCommand.js';

export default async function handler(req, res) {
  // 1. POST リクエスト以外は拒否
  if (req.method !== 'POST') {
    return res.status(405).send('Method Not Allowed');
  }

  const signature = req.headers['x-signature-ed25519'];
  const timestamp = req.headers['x-signature-timestamp'];
  const rawBody = JSON.stringify(req.body);

  // 2. Discord 署名検証
  const isValid = verifyKey(
    rawBody,
    signature,
    timestamp,
    process.env.DISCORD_PUBLIC_KEY
  );

  if (!isValid) {
    return res.status(401).send('Invalid request signature');
  }

  const interaction = req.body;

  // 3. PING (Discord検証用) -> PONG
  if (interaction.type === InteractionType.PING) {
    return res.status(200).json({ type: InteractionResponseType.PONG });
  }

  // 4. スラッシュコマンドの処理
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
      result = await handleNadesikoCommand(interaction); // evalもfsもそのまま動く！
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
