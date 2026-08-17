import { verifyKey, InteractionType, InteractionResponseType } from 'discord-interactions';
import { checkGuildPermission } from './utils-permission.js';

import { handleProfileCommands, handleProfileContextMenu } from './commands-profileCommands.js';
import { handleCollectionCommands } from './commands-collectionCommands.js';
import { handleSvgCreation, handleMiqContextMenu } from './commands-svgCommands.js';
import { handleSystemCommands } from './commands-systemCommands.js';
import { handleNadesikoCommand } from './commands-runCommand.js';

export default {
  async fetch(request, env, ctx) {
    if (request.method !== 'POST') {
      return new Response('Method Not Allowed', { status: 405 });
    }

    const signature = request.headers.get('x-signature-ed25519');
    const timestamp = request.headers.get('x-signature-timestamp');
    const body = await request.text();

    console.log('method:', request.method);
    console.log('signature present:', !!signature);
    console.log('timestamp present:', !!timestamp);
    console.log('body length:', body.length);

    const publicKey = env.DISCORD_PUBLIC_KEY || process.env.DISCORD_PUBLIC_KEY;
    console.log('public key present:', !!publicKey);
    console.log('public key length:', publicKey?.length);

    let parsedBody;
    try {
      parsedBody = JSON.parse(body);
      console.log('interaction type:', parsedBody.type);
      } catch (e) {
      console.error('JSON parse error:', e.message);
    }

    const isValidRequest = await verifyKey(body, signature, timestamp, publicKey);
    console.log('signature verified:', isValidRequest);

    if (!isValidRequest) {
      console.error('AUTH FAILED: invalid request signature');
      return new Response('Invalid request signature', { status: 401 });
    }
    
    if (!signature || !timestamp || !body) {
      return new Response('Bad Request', { status: 401 });
    }

    const interaction = JSON.parse(body);

    // 1. PING (Type 1)
    if (interaction.type === InteractionType.PING) {
      return new Response(JSON.stringify({ type: InteractionResponseType.PONG }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // 2. ギルドチェック
    if (!checkGuildPermission(interaction.guild_id)) {
      return new Response(JSON.stringify({
        type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
        data: { content: 'ここでは利用できません。', flags: 64 }
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // 3. APPLICATION_COMMAND (Type 2)
    if (interaction.type === InteractionType.APPLICATION_COMMAND) {
      const commandName = interaction.data.name;
      const isEphemeral = (interaction.data.options || []).find(o => o.name === 'ephemeral')?.value || false;

      let result = null;

      // 3秒以内に終わる可能性が低いコマンド
      const SLOW_COMMANDS = ['なでしこ', 'svg作成'];

      if (SLOW_COMMANDS.includes(commandName)) {
        // 先に遅延応答を返す（Discordに「処理中」と表示）
        ctx.waitUntil((async () => {
          let result = null;
          try {
            if (commandName === 'なでしこ') {
              result = await handleNadesikoCommand(interaction, env);
            } else if (commandName === 'svg作成') {
              result = await handleSvgCreation(interaction, env);
            }
          } catch (e) {
            console.error('Command handler error:', commandName, e.message);
            result = `エラーが発生しました: ${e.message}`;
          }

          // フォローアップメッセージを送信
          await fetch(`https://discord.com/api/v10/webhooks/${interaction.application_id}/${interaction.token}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(
              typeof result === 'string' ? { content: result } : result
            ),
          });
        })());

        // 3秒以内に遅延応答を返す
        return new Response(JSON.stringify({
          type: InteractionResponseType.DEFERRED_CHANNEL_MESSAGE_WITH_SOURCE,
        }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }


      
      if (commandName === '自己紹介') {
        result = await handleProfileCommands(interaction);
      } else if (commandName === 'ランダムメッセージ') {
        result = await handleCollectionCommands(interaction);
      } else if (commandName === 'name') {
        result = await handleSystemCommands(interaction);
      //} else if (commandName === 'なでしこ') {
        //result = await handleNadesikoCommand(interaction);
      //} else if (commandName === 'svg作成') {
        //result = await handleSvgCreation(interaction);
      } else if (commandName === 'Make_is_a_Quate') {
        result = await handleMiqContextMenu(interaction);
      } else if (commandName === '自己紹介を保存するよ！') {
        result = await handleProfileContextMenu(interaction);
      }

      const responseData = { flags: isEphemeral ? 64 : 0 };
      if (typeof result === 'string') {
        responseData.content = result;
      } else if (typeof result === 'object') {
        Object.assign(responseData, result);
      }

      return new Response(JSON.stringify({
        type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
        data: responseData
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return new Response('Unknown Interaction', { status: 400 });
  }
};
