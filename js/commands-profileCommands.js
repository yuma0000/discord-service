import { EmbedBuilder } from 'discord.js';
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
  try{
    const options = interaction.data.options || [];
    const embed = new EmbedBuilder();
    let name = '';
    let value = '';
    let fields = [];
    for(let i = 0; i < options.length; i++) {
      name = options[i].name;
      value = options[i].value;
      if(name === '名前') {
        embed.setTitle(value);
      }
      else {
        fields.push({name: name, value: value, inline: false});
      }
    }
    embed.addFields(fields);
    return {embeds: [embed]};
  } catch(e) {
    console.log(e);
  }
}
