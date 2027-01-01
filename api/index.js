import { verifyKey, InteractionType, InteractionResponseType } from 'discord-interactions';
import { handleProfileCommands, handleProfileContextMenu, handleProfileEmbed } from '../js/commands-profileCommands.js';
import { handleCollectionCommands } from '../js/commands-collectionCommands.js';
import { handleSystemCommands } from '../js/commands-systemCommands.js';
import { handleNadesikoCommand } from '../js/commands-runCommand.js';
import { searchNakoScriptNames } from '../js/services-firebase.js';
import { handleSvgCreation, handleMiqContextMenu } from '../js/commands-svgCommands.js';
import { handleOmikujiCommands, getOmikujiModal, drawOmikujiFromBox, handleOmikujiHiku } from '../js/commands-omikujiCommands.js';
import { waitUntil } from '@vercel/functions';

// ★ タイムゾーンを日本時間 (JST / UTF-8) に固定
process.env.TZ = 'Asia/Tokyo';

export const config = { api: { bodyParser: false } };

async function getRawBody(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

async function deferredWebhook(interaction, result) {
  try {
    const responseData = {};
    if (typeof result === 'string') responseData.content = result;
    else if (result && typeof result === 'object') Object.assign(responseData, result);

    const webhookUrl = `https://discord.com/api/v10/webhooks/${process.env.CLIENT_ID}/${interaction.token}/messages/@original`;
    await fetch(webhookUrl, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(responseData)
    });
  } catch (e) {
    console.log(e);
  }
}

export default async function handler(req, res) {
  try {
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

    // ★ 2. selects オートコンプリート処理 (Type 4)
    if (interaction.type === InteractionType.APPLICATION_COMMAND_AUTOCOMPLETE) {
      const focusedOption = (interaction.data.options || []).find(o => o.focused);

      if (focusedOption && focusedOption.name === 'selects') {
        const queryStr = focusedOption.value || '';
        const scripts = await searchNakoScriptNames(queryStr);

        const choices = scripts.map(s => ({
          name: `🌸 ${s.name} (${s.code.replace(/\n/g, ' ').slice(0, 30)})`,
          value: s.name // 選択されたらその名前がセットされる
        }));

        return res.status(200).json({
          type: InteractionResponseType.APPLICATION_COMMAND_AUTOCOMPLETE_RESULT, // Type 8
          data: { choices: choices.slice(0, 25) }
        });
      }
    }

    // 3. スラッシュコマンド (Type 2)
    if (interaction.type === InteractionType.APPLICATION_COMMAND) {
      const commandName = interaction.data.name;

      if (commandName === 'なでしこ') {
        waitUntil(
          (async () => {
            const result = await handleNadesikoCommand(interaction);
            await deferredWebhook(interaction, result);
          })()
        );

        const responseData = {};
        const ephemeral = interaction.data.options?.find(o => o.name === 'ephemeral')?.value || false;
        if (ephemeral) {
          responseData.flags = 64;
        }

        return res.status(200).json({
          type: InteractionResponseType.DEFERRED_CHANNEL_MESSAGE_WITH_SOURCE,
          data: responseData
        });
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
      } else if (commandName === '自己紹介-埋め込み') {
        result = await handleProfileEmbed(interaction);
      } else if (commandName === 'omikuji') {
        waitUntil(
          (async () => {
            const omikujiResult = await handleOmikujiCommands(interaction);
            await deferredWebhook(interaction, omikujiResult);
          })()
        );

        const responseData = {};
        return res.status(200).json({
          type: InteractionResponseType.DEFERRED_CHANNEL_MESSAGE_WITH_SOURCE,
          data: responseData
        });
      }

      const responseData = {};
      if (typeof result === 'string') responseData.content = result;
      else if (result && typeof result === 'object') Object.assign(responseData, result);

      return res.status(200).json({
        type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
        data: responseData
      });
    }

    // (type 3)
    if (interaction.type === InteractionType.MESSAGE_COMPONENT) {
      const cid = interaction.data.custom_id;
      if (cid === 'omikuji_open_modal') {
        return res.status(200).json(getOmikujiModal());
      }
      const boxMatch = cid.match(/^omikuji_quick_box_(\d+)$/);
      if (boxMatch) {
        const data = await handleOmikujiHiku(interaction, Number(boxMatch[1]));
        return res.status(200).json({
          type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
          data
        });
      }
    }

    // (type 5)
    if (interaction.type === InteractionType.MODAL_SUBMIT) {
      if (interaction.data.custom_id === 'omikuji_draw_modal') {
        const boxInput = interaction.data.components?.[0]?.components?.[0]?.value;
        const data = await drawOmikujiFromBox(interaction, boxInput);

        // 元のパネルはそのまま残し、別メッセージとして結果を返信
        return res.status(200).json({
          type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
          data
        });
      }
    }

    return res.status(400).send('Unknown interaction type');
  } catch (e) {
    console.log(e);
    if (!res.headersSent) {
      return res.status(500).json({ error: 'Internal Server Error' });
    }
  }
}
