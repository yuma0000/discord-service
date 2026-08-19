import { DISCORD_TOKEN } from './config.js';

export async function handleSystemCommands(interaction) {
  const commandName = interaction.data.name;

  if (commandName === 'name') {
    const options = interaction.data.options || [];
    const nameOpt = options.find(o => o.name === 'name');
    const newName = nameOpt ? nameOpt.value : null;

    try {
      const res = await fetch('https://discord.com/api/v10/users/@me', {
        method: 'PATCH',
        headers: {
          Authorization: `Bot ${DISCORD_TOKEN}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ username: newName })
      });

      if (res.ok) {
        return `名前を **${newName}** に変更しました`;
      } else {
        const errData = await res.json();
        return `変更エラー: ${errData.message || '権限またはレートリミットエラー'}`;
      }
    } catch (e) {
      return `変更エラー: ${e.message}`;
    }
  }
  return "無効なコマンドです。";
}
