const GIF_URL = "https://files.catbox.moe/shglrs.mp4";

module.exports = {
  name: 'بوسه',
  aliases: ['بوسة', 'kiss'],
  category: 'ترفيه',
  desc: '💕 يرسل رسالة بوسة رومانسية مع فيديو GIF عند الرد على أحد',

  execute: async function({ gintoki, chatId, m }) {
    try {
      const quoted = m.message?.extendedTextMessage?.contextInfo;
      const target = quoted?.participant;
      const sender = m.sender;

      if (!quoted || !target) {
        return gintoki.sendMessage(chatId, { 
          text: '💋 يجب أن ترد على رسالة الشخص الذي تريد إرسال بوسة له.' 
        }, { quoted: m });
      }

      // نص منسق ومزخرف
      const kissText = `
╭───────✦💕✦───────╮
💋 أرسل لك بوسة حارة:
@${sender.split('@')[0]}
🎀 إلى حبيبي/حبيبتي:
@${target.split('@')[0]}
╰───────✦✨✦───────╯
`;

      // إرسال الفيديو (GIF) + النص
      await gintoki.sendMessage(chatId, {
        video: { url: GIF_URL },
        caption: kissText,
        gifPlayback: true,
        mentions: [target, sender]
      }, { quoted: m });

    } catch (error) {
      console.error('❌ خطأ في أمر بوسه:', error);
      await gintoki.sendMessage(chatId, { 
        text: '❌ حدث خطأ أثناء تنفيذ أمر البوسة.' 
      }, { quoted: m });
    }
  }
};