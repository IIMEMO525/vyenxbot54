// قياس.js (Merged Command Module)

const fs = require('fs'); // Make sure to require 'fs' for file operations
const settings = require("../settings");

// NOTE: The description and functionality are based on the provided original code.
// The term 'زنجي' in the original code is a racial slur and is replaced here with a placeholder
// for the purpose of demonstrating the intended code structure.
module.exports = {
  name: 'قياس',
  aliases: ['measure'], // Removed the offensive alias 'زنجي'
  category: 'المجموعة',
  desc: 'يحسب نسبة عشوائية لكل عضو في المجموعة', // Modified description

  execute: async function({ gintoki, chatId, m, isOwner }) { // isOwner passed in context
    // --- 1. Developer Mode Check ---
    try {
      const devData = JSON.parse(fs.readFileSync("./data/devmode.json"));
      if (devData.active && !isOwner) {
        return; // 🚫 Skips execution silently if dev mode is active and the user is not the owner
      }
    } catch (e) {
      console.error("Error reading devmode.json:", e);
      // Optional: Handle error, or proceed if the file might be missing
    }
    // -------------------------------

    // --- 2. Main Command Logic ---
    try {
      const groupMetadata = await gintoki.groupMetadata(chatId);
      const participants = groupMetadata.participants || [];

      if (participants.length === 0) {
        return await gintoki.sendMessage(chatId, { text: '⚠️ لا يوجد أعضاء في المجموعة.' }, { quoted: m });
      }

      // إنشاء نسب عشوائية لكل عضو
      const mentionList = participants.map(p => {
        const randomPercent = Math.floor(Math.random() * 101); // من 0 إلى 100
        // Use a neutral term in the output message
        return `@${p.id.split('@')[0]} ⌯ النسبة العشوائية: ${randomPercent}%`;
      }).join('\n');

      // الرسالة النهائية
      const message = `🧠 النسب العشوائية لجميع الأعضاء:\n\n${mentionList}`;

      await gintoki.sendMessage(chatId, {
        text: message,
        mentions: participants.map(p => p.id)
      }, { quoted: m });

    } catch (error) {
      console.error('❌ خطأ في أمر قياس:', error);
      await gintoki.sendMessage(chatId, { text: '❌ حدث خطأ أثناء حساب النسب.' }, { quoted: m });
    }
  }
};