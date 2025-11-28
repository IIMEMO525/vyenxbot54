// 📁 commands/mamalek.js
const fs = require("fs");
const path = require("path");

const mamlakaPath = path.join(__dirname, "../data/mamlaka.json");
const levelPath = path.join(__dirname, "../data/levels.json");

// إنشاء الملفات إن لم تكن موجودة
if (!fs.existsSync(mamlakaPath)) {
  fs.mkdirSync(path.dirname(mamlakaPath), { recursive: true });
  fs.writeFileSync(mamlakaPath, JSON.stringify({}, null, 2));
}
if (!fs.existsSync(levelPath)) {
  fs.mkdirSync(path.dirname(levelPath), { recursive: true });
  fs.writeFileSync(levelPath, JSON.stringify({}, null, 2));
}

const loadData = () => JSON.parse(fs.readFileSync(mamlakaPath, "utf8"));
const saveData = (data) => fs.writeFileSync(mamlakaPath, JSON.stringify(data, null, 2));

const loadLevels = () => JSON.parse(fs.readFileSync(levelPath, "utf8"));
const saveLevels = (data) => fs.writeFileSync(levelPath, JSON.stringify(data, null, 2));

const soldiers = {
  "👨‍🌾 جندي": { power: 5, price: 50 },
  "🏹 رامٍ": { power: 15, price: 120 },
  "⚔️ محارب": { power: 30, price: 250 },
  "🛡️ فارس": { power: 60, price: 500 },
  "🐉 تنين": { power: 150, price: 1000 },
};

const warCooldown = new Set();

