const fs = require("fs");
const path = require("path");

const dataFile = path.join(__dirname, "../data/players.json");

// تأكد من وجود الملف
if (!fs.existsSync(dataFile)) {
  fs.writeFileSync(dataFile, JSON.stringify({}));
}

const loadData = () => JSON.parse(fs.readFileSync(dataFile));
const saveData = (data) => fs.writeFileSync(dataFile, JSON.stringify(data, null, 2));

// قائمة الألعاب
const games = ["🎯 فري فاير", "🧱 ماينكرافت", "🔫 ببجي", "⚔️ كول أوف ديوتي", "🕹️ روبلوكس"];

module.exports = {
  name: "لعبتي",
  description: "سجّل لعبتك المفضلة وشوف اللاعبين المسجلين",
  execute: async (sock, msg, args) => {
    const sender = msg.key.participant || msg.key.remoteJid;
    const playerId = sender.split("@")[0];
    const data = loadData();

    // إنشاء الرسالة الرئيسية
    const buttons = games.map((g) => ({
      buttonId: `select_${g}`,
      buttonText: { displayText: g },
      type: 1
    }));

    const buttonMessage = {
      text: "🎮 اختر لعبتك المفضلة من القائمة 👇",
      footer: "🪩 ᴘʟᴏɢɪɴ 𝐁𝐎𝐓 🪩",
      buttons: buttons,
      headerType: 1
    };

    await sock.sendMessage(msg.key.remoteJid, buttonMessage);
  },

  // استقبال الضغط على الأزرار
  handleButton: async (sock, msg) => {
    const sender = msg.key.participant || msg.key.remoteJid;
    const playerId = sender.split("@")[0];
    const data = loadData();

    const id = msg.message.buttonsResponseMessage.selectedButtonId;
    if (id.startsWith("select_")) {
      const game = id.replace("select_", "");
      data[playerId] = game;
      saveData(data);

      const players = Object.entries(data)
        .filter(([_, g]) => g === game)
        .map(([id]) => `@${id}`)
        .join("\n");

      const buttons = [
        { buttonId: "show_players", buttonText: { displayText: "🎮 عرض اللاعبين" }, type: 1 },
        { buttonId: "show_games", buttonText: { displayText: "🕹️ الألعاب المسجلة" }, type: 1 },
        { buttonId: "add_game", buttonText: { displayText: "➕ إضافة لعبة أخرى" }, type: 1 },
      ];

      await sock.sendMessage(msg.key.remoteJid, {
        text: `✅ تم تسجيلك في ${game}\n\nاللاعبين الحاليين:\n${players || "لا يوجد أحد بعد 🎯"}`,
        footer: "🪩 ᴘʟᴏɢɪɴ 𝐁𝐎𝐓 🪩",
        buttons: buttons,
        mentions: Object.keys(data).map((id) => `${id}@s.whatsapp.net`),
      });
    }

    if (id === "show_players") {
      const grouped = {};
      for (const [id, g] of Object.entries(data)) {
        if (!grouped[g]) grouped[g] = [];
        grouped[g].push(`@${id}`);
      }

      let text = "🎮 *قائمة اللاعبين المسجلين:*\n\n";
      for (const [g, players] of Object.entries(grouped)) {
        text += `${g} (${players.length}):\n${players.join("\n")}\n\n`;
      }

      await sock.sendMessage(msg.key.remoteJid, { text, mentions: Object.keys(data).map((id) => `${id}@s.whatsapp.net`) });
    }

    if (id === "show_games") {
      const grouped = {};
      for (const g of Object.values(data)) {
        grouped[g] = (grouped[g] || 0) + 1;
      }

      const text = Object.entries(grouped)
        .map(([g, count]) => `${g}: ${count} لاعب`)
        .join("\n");

      await sock.sendMessage(msg.key.remoteJid, { text: `🕹️ *الألعاب المسجلة:*\n\n${text}` });
    }

    if (id === "add_game") {
      const buttons = games.map((g) => ({
        buttonId: `select_${g}`,
        buttonText: { displayText: g },
        type: 1
      }));

      const buttonMessage = {
        text: "🎯 اختر لعبة جديدة للتسجيل:",
        footer: "🪩 ᴘʟᴏɢɪɴ 𝐁𝐎𝐓 🪩",
        buttons: buttons,
        headerType: 1
      };

      await sock.sendMessage(msg.key.remoteJid, buttonMessage);
    }
  },
};