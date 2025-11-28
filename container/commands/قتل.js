const IMAGE_URL = "https://files.catbox.moe/x1rodr.jpg";

module.exports = {
  name: 'قتل',
  aliases: ['kill'],
  category: 'تسلية',
  desc: '⚔️ يرسل رسالة قتل مزخرفة مع صورة عند الرد على أحد',

  execute: async function({ gintoki, chatId, m }) {
    try {
      const quoted = m.message?.extendedTextMessage?.contextInfo;
      const target = quoted?.participant;
      const killer = m.sender;

      if (!quoted || !target) {
        return gintoki.sendMessage(chatId, { text: '💀 يجب أن ترد على رسالة الشخص الذي تريد قتله.' }, { quoted: m });
      }

      // نص منسق ومزخرف
      const killText = `
╭───────✦⚔️✦───────╮
💀 تم القضاء على الضحية:
@${target.split('@')[0]}
⚰️ على يد السفاح:
@${killer.split('@')[0]}
╰───────✦💢✦───────╯
`;

      // إرسال الصورة + النص
      await gintoki.sendMessage(chatId, {
        image: { url: IMAGE_URL },
        caption: killText,
        mentions: [target, killer]
      }, { quoted: m });

    } catch (error) {
      console.error('❌ خطأ في أمر قتل:', error);
      await gintoki.sendMessage(chatId, { text: '❌ حدث خطأ أثناء تنفيذ أمر القتل.' }, { quoted: m });
    }
  }
};