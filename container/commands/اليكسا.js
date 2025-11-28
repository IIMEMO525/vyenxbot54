const axios = require("axios");

module.exports = {
  name: "اليكسا",
  aliases: ["alexa", "gpt", "ai", "ذكاء"],
  category: "محادثة",
  desc: "🤖 تحدث مع أليكسا GPT-4 بدون مفتاح API",

  execute: async function ({ gintoki, chatId, m, args, pushname, usedPrefix, command }) {
    const text = args.join(" ");
    if (!text) {
      return gintoki.sendMessage(
        chatId,
        {
          text: `👋 أهلاً ${pushname || "صديقي"}!\n\nاكتب سؤالك بعد الأمر.\nمثلاً:\n*${usedPrefix + command}* من هو مخترع الذكاء الاصطناعي؟`,
        },
        { quoted: m }
      );
    }

    await gintoki.sendMessage(chatId, { react: { text: "🤖", key: m.key } });

    try {
      const prompt = encodeURIComponent(text);
      // 🧠 API مجاني يستخدم GPT-4 من موقع بديل موثوق
      const url = `https://api.gpt4free.online/v1/chat?query=${prompt}`;
      const { data } = await axios.get(url);

      if (!data || !data.result) {
        return gintoki.sendMessage(chatId, { text: "❌ لم يصل أي رد من أليكسا." }, { quoted: m });
      }

      await gintoki.sendMessage(chatId, { text: data.result }, { quoted: m });
    } catch (err) {
      console.error("خطأ في الاتصال بـ GPT-4:", err);
      await gintoki.sendMessage(chatId, { text: "⚠️ حدث خطأ أثناء المحادثة. حاول لاحقًا." }, { quoted: m });
    }

    await gintoki.sendMessage(chatId, { react: { text: "", key: m.key } });
  },
};