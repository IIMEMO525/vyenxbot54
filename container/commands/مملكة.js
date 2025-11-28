// 📁 commands/mamalek.js
const fs = require("fs");
const path = require("path");

const mamlakaPath = path.join(__dirname, "../data/mamlaka.json");
const levelPath = path.join(__dirname, "../data/levels.json");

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

// المؤقت للحرب
const warCooldown = new Set();

const soldiers = {
  "👨‍🌾 جندي بسيط": { power: 5, price: 50 },
  "🏹 رامٍ": { power: 15, price: 120 },
  "⚔️ محارب": { power: 30, price: 250 },
  "🛡️ فارس": { power: 60, price: 500 },
  "🐉 تنين": { power: 150, price: 1000 },
};

module.exports = {
  name: "مملكة",
  aliases: ["مملكتي", "الممالك"],
  category: "ألعاب",
  description: "👑 لعبة بناء الممالك",

  execute: async ({ gintoki, chatId, senderId, args }) => {
    const data = loadData();
    const levels = loadLevels();
    const userId = senderId;

    // إنشاء مملكة جديدة
    if (args[0] === "انشاء") {
      if (data[userId]?.name)
        return gintoki.sendMessage(chatId, { text: "👑 لديك مملكة بالفعل!" });

      const name = args.slice(1).join(" ");
      if (!name) return gintoki.sendMessage(chatId, { text: "📝 اكتب اسم مملكتك بعد الأمر.\nمثال: .مملكة انشاء مملكة النار" });

      data[userId] = {
        name,
        gold: 200,
        soldiers: {},
        power: 0,
        owner: userId,
        lastSalary: 0,
      };

      saveData(data);
      return gintoki.sendMessage(chatId, { text: `🏰 تم إنشاء مملكتك "${name}" بنجاح!` });
    }

    // عرض مملكتي
    if (args[0] === "مملكتي") {
      const user = data[userId];
      if (!user) return gintoki.sendMessage(chatId, { text: "⚠️ ليس لديك مملكة بعد.\nاستخدم: .مملكة انشاء <اسم>" });

      const totalSoldiers = Object.entries(user.soldiers)
        .map(([name, count]) => `${name}: ${count}`)
        .join("\n") || "🚫 لا يوجد جنود";

      const text = `👑 *${user.name}*\n💰 الذهب: ${user.gold}\n⚔️ القوة: ${user.power}\n\n🪖 الجنود:\n${totalSoldiers}`;
      return gintoki.sendMessage(chatId, { text });
    }

    // راتب
    if (args[0] === "راتب") {
      const now = Date.now();
      const user = data[userId];
      if (!user) return gintoki.sendMessage(chatId, { text: "⚠️ أنشئ مملكتك أولاً." });

      if (now - user.lastSalary < 3600000) {
        const mins = Math.ceil((3600000 - (now - user.lastSalary)) / 60000);
        return gintoki.sendMessage(chatId, { text: `⏳ يمكنك أخذ الراتب بعد ${mins} دقيقة.` });
      }

      const goldEarned = 150;
      user.gold += goldEarned;
      user.lastSalary = now;
      saveData(data);

      return gintoki.sendMessage(chatId, { text: `💰 أخذت راتبك اليومي (${goldEarned} ذهب)!` });
    }

    // متجر
    if (args[0] === "متجر") {
      let shop = "🏪 *متجر الجنود*\n\n";
      for (const [name, info] of Object.entries(soldiers)) {
        shop += `${name}\n⚔️ القوة: ${info.power} | 💰 السعر: ${info.price}\n\n`;
      }
      shop += "اكتب: .مملكة شراء <اسم الجندي> <عدد>";

      return gintoki.sendMessage(chatId, { text: shop });
    }

    // شراء
    if (args[0] === "شراء") {
      const user = data[userId];
      if (!user) return gintoki.sendMessage(chatId, { text: "⚠️ أنشئ مملكتك أولاً." });

      const type = args[1];
      const amount = parseInt(args[2]) || 1;

      if (!soldiers[type]) return gintoki.sendMessage(chatId, { text: "❌ نوع الجندي غير موجود في المتجر." });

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
        return gintoki.sendMessage(chatId, { text: "⚔️ الحرب قائمة! انتظر انتهاء المعركة (5 دقائق)." });

      warCooldown.add(chatId);
      setTimeout(() => warCooldown.delete(chatId), 5 * 60 * 1000);

      const entries = Object.entries(data);
      if (entries.length < 2) return gintoki.sendMessage(chatId, { text: "❌ تحتاج على الأقل مملكتين للحرب!" });

      const sorted = entries.sort((a, b) => b[1].power - a[1].power);
      const winner = sorted[0];
      const loser = sorted[1];

      const winReward = 300;
      const losePenalty = 100;

      winner[1].gold += winReward;
      loser[1].gold = Math.max(0, loser[1].gold - losePenalty);

      // تعديل مستوياتهم
      const levelsData = loadLevels();
      const winLvl = levelsData[winner[0]] || { xp: 0, level: 1 };
      const loseLvl = levelsData[loser[0]] || { xp: 0, level: 1 };

      winLvl.level += 5;
      if (loseLvl.level > 1) loseLvl.level -= 1;

      levelsData[winner[0]] = winLvl;
      levelsData[loser[0]] = loseLvl;

      saveLevels(levelsData);
      saveData(data);

      await gintoki.sendMessage(chatId, {
        text: `⚔️ *الحرب الجماعية انتهت!*\n\n👑 الفائز: ${winner[1].name}\n💰 الجائزة: +${winReward} ذهب +5 مستوى\n\n💀 الخاسر: ${loser[1].name}\n💸 خسارة: -${losePenalty} ذهب -1 مستوى`,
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

    // القائمة الأساسية
    const text = `👑 *قائمة الممالك*\n
⚙️ أوامر اللعبة:

.مملكة انشاء <اسم> — لإنشاء مملكتك
.مملكة مملكتي — عرض تفاصيل مملكتك
.مملكة راتب — أخذ الراتب كل ساعة
.مملكة متجر — عرض المتجر
.مملكة شراء <اسم الجندي> <عدد> — لشراء الجنود
.مملكة حرب — بدء حرب جماعية (كل 5 دقائق)
.مملكة ترتيب — عرض ترتيب الممالك`;

    await gintoki.sendMessage(chatId, { text });
  },
};