module.exports = {
  name: "ممالك",
  aliases: ["مملكة", "الممالك"],
  category: "ألعاب",
  description: "👑 لعبة بناء الممالك بالأزرار",

  execute: async ({ gintoki, chatId, senderId, args }) => {
    const data = loadData();
    const levels = loadLevels();

    const userId = senderId;
    const user = data[userId];

    // لو كتب .ممالك بدون شي — يظهر له قائمة الأزرار
    if (!args[0]) {
      const buttons = [
        { buttonId: ".ممالك انشاء", buttonText: { displayText: "🏰 إنشاء مملكة" }, type: 1 },
        { buttonId: ".ممالك مملكتي", buttonText: { displayText: "👑 مملكتي" }, type: 1 },
        { buttonId: ".ممالك متجر", buttonText: { displayText: "🏪 المتجر" }, type: 1 },
        { buttonId: ".ممالك راتب", buttonText: { displayText: "💰 راتب" }, type: 1 },
        { buttonId: ".ممالك حرب", buttonText: { displayText: "⚔️ حرب جماعية" }, type: 1 },
        { buttonId: ".ممالك ترتيب", buttonText: { displayText: "🏆 ترتيب" }, type: 1 },
      ];

      const text = `🎮 *مرحبًا في لعبة الممالك!*\n\nاختر ما تريد فعله:`;

      return await gintoki.sendMessage(chatId, {
        text,
        buttons,
        headerType: 4,
      });
    }

    // إنشاء مملكة
    if (args[0] === "انشاء") {
      if (user?.name) return gintoki.sendMessage(chatId, { text: "👑 لديك مملكة بالفعل!" });

      const name = args.slice(1).join(" ");
      if (!name) return gintoki.sendMessage(chatId, { text: "📝 اكتب اسم مملكتك بعد الأمر.\nمثال: .ممالك انشاء مملكة النار" });

      data[userId] = {
        name,
        gold: 200,
        soldiers: {},
        power: 0,
        lastSalary: 0,
      };
      saveData(data);
      return gintoki.sendMessage(chatId, { text: `🏰 تم إنشاء مملكتك "${name}" بنجاح!` });
    }

    // عرض مملكتي
    if (args[0] === "مملكتي") {
      if (!user) return gintoki.sendMessage(chatId, { text: "⚠️ أنشئ مملكتك أولاً بـ .ممالك انشاء <اسم>" });

      const troops = Object.entries(user.soldiers)
        .map(([n, c]) => `${n}: ${c}`)
        .join("\n") || "🚫 لا يوجد جنود";

      const text = `👑 *${user.name}*\n💰 ذهب: ${user.gold}\n⚔️ قوة: ${user.power}\n\n🪖 جنود:\n${troops}`;
      return gintoki.sendMessage(chatId, { text });
    }

    // راتب
    if (args[0] === "راتب") {
      if (!user) return gintoki.sendMessage(chatId, { text: "⚠️ أنشئ مملكتك أولاً." });

      const now = Date.now();
      if (now - user.lastSalary < 3600000) {
        const mins = Math.ceil((3600000 - (now - user.lastSalary)) / 60000);
        return gintoki.sendMessage(chatId, { text: `⏳ يمكنك أخذ الراتب بعد ${mins} دقيقة.` });
      }

      const goldEarned = 150;
      user.gold += goldEarned;
      user.lastSalary = now;
      saveData(data);

      return gintoki.sendMessage(chatId, { text: `💰 حصلت على ${goldEarned} ذهب من الراتب!` });
    }

    // متجر
    if (args[0] === "متجر") {
      let shop = "🏪 *متجر الجنود*\n\n";
      for (const [name, info] of Object.entries(soldiers)) {
        shop += `${name}\n⚔️ قوة: ${info.power} | 💰 السعر: ${info.price}\n\n`;
      }
      shop += "💡 للشراء: .ممالك شراء <اسم الجندي> <عدد>";

      return gintoki.sendMessage(chatId, { text: shop });
    }

    // شراء
    if (args[0] === "شراء") {
      if (!user) return gintoki.sendMessage(chatId, { text: "⚠️ أنشئ مملكتك أولاً." });

      const type = args[1];
      const amount = parseInt(args[2]) || 1;

      if (!soldiers[type]) return gintoki.sendMessage(chatId, { text: "❌ نوع الجندي غير موجود." });

      const cost = soldiers[type].price * amount;
      if (user.gold < cost) return gintoki.sendMessage(chatId, { text: "💸 ليس لديك ذهب كافٍ." });

      user.gold -= cost;
      user.soldiers[type] = (user.soldiers[type] || 0) + amount;
      user.power += soldiers[type].power * amount;

      saveData(data);
      return gintoki.sendMessage(chatId, { text: `✅ اشتريت ${amount} من ${type}!` });
    }

    // حرب جماعية
    if (args[0] === "حرب") {
      if (warCooldown.has(chatId))
        return gintoki.sendMessage(chatId, { text: "⚔️ الحرب قائمة الآن! انتظر 5 دقائق." });

      const entries = Object.entries(data);
      if (entries.length < 2)
        return gintoki.sendMessage(chatId, { text: "❌ تحتاج مملكتين على الأقل لبدء الحرب!" });

      warCooldown.add(chatId);
      setTimeout(() => warCooldown.delete(chatId), 5 * 60 * 1000);

      const sorted = entries.sort((a, b) => b[1].power - a[1].power);
      const winner = sorted[0];
      const loser = sorted[1];

      const winReward = 300;
      const losePenalty = 100;

      winner[1].gold += winReward;
      loser[1].gold = Math.max(0, loser[1].gold - losePenalty);

      const lvlData = loadLevels();
      const winLvl = lvlData[winner[0]] || { xp: 0, level: 1 };
      const loseLvl = lvlData[loser[0]] || { xp: 0, level: 1 };

      winLvl.level += 5;
      if (loseLvl.level > 1) loseLvl.level -= 1;

      lvlData[winner[0]] = winLvl;
      lvlData[loser[0]] = loseLvl;

      saveLevels(lvlData);
      saveData(data);

      await gintoki.sendMessage(chatId, {
        text: `⚔️ *الحرب انتهت!*\n\n👑 الفائز: ${winner[1].name} (+${winReward} ذهب +5 مستوى)\n💀 الخاسر: ${loser[1].name} (-${losePenalty} ذهب -1 مستوى)`,
      });
    }

    // ترتيب الممالك
    if (args[0] === "ترتيب") {
      const top = Object.entries(data)
        .sort((a, b) => b[1].power - a[1].power)
        .slice(0, 10)
        .map(([id, u], i) => `${i + 1}. ${u.name} — ⚔️ ${u.power}`)
        .join("\n");

      return gintoki.sendMessage(chatId, { text: `🏆 *ترتيب أقوى الممالك*\n\n${top}` });
    }
  },
};