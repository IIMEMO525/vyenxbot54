module.exports = {
  name: 'اخضر',
  aliases: ['م'],
  category: 'القروبات',
  execute: async function(c) {
    const { gintoki, chatId, text: txt, isGroup, settings } = c;
    let text;
    if (!txt) {
      if (settings?.mention) {
        text = settings.mention;
      } else {
        text = `منشن جماعي`;
      }
    } else {
      text = txt;
    }
    let ginGr = isGroup ? (await gintoki.groupMetadata(chatId)).participants.map(a => a.id) : "";

    await gintoki.sendMessage(chatId, {
      text: `@${chatId}`,
      contextInfo: {
        mentionedJid: ginGr, 
        groupMentions: [
          {
            groupSubject: `${text}`,
            groupJid: chatId,
          },
        ],
      },
    });
  }
};