const fs = require('fs');
const path = require('path');

const warningsFile = './data/warnings.json';

// تأكد من وجود مجلد البيانات
if (!fs.existsSync('./data')) fs.mkdirSync('./data', { recursive: true });
if (!fs.existsSync(warningsFile)) fs.writeFileSync(warningsFile, JSON.stringify({}));

function loadWarnings() {
  return JSON.parse(fs.readFileSync(warningsFile));
}

function saveWarnings(data) {
  fs.writeFileSync(warningsFile, JSON.stringify(data, null, 2));
}

module.exports = {
  name: 'تحذير',
  category: 'النظام',
  description: '⚠️ نظام التحذيرات (إضافة، قائمة، مسح)',
  execute: async function ({ gintoki, m, chatId, args, gintokireply }) {
    if (!chatId.endsWith('@g.us'))
      return gintokireply('❌ هذا الأمر يعمل فقط في المجموعات.');

    const warnings = loadWarnings();
    const sub = args[0]?.toLowerCase();
    const context = m.message?.extendedTextMessage?.contextInfo;
    const replied = context?.participant;

    // إعداد مجموعة جديدة إذا غير موجودة
    if (!warnings[chatId]) warnings[chatId] = {};

    // ========== 🧾 تحذير قائمة ==========
    if (sub === 'قائمة') {
      const groupWarnings = warnings[chatId];
      const keys = Object.keys(groupWarnings);
      if (!keys.length) return gintokireply('📭 لا يوجد أي تحذيرات حالياً.');

      let text = '⚠️ *قائمة التحذيرات في المجموعة:*\n\n';
      for (const id of keys) {
        text += `👤 @${id.split('@')[0]} → (${groupWarnings[id]}/3)\n`;
      }

      return gintoki.sendMessage(chatId, { text, mentions: keys }, { quoted: m });
    }

    // ========== 🧹 تحذير مسح ==========
    if (sub === 'مسح') {
      if (!replied)
        return gintokireply('⚠️ قم بالرد على رسالة العضو الذي تريد حذف تحذيراته فقط.');

      if (warnings[chatId][replied]) {
        delete warnings[chatId][replied];
        saveWarnings(warnings);
        return gintokireply(`✅ تم مسح جميع تحذيرات العضو @${replied.split('@')[0]}.`, [replied]);
      } else {
        return gintokireply('❌ هذا العضو لا يملك أي تحذيرات.', [replied]);
      }
    }

    // ========== ⚠️ تحذير (إضافة) ==========
    if (!replied)
      return gintokireply('⚠️ قم بالرد على رسالة العضو الذي تريد تحذيره فقط.');

    warnings[chatId][replied] = (warnings[chatId][replied] || 0) + 1;
    saveWarnings(warnings);

    const count = warnings[chatId][replied];

    // عند 3 تحذيرات = طرد العضو
    if (count >= 3) {
      delete warnings[chatId][replied];
      saveWarnings(warnings);
      try {
        await gintoki.groupParticipantsUpdate(chatId, [replied], 'remove');
        return gintokireply(`🚫 تم طرد العضو @${replied.split('@')[0]} بعد 3 تحذيرات.`, [replied]);
      } catch (e) {
        return gintokireply('❌ فشل طرد العضو. تأكد أن البوت مشرف في المجموعة.');
      }
    }

    return gintokireply(`⚠️ تم إعطاء تحذير إلى @${replied.split('@')[0]} (${count}/3).`, [replied]);
  }
};