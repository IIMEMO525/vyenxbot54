const fs = require('fs');
const path = require('path');

// --- Configuration Paths ---
const levelPath = path.join(__dirname, '../data/levels.json');
const levelSettingsPath = path.join(__dirname, '../data/levelsettings.json'); // New file for ON/OFF state

// --- Initialization ---

// 1. Ensure Levels data file exists
if (!fs.existsSync(levelPath)) {
  fs.mkdirSync(path.dirname(levelPath), { recursive: true });
  fs.writeFileSync(levelPath, JSON.stringify({}, null, 2));
}
// 2. Ensure Level Settings file exists
if (!fs.existsSync(levelSettingsPath)) {
  fs.writeFileSync(levelSettingsPath, JSON.stringify({}, null, 2));
}

// --- Helper Functions ---
const loadLevels = () => JSON.parse(fs.readFileSync(levelPath, 'utf8'));
const saveLevels = (data) => fs.writeFileSync(levelPath, JSON.stringify(data, null, 2));

const loadLevelSettings = () => JSON.parse(fs.readFileSync(levelSettingsPath, 'utf8'));
const saveLevelSettings = (data) => fs.writeFileSync(levelSettingsPath, JSON.stringify(data, null, 2));

// --- Level Constants ---
const MAX_LEVEL = 100;
const levelTitles = [
  "مبتدئ 🌱", "متدرب ⚔️", "مقاتل 🛡️", "فارس 🏇", "بطل 🔥",
  "محارب أسطوري ⚡", "زعيم 💀", "أسطورة 👑", "أسطورة خالدة 🌌",
  "لورد القوة 🕊️"
];

function getRequiredXp(level) {
  if (level < 10) return 50 + level * 20;
  if (level < 30) return 500 + (level - 10) * 100;
  if (level < 60) return 2500 + (level - 30) * 250;
  if (level < 90) return 10000 + (level - 60) * 500;
  return 30000 + (level - 90) * 1000;
}

// --- Main Module Export ---
module.exports = {
  name: 'لفل',
  aliases: ['مستوى', 'مستواي', 'level'],
  category: 'مستويات',
  description: '📊 عرض مستوى الأعضاء وتقدمهم',
  // New command for turning the system ON/OFF
  commands: [
    {
      name: 'نظام_اللفل',
      aliases: ['levelsystem'],
      category: 'مستويات',
      description: 'تشغيل/إيقاف نظام المستويات في المجموعة',
      owner: false, // Assuming group admins can control this

      execute: async function (ctx) {
        const { gintoki, m, chatId, gintokireply, isGroup, args, usedPrefix: prefix, commandName: command, isSenderAdmin } = ctx;

        if (!isGroup) return gintokireply('❌ هذا الأمر يشتغل فقط داخل الجروبات');
        if (!isSenderAdmin) return gintokireply('⚠️ هذا الأمر مخصص للمشرفين فقط');

        const settingsData = loadLevelSettings();
        const isLevelingActive = settingsData[chatId] === true;

        if (args[0] === "اون") {
          if (isLevelingActive) return gintokireply('✅ نظام المستويات شغال بالفعل!');
          settingsData[chatId] = true;
          saveLevelSettings(settingsData);
          gintokireply('✅ تم تفعيل نظام المستويات بنجاح.');
        }
        else if (args[0] === "اوف") {
          if (!isLevelingActive) return gintokireply('⚠️ النظام مبند فعلاً.');
          delete settingsData[chatId];
          saveLevelSettings(settingsData);
          gintokireply('✅ تم تعطيل نظام المستويات.');
        }
        else {
          await gintokireply(`⚙️ *حالة نظام المستويات:* ${isLevelingActive ? '✅ شغال' : '❌ معطل'}\n\n*خيارات الأمر:*\n${prefix + command} اون\n${prefix + command} اوف`);
        }
      }
    }
  ],

  // الأمر .لفل (لعرض المستوى)
  execute: async function ({ gintoki, chatId, senderId, isGroup, gintokireply }) {
    if (!isGroup) return gintokireply('❌ هذا الأمر يشتغل فقط داخل الجروبات');

    const settingsData = loadLevelSettings();
    if (!settingsData[chatId]) return gintokireply('❌ نظام المستويات معطل في هذه المجموعة. لتشغيله: `!نظام_اللفل اون`');

    const levels = loadLevels();
    const user = levels[senderId] || { xp: 0, level: 1 };

    const nextXp = getRequiredXp(user.level);
    const remaining = Math.max(0, nextXp - user.xp);
    // Ensure percent is calculated correctly, avoiding division by zero if needed (though nextXp starts at 50)
    const percent = Math.min(100, Math.floor((user.xp / nextXp) * 100));

    const titleIndex = Math.min(Math.floor((user.level - 1) / 10), levelTitles.length - 1); // Adjusted index calculation
    const title = levelTitles[titleIndex];

    const text = `🎯 *معلومات المستوى*\n
👤 المستخدم: @${senderId.split('@')[0]}
🏅 اللقب: ${title}
📈 المستوى: ${user.level}/${MAX_LEVEL}
💥 النقاط: ${user.xp} / ${nextXp} XP
🧭 التقدم: ${percent}%
⏳ المتبقي للفل القادم: ${remaining} XP`;

    await gintoki.sendMessage(chatId, { text, mentions: [senderId] });
  },

  // onMessage: تشتغل في كل رسالة وتتأكد من حالة النظام
  onMessage: async function ({ gintoki, chatId, senderId, isGroup }) {
    if (!isGroup) return;

    const settingsData = loadLevelSettings();
    if (!settingsData[chatId]) return; // System is OFF

    const levels = loadLevels();
    if (!levels[senderId]) levels[senderId] = { xp: 0, level: 1 };

    const user = levels[senderId];
    if (user.level >= MAX_LEVEL) return;

    // إضافة XP (كل رسالة تعطي 8 إلى 12)
    const gained = 8 + Math.floor(Math.random() * 5);
    user.xp += gained;

    const neededXp = getRequiredXp(user.level);

    // تحقق من الترقية
    if (user.xp >= neededXp) {
      user.level++;
      user.xp = 0;

      const titleIndex = Math.min(Math.floor((user.level - 1) / 10), levelTitles.length - 1); // Adjusted index calculation
      const title = levelTitles[titleIndex];

      const rankMsg = ["💫 لقد تطورت!", "⚡ قوتك تتصاعد!", "🔥 إنجاز مذهل!", "🏆 لقد أصبحت أقوى!", "🌟 المستوى التالي unlocked!"];
      const randomMsg = rankMsg[Math.floor(Math.random() * rankMsg.length)];

      await gintoki.sendMessage(chatId, {
        text: `🎉 *${randomMsg}*\n
@${senderId.split('@')[0]} وصل إلى المستوى ${user.level}!
🏅 اللقب الجديد: ${title}`,
        mentions: [senderId],
      });
    }

    saveLevels(levels);
  },
};