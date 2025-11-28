const fs = require("fs");
const path = require("path");

const ROOMS_PATH = path.join(__dirname, "../data/roomos.json");

if (!fs.existsSync(ROOMS_PATH)) {
  fs.mkdirSync(path.dirname(ROOMS_PATH), { recursive: true });
  fs.writeFileSync(ROOMS_PATH, JSON.stringify({ rooms: {} }, null, 2));
}

function readDB() {
  return JSON.parse(fs.readFileSync(ROOMS_PATH, "utf8"));
}
function writeDB(data) {
  fs.writeFileSync(ROOMS_PATH, JSON.stringify(data, null, 2));
}

module.exports = {
  name: "غرفة",
  aliases: ["roomos", "room", "محاكي"],
  category: "نظام",
  desc: "🏠 أنشئ غرف محاكاة خاصة داخل واتساب (تحتوي على Google Play وهمي)",

  async execute({ gintoki, chatId, m, args }) {
    const sender = m.sender;
    const db = readDB();

    const sub = args[0]?.toLowerCase();

    // إنشاء غرفة جديدة
    if (sub === "create" || sub === "انشئ") {
      const name = args[1];
      if (!name)
        return gintoki.sendMessage(chatId, {
          text: "❌ اكتب اسم الغرفة بعد create\nمثال:\n.غرفة create android1",
        });

      if (db.rooms[name])
        return gintoki.sendMessage(chatId, { text: "⚠️ الغرفة موجودة مسبقاً." });

      db.rooms[name] = {
        users: [sender],
        apps: {},
        owner: sender,
      };
      writeDB(db);

      return gintoki.sendMessage(chatId, {
        text: `✅ تم إنشاء الغرفة "${name}" بنجاح!\nاكتب \`.غرفة enter ${name}\` للدخول.`,
      });
    }

    // دخول غرفة
    if (sub === "enter" || sub === "ادخل") {
      const name = args[1];
      if (!name) return gintoki.sendMessage(chatId, { text: "❌ اكتب اسم الغرفة." });
      const room = db.rooms[name];
      if (!room) return gintoki.sendMessage(chatId, { text: "❌ الغرفة غير موجودة." });

      if (!room.users.includes(sender)) room.users.push(sender);
      writeDB(db);

      return gintoki.sendMessage(chatId, {
        text: `🎮 دخلت غرفة المحاكي "${name}"\n\nالأوامر داخل الغرفة:\n- .غرفة playstore\n- .غرفة install <اسم التطبيق>\n- .غرفة run <اسم التطبيق>\n- .غرفة exit`,
      });
    }

    // الخروج
    if (sub === "exit" || sub === "خروج") {
      for (const [name, room] of Object.entries(db.rooms)) {
        if (room.users.includes(sender)) {
          room.users = room.users.filter((u) => u !== sender);
          writeDB(db);
          return gintoki.sendMessage(chatId, {
            text: `🚪 خرجت من الغرفة "${name}".`,
          });
        }
      }
      return gintoki.sendMessage(chatId, { text: "❌ لست داخل أي غرفة حالياً." });
    }

    // playstore
    if (sub === "playstore" || sub === "قوقل") {
      const room = Object.values(db.rooms).find((r) => r.users.includes(sender));
      if (!room)
        return gintoki.sendMessage(chatId, { text: "❌ لست داخل أي غرفة محاكي." });

      return gintoki.sendMessage(chatId, {
        text: `📱 متجر Google Play داخل الغرفة:

1️⃣ TikTok
2️⃣ WhatsApp
3️⃣ YouTube
4️⃣ Kali Terminal
5️⃣ Instagram

اكتب:
.غرفة install <اسم التطبيق>
لتثبيت التطبيق.`,
      });
    }

    // install
    if (sub === "install") {
      const app = args.slice(1).join(" ");
      if (!app) return gintoki.sendMessage(chatId, { text: "❌ اكتب اسم التطبيق." });

      const room = Object.values(db.rooms).find((r) => r.users.includes(sender));
      if (!room)
        return gintoki.sendMessage(chatId, { text: "❌ لست داخل أي غرفة محاكي." });

      if (room.apps[app])
        return gintoki.sendMessage(chatId, { text: "⚠️ التطبيق مثبت مسبقاً." });

      room.apps[app] = { installedAt: Date.now() };
      writeDB(db);

      return gintoki.sendMessage(chatId, {
        text: `📦 جاري تثبيت "${app}"...\n✅ تم التثبيت بنجاح داخل الغرفة.`,
      });
    }

    // run
    if (sub === "run") {
      const app = args.slice(1).join(" ");
      if (!app) return gintoki.sendMessage(chatId, { text: "❌ اكتب اسم التطبيق." });

      const room = Object.values(db.rooms).find((r) => r.users.includes(sender));
      if (!room)
        return gintoki.sendMessage(chatId, { text: "❌ لست داخل أي غرفة محاكي." });

      if (!room.apps[app])
        return gintoki.sendMessage(chatId, { text: "❌ التطبيق غير مثبت." });

      await gintoki.sendMessage(chatId, {
        text: `🚀 تم تشغيل "${app}" داخل الغرفة.\n📱 المحاكي جاهز.`,
      });
      return;
    }

    // قائمة الغرف
    if (sub === "list" || sub === "قائمة") {
      const list = Object.keys(db.rooms);
      if (!list.length)
        return gintoki.sendMessage(chatId, { text: "⚠️ لا توجد غرف حالياً." });

      return gintoki.sendMessage(chatId, {
        text: `🏠 قائمة الغرف الموجودة:\n${list.join("\n")}`,
      });
    }

    // في حال كتب فقط ".غرفة"
    return gintoki.sendMessage(chatId, {
      text: `🧭 أوامر نظام الغرف:
- .غرفة create <اسم>  → إنشاء غرفة
- .غرفة enter <اسم>   → دخول الغرفة
- .غرفة playstore      → فتح متجر Google Play
- .غرفة install <app>  → تثبيت تطبيق
- .غرفة run <app>      → تشغيل تطبيق
- .غرفة exit           → خروج من الغرفة
- .غرفة list           → عرض الغرف`,
    });
  },
};