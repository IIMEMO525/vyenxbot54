const fs = require("fs");
const path = require("path");

const DATA_PATH = path.join(__dirname, "../data/elite.json");
const OWNER = "2010xxxxxxxx@s.whatsapp.net"; // 🔹 غيّر لرقمك الكامل مع @s.whatsapp.net

// 🔹 تحميل حالة النخبة
function loadElite() {
  if (!fs.existsSync(DATA_PATH)) {
    fs.mkdirSync(path.dirname(DATA_PATH), { recursive: true });
    fs.writeFileSync(DATA_PATH, JSON.stringify({ active: false }, null, 2));
  }
  return JSON.parse(fs.readFileSync(DATA_PATH)).active;
}

// 🔹 حفظ حالة النخبة
function saveElite(status) {
  fs.writeFileSync(DATA_PATH, JSON.stringify({ active: status }, null, 2));
}

module.exports = {
  command: ["نخبة", "نخبه"],
  category: "النظام",
  description: "تشغيل أو إيقاف وضع النخبة (للأونر فقط)",

  async execute(sock, msg, args) {
    const sender = msg.key.participant || msg.key.remoteJid;
    const chatId = msg.key.remoteJid;
    const cmd = args[0]?.toLowerCase();

    // ✅ فحص المالك
    if (sender !== OWNER) {
      return sock.sendMessage(chatId, { text: "🚫 هذا الأمر خاص بالمالك فقط." }, { quoted: msg });
    }

    if (cmd === "اون") {
      saveElite(true);
      await sock.sendMessage(chatId, { text: "✅ تم تفعيل وضع النخبة.\n⚙️ الأوامر الآن محصورة على المالك فقط." }, { quoted: msg });
    } else if (cmd === "اوف") {
      saveElite(false);
      await sock.sendMessage(chatId, { text: "❎ تم تعطيل وضع النخبة.\n👥 الأوامر متاحة للجميع الآن." }, { quoted: msg });
    } else {
      await sock.sendMessage(chatId, { text: "⚙️ استخدم:\n.nخبة اون — لتفعيل\n.nخبة اوف — لتعطيل" }, { quoted: msg });
    }
  }
};