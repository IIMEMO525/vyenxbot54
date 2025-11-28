const axios = require('axios');
const { generateWAMessageFromContent, prepareWAMessageMedia } = require('baileys-pro');

const IMAGE_URL = "https://files.catbox.moe/1obov1.jpg"; // صورة رمزية جميلة لنيكي
const apiBase = "https://api.tiklydown.eu.org/api/download?url=";

module.exports = {
  name: 'نيكي',
  aliases: ['tiktok', 'تيك', 'tiky', 'niky'],
  category: '🎬 تحميل',
  desc: '📲 تحميل فيديو من تيك توك بدون حقوق كملاحظة فيديو (دائرية)',

  execute: async function ({ gintoki, chatId, m, senderId, pushname, args, usedPrefix }) {
    try {
      const url = args[0];

      if (!url) {
        return gintoki.sendMessage(chatId, {
          text: `❌ أرسل رابط تيك توك بعد الأمر.\n\n📌 مثال:\n${usedPrefix}نيكي https://vm.tiktok.com/xxxxxx/`
        }, { quoted: m });
      }

      // 🖼️ عرض واجهة تفاعلية قبل التحميل
      const media = await prepareWAMessageMedia({ image: { url: IMAGE_URL } }, { upload: gintoki.waUploadToServer });
      const caption = `🎬 تم الكشف عن رابط تيك توك!\n\nهل ترغب بتحميل الفيديو كملاحظة دائرية (PTV)؟`;

      const msg = generateWAMessageFromContent(chatId, {
        viewOnceMessage: {
          message: {
            interactiveMessage: {
              header: { hasMediaAttachment: true, imageMessage: media.imageMessage },
              body: { text: caption },
              footer: { text: "📱 NIKY | TIKTOK DOWNLOADER" },
              nativeFlowMessage: {
                buttons: [{
                  name: "single_select",
                  buttonParamsJson: JSON.stringify({
                    title: "🎥 اختر طريقة التحميل",
                    sections: [{
                      title: "خيارات التحميل",
                      rows: [
                        { title: "🔵 تحميل كملاحظة (دائرية)", id: `${usedPrefix}نيكي-تحميل ${encodeURIComponent(url)}|ptv` },
                        { title: "🟢 تحميل كفيديو عادي", id: `${usedPrefix}نيكي-تحميل ${encodeURIComponent(url)}|video` }
                      ]
                    }]
                  })
                }]
              }
            }
          }
        }
      }, { userJid: senderId, quoted: m });

      await gintoki.relayMessage(chatId, msg.message, { messageId: msg.key.id });

    } catch (err) {
      console.error(err);
      gintoki.sendMessage(chatId, { text: `❌ حدث خطأ: ${err.message}` });
    }
  },

  onMessage: async function ({ gintoki, m, rawText, chatId, senderId, usedPrefix }) {
    try {
      const text = rawText.trim();

      // 🧩 التحقق من أمر التحميل
      if (new RegExp(`^\\${usedPrefix}نيكي-تحميل`, 'i').test(text)) {
        const [encodedUrl, type] = text.replace(/^.*نيكي-تحميل\s*/i, "").split("|");
        if (!encodedUrl) {
          return gintoki.sendMessage(chatId, { text: "⚠️ لم يتم العثور على رابط." });
        }

        const tiktokUrl = decodeURIComponent(encodedUrl);
        await gintoki.sendMessage(chatId, { text: "⏳ جاري جلب الفيديو من تيك توك..." });

        // 🔗 جلب الفيديو من API
        const apiUrl = `${apiBase}${encodeURIComponent(tiktokUrl)}`;
        const { data } = await axios.get(apiUrl).catch(() => ({ data: null }));
        const videoUrl = data?.video?.noWatermark;

        if (!videoUrl) {
          return gintoki.sendMessage(chatId, { text: "⚠️ لم أستطع تحميل الفيديو، تأكد من أن الرابط صحيح." });
        }

        // 💾 إرسال الفيديو
        const isPTV = type === "ptv";
        await gintoki.sendMessage(
          chatId,
          {
            video: { url: videoUrl },
            mimetype: "video/mp4",
            caption: isPTV ? "🎥 تم تحميل الفيديو كملاحظة دائرية!" : "🎬 تم تحميل الفيديو بنجاح!",
            ptv: isPTV
          },
          { quoted: m }
        );
      }

    } catch (err) {
      console.error(err);
      gintoki.sendMessage(chatId, { text: `❌ خطأ أثناء تحميل الفيديو:\n${err.message}` });
    }
  }
};