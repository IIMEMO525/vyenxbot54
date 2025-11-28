const fs = require("fs");
const path = require("path");

const pointsFile = path.join(__dirname, "../data/points.json");

module.exports = {
  name: "نقاط",
  aliases: ["top", "اعلى_نقاط", "ترتيب"],
  category: "تسلية",
  desc: "⭐ عرض أكثر شخص يملك نقاط",

  execute: async ({ gintoki, chatId }) => {
    try {
      if (!fs.existsSync(pointsFile)) {
        return gintoki.sendMessage(chatId, { text: "⚠️ لا يوجد نقاط بعد." });
      }

      let points = JSON.parse(fs.readFileSync(pointsFile));

      let users = Object.entries(points); // [ ["رقم", نقاط], ... ]

      if (users.length === 0) {
        return gintoki.sendMessage(chatId, { text: "⚠️ لا يوجد أي لاعب بعد." });
      }

      // ترتيب من الأكثر للأقل
      users.sort((a, b) => b[1] - a[1]);

      let top = users[0]; // أول واحد

      let user = top[0];       // رقم الشخص
      let score = top[1];      // نقاطه

      await gintoki.sendMessage(chatId, {
        text:
          `🏆 *أعلى لاعب بالنقاط!*\n\n` +
          `👤 اللاعب: @${user.split("@")[0]}\n` +
          `⭐ نقاطه: *${score}*\n\n` +
          `🔥 استمر يا بطل!`,
        mentions: [user]
      });

    } catch (err) {
      console.log("Top Error:", err);
    }
  }
};