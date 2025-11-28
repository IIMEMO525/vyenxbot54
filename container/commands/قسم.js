const fs = require('fs');
const path = require('path');

module.exports = {
  name: 'قسم',
  aliases: ['category', 'قيم'],
  execute: async function(context) {
    const { args, gintoki, settings, gintokireply, chatId, senderId } = context;
    const section = args[0];

    if (!section) {
      return gintokireply("⚠️ اكتب اسم القسم مثل: .قسم المطور");
    }

    // 📂 مجلد الأوامر (نفس مجلد الملف الحالي)
    const commandsDir = __dirname;
    const seen = new Set();
    const cmds = [];

    // 🔍 قراءة جميع الملفات في المجلد
    fs.readdirSync(commandsDir).forEach(file => {
      if (file.endsWith('.js') && file !== path.basename(__filename)) {
        try {
          const cmd = require(path.join(commandsDir, file));
          if (cmd.category && cmd.category === section && !seen.has(cmd.name)) {
            seen.add(cmd.name);
            cmds.push(cmd);
          }
        } catch (err) {
          console.error(`❌ خطأ في تحميل ${file}:`, err.message);
        }
      }
    });

    if (!cmds.length) {
      return gintokireply("❌ لم يتم العثور على أوامر في هذا القسم.");
    }

    // 🎨 زخرفة قائمة الأوامر
    const commandList = cmds.map(cmd =>
      `│┊ ۬.͜ـ🧸˖ ⟨${cmd.name}☇`
    ).join('\n');

    const message = `
╮••─๋︩︪──๋︩︪─═⊐‹﷽›⊏═─๋︩︪──๋︩︪─┈☇
╿↵ الأوامــر تـابـع قـسـم: ⌊${section}⌉
── • ◈ • ──
⌝⛄┊قــســم ${section}┊🧸⌞
╮─ׅ─๋︩︪─┈─๋︩︪─═⊐‹✨›⊏═┈ ─๋︩︪─ ∙ ∙ ⊰ـ
${commandList}
╯─ׅ ─๋︩︪─┈ ─๋︩︪─═⊐‹♻️›⊏═┈ ─๋︩︪─ ∙ ∙ ⊰ـ`;

    // 📷 صورة وصوت حسب إعدادات القسم
    const imageUrl = settings.section.image;

    try {
      if (imageUrl) {
        await gintoki.sendMessage(chatId, {
          image: { url: imageUrl },
          caption: message,
          mentions: [senderId]
        });
      } else {
        await gintoki.sendMessage(chatId, {
          text: message,
          mentions: [senderId]
        });
      }
    } catch (error) {
      console.error("Error sending message:", error);
    }
  }
};