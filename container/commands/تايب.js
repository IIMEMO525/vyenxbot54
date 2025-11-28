module.exports = {
  name: "تايب",
  desc: "⌨️ سرعة كتابة",
  category: "تسلية",

  execute: async ({ gintoki, chatId }) => {
    try {
      const speeds = [
        "⌨️ سرعة الكتابة: 10 WPM",
        "⌨️ سرعة الكتابة: 25 WPM",
        "⌨️ سرعة الكتابة: 42 WPM",
        "⌨️ سرعة الكتابة: 63 WPM",
        "⌨️ سرعة الكتابة: 89 WPM",
        "⌨️ سرعة الكتابة: 120 WPM ⚡"
      ];

      const random = speeds[Math.floor(Math.random() * speeds.length)];

      await gintoki.sendMessage(chatId, { text: random });

    } catch (e) {
      console.log(e);
    }
  }
};