const fs = require("fs");
const settings = require("../settings");

module.exports = {
  name: 'يو',
  aliases: ['منشن_جميع', 'all', 'منشن_الكل'],
  category: 'المجموعة',
  desc: 'يعمل منشن جماعي لجميع أعضاء الجروب باسم خاص وزخرفة احترافية',

  execute: async function({ gintoki, chatId, m, isOwner }) {
    try {
      // 🧠 فحص وضع النخبة
      const devData = JSON.parse(fs.readFileSync("./data/devmode.json"));
      if (devData.active && !isOwner) {
        return; // 🚫 يطنش بدون رد إذا مفعل النخبة
      }

      const groupMetadata = await gintoki.groupMetadata(chatId);
      const participants = groupMetadata.participants || [];

      if (participants.length === 0) {
        return await gintoki.sendMessage(chatId, { text: '⚠️ لا يوجد أعضاء في المجموعة.' }, { quoted: m });
      }

      // الاسم المزخرف
      const customName = '•°•✯•𝔸.𝕥.𝕜•✯•°•🧭✨';

      // ننسق المنشنات
      const mentionList = participants.map((p, i) =>
        `│┊ ۬.͜ـ⚡˖ ⟨@${p.id.split('@')[0]} ⌯ ${customName}☇`
      ).join('\n');

      const header = `
╮••─๋︩︪──๋︩︪─═⊐‹💬›⊏═─๋︩︪──๋︩︪─┈☇
╿↵ مـنـشـن جمـاعـي (${participants.length} عضـو)
── • ◈ • ──
${mentionList}
╯─ׅ─๋︩︪─┈─๋︩︪─═⊐‹⚡›⊏═┈ ─๋︩︪─┈⥶`;

      await gintoki.sendMessage(chatId, {
        text: header,
        mentions: participants.map(p => p.id)
      }, { quoted: m });

    } catch (error) {
      console.error('❌ خطأ في أمر منشن:', error);
      await gintoki.sendMessage(chatId, { text: '❌ حدث خطأ أثناء إرسال المنشن الجماعي.' }, { quoted: m });
    }
  }
};