// plugins/حمل.js
const axios = require("axios");

module.exports = {
  name: "حمل",
  command: "حمل",
  category: "ميديا",
  description: "تحميل فيديو وصوت من TikTok برسالتين مستقلة",

  async execute({ gintoki, chatId, m, args, usedPrefix }) {
    try {
      const url = args.join(" ").trim();

      if (!url || !url.includes("tiktok.com")) {
        return gintoki.sendMessage(
          chatId,
          { text: `❌ | اكتب رابط تيك توك صحيح!\nمثال:\n${usedPrefix}حمل https://www.tiktok.com/...` },
          { quoted: m }
        );
      }

      // API ثابت ولا يعطل (TiklyDown)
      const api = `https://api.tiklydown.eu.org/api/download?url=${encodeURIComponent(url)}`;
      const { data } = await axios.get(api);

      if (!data || !data.data) {
        return gintoki.sendMessage(chatId, { text: "❌ | فشل الحصول على بيانات الفيديو!" }, { quoted: m });
      }

      const info = data.data;
      const videoURL = info.play;
      const audioURL = info.music;

      // إرسال الفيديو أولاً
      if (videoURL) {
        const vFile = await axios.get(videoURL, { responseType: "arraybuffer" });

        await gintoki.sendMessage(
          chatId,
          {
            video: Buffer.from(vFile.data),
            caption: "🎥 تم تحميل الفيديو بنجاح!"
          },
          { quoted: m }
        );
      } else {
        await gintoki.sendMessage(chatId, { text: "❌ | لا يوجد فيديو متاح للتحميل!" }, { quoted: m });
      }

      // إرسال الصوت بعد الفيديو
      if (audioURL) {
        const aFile = await axios.get(audioURL, { responseType: "arraybuffer" });

        await gintoki.sendMessage(
          chatId,
          {
            audio: Buffer.from(aFile.data),
            mimetype: "audio/mp4",
            fileName: "tiktok_audio.mp3",
            ptt: false
          },
          { quoted: m }
        );
      } else {
        await gintoki.sendMessage(chatId, { text: "⚠️ | لا يوجد صوت في هذا المقطع!" }, { quoted: m });
      }

    } catch (err) {
      console.error(err);
      return gintoki.sendMessage(chatId, { text: `⚠️ خطأ أثناء التحميل:\n${err.message}` }, { quoted: m });
    }
  }
};