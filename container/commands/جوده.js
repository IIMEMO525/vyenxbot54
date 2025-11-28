const axios = require("axios");

module.exports = {
  name: "جوده",
  aliases: ["quality"],
  category: "أنمي",

  execute: async ({ gintoki, m, args, gintokireply }) => {
    const [animeId, episodeId, quality] = args;

    if (!animeId || !episodeId || !quality)
      return gintokireply("❌ الاستخدام: .جوده animeId episodeId 720p");

    try {
      await gintoki.sendMessage(m.chat, { react: { text: "🎬", key: m.key } });

      const watchUrl = `https://api.consumet.org/anime/gogoanime/watch/${episodeId}`;
      const { data } = await axios.get(watchUrl);

      const source = data.sources.find((s) => s.quality === quality);
      if (!source) return gintokireply("⚠️ الجودة المطلوبة غير متوفرة.");

      const videoUrl = source.url;

      // تحميل أو إرسال الفيديو حسب حجمه
      const head = await axios.head(videoUrl).catch(() => null);
      const sizeMB = (head?.headers["content-length"] || 0) / (1024 * 1024);

      if (sizeMB && sizeMB < 45) {
        await gintoki.sendMessage(
          m.chat,
          {
            video: { url: videoUrl },
            caption: `🎞️ الجودة: ${quality}\n📺 من ${animeId}`,
          },
          { quoted: m }
        );
      } else {
        await gintokireply(`📎 *رابط المشاهدة (${quality}):*\n${videoUrl}`);
      }

      await gintoki.sendMessage(m.chat, { react: { text: "✔️", key: m.key } });
    } catch (err) {
      console.error("⚠️ خطأ أثناء تحميل الفيديو:", err.message);
      gintokireply("🚨 حدث خطأ أثناء تحميل الفيديو.");
    }
  },
};