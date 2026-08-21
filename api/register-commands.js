import { REST, Routes, SlashCommandBuilder, ContextMenuCommandBuilder, ApplicationCommandType } from 'discord.js';
import { DISCORD_TOKEN } from '../js/config.js';

const commands = [
  new SlashCommandBuilder()
    .setName('自己紹介')
    .setDescription('自己紹介を保存または表示をします')
    .addStringOption(opt => opt.setName('text').setDescription('自己紹介を入力してね、何も無ければ表示をします。'))
    .setIntegrationTypes([0, 1])
    .setContexts([0, 1, 2]),

  new SlashCommandBuilder()
    .setName('name')
    .setDescription('AIくん？の名前を変える')
    .addStringOption(opt => opt.setName('name').setDescription('名前を入れるのだ！').setRequired(true))
    .setIntegrationTypes([0, 1])
    .setContexts([0, 1, 2]),

  new SlashCommandBuilder()
    .setName('ランダムメッセージ')
    .setDescription('ランダムに追加したメッセージを返します')
    .addStringOption(opt => opt.setName('message').setDescription('追加または削除をします'))
    .setIntegrationTypes([0, 1])
    .setContexts([0, 1, 2]),

  new SlashCommandBuilder()
    .setName('svg作成')
    .setDescription('svgを作成出来ます')
    .addStringOption(opt => opt.setName('text').setDescription('svgコードを入力して下さい。').setRequired(true))
    .setIntegrationTypes([0, 1])
    .setContexts([0, 1, 2]),

  new SlashCommandBuilder()
    .setName('なでしこ')
    .setDescription('なでしこ3 プログラムの実行・名前付き保存・呼び出しを行います')
    .addStringOption(opt =>
      opt.setName('code')
         .setDescription('実行または保存するなでしこプログラム')
         .setRequired(false)
    )
    .addStringOption(opt =>
      opt.setName('name')
         .setDescription('プログラムの名前 (codeとセットで指定すると保存)')
         .setRequired(false)
    )
    .addStringOption(opt =>
      opt.setName('selects')
         .setDescription('保存済みプログラムの名前を選択して実行')
         .setAutocomplete(true) // ★ オートコンプリート有効化
         .setRequired(false)
    )
    .addBooleanOption(opt =>
      opt.setName('ephemeral')
         .setDescription('自分だけに表示するか？')
         .setRequired(false)
    )
    .setIntegrationTypes([0, 1])
    .setContexts([0, 1, 2]),

  new ContextMenuCommandBuilder()
    .setName('自己紹介を保存するよ！')
    .setType(ApplicationCommandType.Message)
    .setIntegrationTypes([0, 1])
    .setContexts([0, 1, 2]),
];

export default async function handler(req, res) {
  const rest = new REST({ version: '10' }).setToken(DISCORD_TOKEN);
  try {
    const appId = process.env.CLIENT_ID;
    const existingCommands = await rest.get(Routes.applicationCommands(appId));

    const entryPointCommand = Array.isArray(existingCommands)
      ? existingCommands.find(cmd => cmd.type === 4)
      : null;

    const payload = [...commands];
    if (entryPointCommand) payload.push(entryPointCommand);

    await rest.put(Routes.applicationCommands(appId), { body: payload });
    
    return res.status(200).send('✅ スラッシュコマンドの同期が完了しました！');
  } catch (error) {
    console.error(error);
    return res.status(500).send(`❌ 同期失敗: ${error.message}`);
  }
}
