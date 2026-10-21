import { saveProfile, loadProfile } from './services-firebase.js';

export async function handleProfileCommands(interaction) {
  const options = interaction.data.options || [];
  const textOpt = options.find(o => o.name === 'text');
  const text = textOpt ? textOpt.value : null;
  const userId = interaction.member?.user?.id || interaction.user?.id;

  if (text && text.trim()) {
    await saveProfile(userId, text.trim());
    return "自己紹介を保存したよ";
  } else {
    const intro = await loadProfile(userId);
    return intro || "まだ自己紹介は保存されてないよ";
  }
}

export async function handleProfileContextMenu(interaction) {
  const resolvedMessages = interaction.data.resolved?.messages || {};
  const targetMessage = Object.values(resolvedMessages)[0];
  if (!targetMessage) return "メッセージ情報が取得できませんでした。";

  const userId = targetMessage.author.id;
  const text = `${targetMessage.content}\n\n[元のメッセージへ](https://discord.com/channels/${interaction.guild_id}/${interaction.channel_id}/${targetMessage.id})`;
  await saveProfile(userId, text);
  return `${targetMessage.author.username}の自己紹介を保存したよ！\n[元のメッセージへ](https://discord.com/channels/${interaction.guild_id}/${interaction.channel_id}/${targetMessage.id})`;
}

export async function handleProfileEmbed(interaction) {
  const options = interaction.data.options || [];
  const name = options.find(o => o.name === '名前').value;
  const shumi = options.find(o => o.name === '趣味').value;
  const jusho = options.find(o => o.name === '住所').value;
  const age = options.find(o => o.name === '年齢').value;
  const seibetsu = options.find(o => o.name === '性別').value;
  const butsuyoku = options.find(o => o.name === '物欲').value;
  const koubutsu = options.find(o => o.name === '好物').value;
  const kibun = options.find(o => o.name === '気分').value;
  const sumaho = options.find(o => o.name === 'スマホ').value;
  const pasokon = options.find(o => o.name === 'パソコン').value;
  const animal = options.find(o => o.name === '動物').value;
  const hitokoto = options.find(o => o.name === '一言').value;
}
