import { verifyKey } from 'discord-interactions';
import { DISCORD_PUBLIC_KEY, CLIENT_ID } from './config.js';
import { checkGuildPermission } from './utils-permission.js';

import { handleProfileCommands, handleProfileContextMenu } from './commands-profileCommands.js';
import { handleCollectionCommands } from './commands-collectionCommands.js';
import { handleSvgCreation, handleMiqContextMenu } from './commands-svgCommands.js';
import { handleSystemCommands } from './commands-systemCommands.js';
import { handleNadesikoCommand } from './commands-runCommand.js';

// Discord Webhook 経由でファイルを送信するヘルパー
async function sendFollowupFile(interactionToken, fileData, contentText = '') {
  const formData = new FormData();
  formData.append('files[0]', new Blob([fileData.buffer], { type: fileData.type }), fileData.name);
  if (contentText) {
    formData.append('payload_json', JSON.stringify({ content: contentText }));
  }

  const url = `https://discord.com/api/v10/webhooks/${CLIENT_ID}/${interactionToken}/messages/@original`;
  await fetch(url, {
    method: 'PATCH',
    body: formData
  });
}

export const handler = async (event) => {
  const signature = event.headers['x-signature-ed25519'] || event.headers['X-Signature-Ed25519'];
  const timestamp = event.headers['x-signature-timestamp'] || event.headers['X-Signature-Timestamp'];
  const body = event.body;

  // 1. Ed25519 署名検証
  const isValidRequest = verifyKey(body, signature, timestamp, DISCORD_PUBLIC_KEY);
  if (!isValidRequest) {
    return { statusCode: 401, body: 'Bad request signature' };
  }

  const interaction = JSON.parse(body);

  // 2. Discord Developer Portal の検証用 PING (Type 1)
  if (interaction.type === 1) {
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 1 })
    };
  }

  // 3. ギルド権限チェック
  if (!checkGuildPermission(interaction.guild_id)) {
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 4,
        data: { content: 'ここでは利用できません。', flags: 64 }
      })
    };
  }

  // 4. スラッシュコマンド (Type 2) & コンテキストメニュー (Type 2)
  if (interaction.type === 2) {
    const commandName = interaction.data.name;
    const isEphemeral = (interaction.data.options || []).find(o => o.name === 'ephemeral')?.value || false;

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

    // 画像ファイル返却の場合（非同期 Followup）
    if (result && typeof result === 'object' && result.file) {
      // 一旦 DEFERRED (Type 5) を即時レスポンス
      // Lambda 内で直接 Followup を更新してから終了
      await sendFollowupFile(interaction.token, result.file, result.text || '');
      return {
        statusCode: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 5, data: { flags: isEphemeral ? 64 : 0 } })
      };
    }

    // オブジェクト (Embed等) またはテキスト返却
    const responseData = { flags: isEphemeral ? 64 : 0 };
    if (typeof result === 'string') {
      responseData.content = result;
    } else if (typeof result === 'object') {
      Object.assign(responseData, result);
    }

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 4,
        data: responseData
      })
    };
  }

  return { statusCode: 400, body: 'Unknown interaction type' };
};