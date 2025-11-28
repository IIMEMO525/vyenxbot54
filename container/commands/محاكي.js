const fs = require("fs");
const path = require("path");

const DATA_PATH = path.join(__dirname, "../data/mohaki.json");

// تأمين الملف
if (!fs.existsSync(DATA_PATH)) {
  fs.mkdirSync(path.dirname(DATA_PATH), { recursive: true });
  fs.writeFileSync(DATA_PATH, JSON.stringify({ activeUsers: {} }, null, 2));
}

function readDB() {
  try {
    return JSON.parse(fs.readFileSync(DATA_PATH, "utf8"));
  } catch {
    return { activeUsers: {} };
  }
}

function writeDB(db) {
  fs.writeFileSync(DATA_PATH, JSON.stringify(db, null, 2));
}

module.exports = {
  name: "محاكي",
  aliases: ["mohaki", "محاكاة", "نظام"],
  category: "نظام",
  desc: "🎮 ادخل إلى محاكي وهمي داخل واتساب (مثل نظام Android مع متجر Play)",

  async execute({ gintoki, chatId, m, args }) {
    const db = readDB();
    const sender = m.sender;

    // التحقق إذا المستخدم داخل المحاكي
    if (db.activeUsers[sender]) {
      const action = args[0]?.toLowerCase();

      if (action === "خروج" || action === "exit") {
        delete db.activeUsers[sender];
        writeDB(db);
        await gintoki.sendMessage(chatId, {
          text: "🚪 تم الخروج من المحاكي.\nاكتب `.محاكي` للدخول مرة أخرى.",
        });
        return;
      }

      if (action === "playstore" || action === "قوقل") {
        await gintoki.sendMessage(chatId, {
          text: `📱 متجر Google Play الوهمي مفتوح الآن:

1️⃣ TikTok - تطبيق فيديوهات
2️⃣ WhatsApp - دردشة عالمية
3️⃣ Kali Terminal - أداة اختبار النظام
4️⃣ Settings - الإعدادات

اكتب:
\`.محاكي install <اسم التطبيق>\`
لتثبيت تطبيق.`,
        });
        return;
      }

      if (action === "install") {
        const app = args.slice(1).join(" ");
        if (!app)
          return gintoki.sendMessage(chatId, { text: "❌ اكتب اسم التطبيق بعد install." });

        await gintoki.sendMessage(chatId, {
          text: `📦 جاري تثبيت التطبيق "${app}"... ✅\n\nافتحه بكتابة:\n\`.محاكي run ${app}\``,
        });
        return;
      }

      if (action === "run") {
        const app = args.slice(1).join(" ");
        if (!app)
          return gintoki.sendMessage(chatId, { text: "❌ اكتب اسم التطبيق بعد run." });

        await gintoki.sendMessage(chatId, {
          text: `🚀 تم تشغيل التطبيق "${app}" داخل المحاكي! 🖥️`,
        });
        return;
      }

      // أي أمر آخر داخل النظام
      await gintoki.sendMessage(chatId, {
        text: `🧭 أنت داخل محاكي نظام وهمي!\n\nالأوامر المتاحة:
- \`.محاكي playstore\` → فتح متجر Google Play
- \`.محاكي install <اسم التطبيق>\` → تثبيت تطبيق
- \`.محاكي run <اسم التطبيق>\` → تشغيل تطبيق
- \`.محاكي خروج\` → الخروج من النظام`,
      });
      return;
    }

    // الدخول إلى المحاكي لأول مرة
    db.activeUsers[sender] = { joinedAt: Date.now() };
    writeDB(db);

    await gintoki.sendMessage(chatId, {
      text: `💻 تم دخولك إلى "المحاكي الوهمي" داخل واتساب 🎮
      
نظام التشغيل: Android Virtual 13
رمز المستخدم: ${sender.split("@")[0]}
الدخول في: ${new Date().toLocaleString("ar-SA")}

🧭 الأوامر داخل النظام:
- \`.محاكي playstore\` → فتح متجر Google Play
- \`.محاكي install <اسم التطبيق>\` → تثبيت تطبيق
- \`.محاكي run <اسم التطبيق>\` → تشغيل تطبيق
- \`.محاكي خروج\` → الخروج من النظام`,
    });
  },
};