import { REST, Routes, SlashCommandBuilder, ContextMenuCommandBuilder, ApplicationCommandType } from 'discord.js';
import { DISCORD_TOKEN, CLIENT_ID } from '../js/config.js';

const commands = [
  new SlashCommandBuilder().setName('自己紹介').setDescription('自己紹介を保存または表示をします').addStringOption(opt => opt.setName('text').setDescription('自己紹介を入力してね、何も無ければ表示をします。')),
  new SlashCommandBuilder().setName('name').setDescription('AIくん？の名前を変える').addStringOption(opt => opt.setName('name').setDescription('名前を入れるのだ！').setRequired(true)),
  new SlashCommandBuilder().setName('ランダムメッセージ').setDescription('ランダムに追加したメッセージを返します').addStringOption(opt => opt.setName('message').setDescription('追加または削除をします')),
  new SlashCommandBuilder().setName('svg作成').setDescription('svgを作成出来ます').addStringOption(opt => opt.setName('text').setDescription('svgコードを入力して下さい。').setRequired(true)),
  new SlashCommandBuilder().setName('なでしこ').setDescription('なでしこ3 プログラムを実行・入力します').addStringOption(opt =>
    opt.setName('code').setDescription('なでしこコード (空欄の場合は入力パネルが開きます)').setRequired(false)).addBooleanOption(opt =>
      opt.setName('ephemeral').setDescription('自分だけに表示するか？').setRequired(false)
  ),
  new ContextMenuCommandBuilder().setName('自己紹介を保存するよ！').setType(ApplicationCommandType.Message),
];

const rest = new REST({ version: '10' }).setToken(DISCORD_TOKEN);

(async () => {
  try {
    console.log('スラッシュコマンドの同期を開始します...');
    await rest.put(Routes.applicationCommands(CLIENT_ID), { body: commands });
    console.log('同期完了！');
  } catch (error) {
    console.error('同期失敗:', error);
  }
})();
