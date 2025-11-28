const fs = require('fs');
const gTTS = require('gtts');
const { prepareWAMessageMedia, generateWAMessageFromContent } = require('baileys-pro');

const IMAGE_URL = "https://files.catbox.moe/cuqc9o.jpg";

module.exports = {
  name: 'قول',
  aliases: ['tts', 'speak', 'talk'],
  category: '🎤 صوت',
  desc: '🔊 تحويل النص إلى صوت باستخدام Google TTS',

  execute: async function ({ gintoki, chatId, m, args, usedPrefix }) {
    try {
      const text = args.join(' ');
      if (!text)
        return gintoki.sendMessage(chatId, {
          text: `💬 اكتب الجملة بعد الأمر.\nمثال:\n${usedPrefix}قول صباح الخير 🌞`
        });

      // إنشاء الصوت
      const path = './say.mp3';
      const gtts = new gTTS(text, 'ar');
      gtts.save(path, async () => {
        const media = await prepareWAMessageMedia(
          { image: { url: IMAGE_URL } },
          { upload: gintoki.waUploadToServer }
        );

        const msg = generateWAMessageFromContent(
          chatId,
          {
            viewOnceMessage: {
              message: {
                interactiveMessage: {
                  header: { hasMediaAttachment: true, imageMessage: media.imageMessage },
                  body: { text: `🎤 *تم توليد الصوت بنجاح!*\n\n🗣️ النص:\n${text}` },
                  footer: { text: '🔊 Google TTS | PLOGIN BOT' },
                  nativeFlowMessage: {
                    buttons: [
                      {
                        name: "cta_url",
                        buttonParamsJson: JSON.stringify({
                          display_text: "📢 استمع الآن",
                          url: "https://google.com/search?q=text+to+speech"
                        })
                      }
                    ]
                  }
                }
              }
            }
          },
          { userJid: m.key.participant || chatId, quoted: m }
        );

        await gintoki.relayMessage(chatId, msg.message, { messageId: msg.key.id });

        // إرسال الصوت
        await gintoki.sendMessage(
          chatId,
          { audio: { url: path }, mimetype: 'audio/mpeg', ptt: true },
          { quoted: m }
        );

        fs.unlinkSync(path);
      });
    } catch (err) {
      console.error('TTS Error:', err);
      gintoki.sendMessage(chatId, { text: `❌ حدث خطأ أثناء توليد الصوت:\n${err.message}` });
    }
  }
};