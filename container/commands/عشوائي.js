const fs = require("fs");
const path = require("path");

const pointsFile = path.join(__dirname, "../data/points.json");

// إنشاء ملف النقاط إذا غير موجود
if (!fs.existsSync(pointsFile)) {
  fs.mkdirSync(path.dirname(pointsFile), { recursive: true });
  fs.writeFileSync(pointsFile, JSON.stringify({}, null, 2));
}

module.exports = {
  name: "عشوائي",
  aliases: ["خمن", "تخمين"],
  category: "تسلية",
  desc: "🎲 لعبة تخمين رقم - أول واحد يجاوب صح يأخذ نقطة",

  execute: async ({ gintoki, chatId }) => {
    try {
      let points = JSON.parse(fs.readFileSync(pointsFile));

      // توليد الرقم العشوائي
      const randomNumber = Math.floor(Math.random() * 50) + 1;

      // إرسال السؤال
      await gintoki.sendMessage(chatId, {
        text:
          "🎲 *لعبة التخمين!*\n" +
          "خمن الرقم بين **1 - 50**\n" +
          "👀 أول واحد يجاوب صح راح يأخذ نقطة!"
      });

      // مستمع للرسائل
      const listener = async (msg) => {
        try {
          let message = msg.messages?.[0];
          if (!message || message.key.remoteJid !== chatId) return;

          let sender = message.key.participant || message.key.remoteJid;
          let text = message.message?.conversation 
                  || message.message?.extendedTextMessage?.text;

          if (!text) return;

          // تحويل الكتابة لرقم
          let guess = parseInt(text);

          if (guess === randomNumber) {
            // إضافة نقطة
            if (!points[sender]) points[sender] = 0;
            points[sender]++;

            fs.writeFileSync(pointsFile, JSON.stringify(points, null, 2));

            await gintoki.sendMessage(chatId, {
              text:
                `🎉 *إجابة صحيحة!*\n` +
                `@${sender.split("@")[0]} خمن الرقم الصحيح 🔥\n\n` +
                `🔢 الرقم كان: *${randomNumber}*\n` +
                `⭐ نقاطك الآن: *${points[sender]}*`,
              mentions: [sender]
            });

            // إيقاف الاستماع بعد أول فائز
            gintoki.ev.off("messages.upsert", listener);
          }

        } catch (err) {
          console.log("Guess Error:", err);
        }
      };

      // تفعيل الاستماع
      gintoki.ev.on("messages.upsert", listener);

    } catch (e) {
      console.log("General Error:", e);
    }
  }
};