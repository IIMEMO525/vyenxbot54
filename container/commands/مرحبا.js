module.exports = {
  name: "مرحبا",
  aliases: ["hello", "hi"],
  desc: "يرسل رسالة ترحيب بشكل مشابه لرسالة Meta AI",
  category: "عام",
  
  execute: async function (ctx) {
    const { gintoki, chatId } = ctx;

    // إرسال الرسالة بشكل بسيط بدون اقتباس
    await gintoki.sendMessage(chatId, {
      text: "مرحبًا 👋 كيف يمكنني مساعدتك اليوم؟"
    });
  }
};