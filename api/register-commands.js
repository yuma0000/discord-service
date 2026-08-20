import { REST, Routes, SlashCommandBuilder, ContextMenuCommandBuilder, ApplicationCommandType } from 'discord.js';
import { DISCORD_TOKEN, CLIENT_ID } from '../js/config.js';

const commands = [
  new SlashCommandBuilder()
    .setName('自己紹介')
    .setDescription('自己紹介を保存または表示をします')
    .addStringOption(opt => opt.setName('text').setDescription('自己紹介を入力してね、何も無ければ表示をします。'))
    .setIntegrationTypes([0, 1]) // 0: サーバー導入, 1: ユーザー追加
    .setContexts([0, 1, 2]),      // 0: サーバー, 1: Bot DM, 2: 他鯖/グループDM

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
    .setDescription('なでしこ3 プログラムを実行・入力します')
    .addStringOption(opt => opt.setName('code').setDescription('なでしこコード (空欄の場合は入力パネルが開きます)').setRequired(false))
    .addBooleanOption(opt => opt.setName('ephemeral').setDescription('自分だけに表示するか？').setRequired(false))
    .setIntegrationTypes([0, 1])
    .setContexts([0, 1, 2]),

  new ContextMenuCommandBuilder()
    .setName('自己紹介を保存するよ！')
    .setType(ApplicationCommandType.Message)
    .setIntegrationTypes([0, 1])
    .setContexts([0, 1, 2]),
];

async function registerCommands() {
  const rest = new REST({ version: '10' }).setToken(DISCORD_TOKEN);
  try {
    console.log('スラッシュコマンドの同期を開始します...');

    // 1. 既存の登録済みコマンドを取得
    const existingCommands = await rest.get(Routes.applicationCommands(CLIENT_ID));

    // 2. Entry Point コマンド (Type 4) を削除せずに維持 (エラー 50240 対策)
    const entryPointCommand = Array.isArray(existingCommands)
      ? existingCommands.find(cmd => cmd.type === 4)
      : null;

    const payload = [...commands];
    if (entryPointCommand) {
      payload.push(entryPointCommand);
    }

    // 3. コマンドを一括更新 (PUT)
    await rest.put(Routes.applicationCommands(CLIENT_ID), { body: payload });
    console.log('✅ スラッシュコマンドの同期が完了しました！');
  } catch (error) {
    console.error('❌ 同期失敗:', error);
  }
}

registerCommands();
