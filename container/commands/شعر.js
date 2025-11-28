const axios = require("axios");

module.exports = {
  name: "شعر",
  desc: "✍️ ذكاء اصطناعي عربي يولّد شعر عن موضوع تختاره (بدون OpenAI)",
  category: "تفاعلي",

  execute: async ({ gintoki, chatId, args, m }) => {
    const topic = args.join(" ");
    if (!topic) {
      return gintoki.sendMessage(chatId, { text: "💬 اكتب الموضوع بعد الأمر مثل:\n`.شعر الغروب` أو `.شعر محمد`" }, { quoted: m });
    }

    await gintoki.sendMessage(chatId, { text: `🪶 جاري تأليف الشعر عن *${topic}*... ⏳` }, { quoted: m });

    try {
      const res = await axios.post(
        "https://api-inference.huggingface.co/models/akhooli/arabic-poetry-generator",
        { inputs: `اكتب شعر جميل عن ${topic}` },
        { headers: { "Content-Type": "application/json" } }
      );

      const poem = res.data[0]?.generated_text || "⚠️ لم يتم توليد شعر حالياً، حاول مجدداً.";

      await gintoki.sendMessage(chatId, { text: `🎭 *شعر عن ${topic}:*\n\n${poem}` }, { quoted: m });
    } catch (err) {
      console.error(err);
      await gintoki.sendMessage(chatId, { text: "⚠️ حدث خطأ أثناء توليد الشعر.\n🔁 حاول لاحقاً." }, { quoted: m });
    }
  },
};