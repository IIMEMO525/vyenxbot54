const fs = require("fs");

const path = require("path");

const { prepareWAMessageMedia } = require("baileys-pro");

// ملف تخزين بيانات اللاعبين

const dataFile = path.join(__dirname, "../data/players.json");

if (!fs.existsSync(dataFile)) fs.writeFileSync(dataFile, JSON.stringify({}));

const loadData = () => JSON.parse(fs.readFileSync(dataFile));

const saveData = (data) => fs.writeFileSync(dataFile, JSON.stringify(data, null, 2));

// قائمة الألعاب

const games = ["🎯 فري فاير", "🧱 ماينكرافت", "🔫 ببجي", "⚔️ كول أوف ديوتي", "🕹️ روبلوكس"];

module.exports = {

  name: "لعبتي",

  description: "تسجيل لعبتك المفضلة وعرض اللاعبين",

  category: "🎮 الألعاب",

  execute: async ({ gintoki, chatId, m, args }) => {

    const sender = m.key.participant || m.key.remoteJid;

    const playerId = sender.split("@")[0];

    const data = loadData();

    const buttons = games.map((g) => ({

      buttonId: `select_${g}`,

      buttonText: { displayText: g },

      type: 1,

    }));

    const buttonMessage = {

      text: "🎮 اختر لعبتك المفضلة من القائمة 👇",

      footer: "🪩 ᴘʟᴏɢɪɴ 𝐁𝐎𝐓 🪩",

      buttons: buttons,

      headerType: 1,

    };

    await gintoki.sendMessage(chatId, buttonMessage);

  },

  handleButton: async (gintoki, msg) => {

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

      await gintoki.sendMessage(msg.key.remoteJid, {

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

      await gintoki.sendMessage(msg.key.remoteJid, { text, mentions: Object.keys(data).map((id) => `${id}@s.whatsapp.net`) });

    }

    if (id === "show_games") {

      const grouped = {};

      for (const g of Object.values(data)) grouped[g] = (grouped[g] || 0) + 1;

      const text = Object.entries(grouped)

        .map(([g, count]) => `${g}: ${count} لاعب`)

        .join("\n");

      await gintoki.sendMessage(msg.key.remoteJid, { text: `🕹️ *الألعاب المسجلة:*\n\n${text}` });

    }

    if (id === "add_game") {

      const buttons = games.map((g) => ({

        buttonId: `select_${g}`,

        buttonText: { displayText: g },

        type: 1,

      }));

      const buttonMessage = {

        text: "🎯 اختر لعبة جديدة للتسجيل:",

        footer: "🪩 ᴘʟᴏɢɪɴ 𝐁𝐎𝐓 🪩",

        buttons: buttons,

        headerType: 1,

      };

      await gintoki.sendMessage(msg.key.remoteJid, buttonMessage);

    }

  },

};

// ===================================================

// 💠 كود القائمة العامة (أوامر)

// ===================================================

module.exports.menu = {

  name: "صد",

  aliases: ["menu", "help", "منيو"],

  description: "قائمة أوامر البوت كاملة",

  category: "📜 النظام",

  execute: async function ({ gintoki, chatId, m, senderId, settings = {}, usedPrefix = "." }) {

    const taguser = "@" + senderId.split("@")[0];

    const botName = settings.botName || "ᴘʟᴏɢɪɴ 𝐁𝐎𝐓";

    const ownerName = settings.ownerName || "المطور";

    const ownerNumber = settings.ownerNumber || "0000000000";

    const menuImage = settings.menu?.image || "https://files.catbox.moe/cuqc9o.jpg";

    const now = new Date();

    const week = now.toLocaleDateString("ar-SA", { weekday: "long" });

    const date = now.toLocaleDateString("ar-SA", { year: "numeric", month: "long", day: "numeric" });

    const media = await prepareWAMessageMedia({ image: { url: menuImage } }, { upload: gintoki.waUploadToServer });

    const caption = `

👋 أهلاً ${taguser}

╭───⊷🌟 معلومات البوت 🌟⊶───╮

│ 💠 الاسم: ${botName}

│ 👨‍💻 المطور: ${ownerName}

│ ☎️ الرقم: +${ownerNumber}

│ 📆 اليوم: ${week}

│ 📅 التاريخ: ${date}

╰────────────────────────────╯

    

🎮 أوامر الألعاب:

• ${usedPrefix}لعبتي  → سجل لعبتك المفضلة

• منشن (اسم اللعبة) → مناداة لاعبي اللعبة

• عرض اللاعبين / الألعاب من الأزرار

`;

    const msg = {

      viewOnceMessage: {

        message: {

          interactiveMessage: {

            header: { hasMediaAttachment: true, imageMessage: media.imageMessage },

            body: { text: caption },

            footer: { text: "🪩 ᴘʟᴏɢɪɴ 𝐁𝐎𝐓 | القائمة الرئيسية" },

            nativeFlowMessage: {

              buttons: [

                {

                  name: "single_select",

                  buttonParamsJson: JSON.stringify({

                    title: "📜 أوامر رئيسية",

                    sections: [

                      {

                        title: "🎮 قسم الألعاب",

                        rows: [

                          { title: "🎯 تسجيل لعبتك", id: `${usedPrefix}لعبتي` },

                          { title: "👥 عرض اللاعبين", id: "show_players" },

                          { title: "🕹️ الألعاب المسجلة", id: "show_games" },

                        ],

                      },

                    ],

                  }),

                },

                {

                  name: "cta_url",

                  buttonParamsJson: JSON.stringify({

                    display_text: "📩 قناة المطور",

                    url: "https://whatsapp.com/channel/",

                  }),

                },

              ],

            },

          },

        },

      },

    };

    await gintoki.relayMessage(chatId, msg, { messageId: m.key.id });

  },

};