const fs = require("fs");
const devModePath = "./data/devmode.json";

// 🔧 يتأكد من وجود ملف الإعدادات
if (!fs.existsSync(devModePath)) {
  fs.mkdirSync("./data", { recursive: true });
  fs.writeFileSync(devModePath, JSON.stringify({ active: false }, null, 2));
}

module.exports = {
  name: "تطوير",
  aliases: ["devmode", "طور", "وضع_تطوير"],
  category: "النظام",
  desc: "🧠 تفعيل أو تعطيل وضع التطوير (يمنع غير المالك من استخدام الأوامر)",
  owner: true,

  execute: async function (ctx) {
    const { gintoki, m, chatId, args, gintokireply, usedPrefix: prefix, commandName: command, isOwner } = ctx;

    const devData = JSON.parse(fs.readFileSync(devModePath));

    if (!isOwner) return gintokireply("🚫 هذا الأمر خاص بالمالك فقط.");

    if (args[0] === "اون") {
      if (devData.active === true) return gintokireply("🧠 وضع التطوير مفعل بالفعل!");
      devData.active = true;
      fs.writeFileSync(devModePath, JSON.stringify(devData, null, 2));
      return gintokireply("✅ تم *تفعيل وضع التطوير*.\nالآن فقط المالك يمكنه استخدام الأوامر.");
    }

    if (args[0] === "اوف") {
      if (devData.active === false) return gintokireply("⚠️ وضع التطوير متوقف بالفعل.");
      devData.active = false;
      fs.writeFileSync(devModePath, JSON.stringify(devData, null, 2));
      return gintokireply("✅ تم *إيقاف وضع التطوير*.\nالآن الكل يمكنه استخدام الأوامر.");
    }

    return gintokireply(`⚙️ *خيارات الأمر:*

${prefix + command} اون
${prefix + command} اوف

🧠 اون = تفعيل وضع التطوير
❌ اوف = تعطيله`);
  },
};