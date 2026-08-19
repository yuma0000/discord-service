import { handleDiscordCollections } from './services-firebase.js';

export async function handleCollectionCommands(interaction) {
  const options = interaction.data.options || [];
  const msgOpt = options.find(o => o.name === 'message');
  const message = msgOpt ? msgOpt.value : null;

  return await handleDiscordCollections(message, "random_message", "メッセージが一つも登録されてません。", `${message}\nをメッセージに追加しました。`, `${message}\nのメッセージを削除致しました。`);
}
