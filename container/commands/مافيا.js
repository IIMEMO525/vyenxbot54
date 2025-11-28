const fs = require('fs');

const mafiaPath = './data/mafia.json';
if (!fs.existsSync(mafiaPath)) {
  fs.mkdirSync('./data', { recursive: true });
  fs.writeFileSync(mafiaPath, JSON.stringify({}, null, 2));
}

const roles = [
  "مافيا", "مافيا",
  "طبيب",
  "محقق",
  "كاهن",
  "شهيد",
  "جندي",
  "سياسي",
  "عاشق", "عاشق",
  "قروي", "قروي"
];

module.exports = {
  name: 'مافيا',
  aliases: ['mafia', 'اللعبة'],
  category: 'العاب',
  desc: '🎭 لعبة المافيا الكاملة (تسجيل + توزيع + نهار وليل)',
  owner: false,

  execute: async function (ctx) {
    const { gintoki, m, chatId, gintokireply, isGroup, isSenderAdmin, args, usedPrefix: prefix, commandName: command } = ctx;
    const db = JSON.parse(fs.readFileSync(mafiaPath));
    const game = db[chatId] || {};

    if (!isGroup) return gintokireply('❌ هذا الأمر يعمل فقط داخل الجروبات.');
    const sub = args[0];

    // بدء التسجيل
    if (sub === 'بدء') {
      if (!isSenderAdmin) return gintokireply('⚠️ فقط المشرف يستطيع فتح التسجيل.');
      if (game.started) return gintokireply('🎮 اللعبة بدأت بالفعل!');

      db[chatId] = {
        started: false,
        players: [],
        alive: {},
        phase: 'register',
        round: 0,
        host: m.key.participant || m.key.remoteJid
      };

      fs.writeFileSync(mafiaPath, JSON.stringify(db, null, 2));
      return gintokireply(`🎭 تم فتح التسجيل للعبة المافيا!\n🔹 أرسل في الخاص للبوت كلمة: *.انضم*`);
    }

    // توزيع الأدوار
    if (sub === 'توزيع') {
      if (!game || !game.players || game.players.length < 12)
        return gintokireply('⚠️ يجب أن يكون هناك 12 لاعبًا على الأقل قبل التوزيع.');

      game.started = true;
      game.phase = 'night';
      game.round = 1;

      const shuffled = shuffle([...game.players]);
      game.roles = {};
      shuffled.forEach((p, i) => {
        game.roles[p] = roles[i];
        game.alive[p] = true;
      });

      fs.writeFileSync(mafiaPath, JSON.stringify(db, null, 2));

      gintokireply('🌙 بدأ الليل الأول! تم توزيع الأدوار على الجميع.');

      for (const p of game.players) {
        await gintoki.sendMessage(p, {
          text: `🎭 دورك هو: *${game.roles[p]}*`
        });
      }

      startNightCycle(gintoki, chatId, db);
      return;
    }

    // إنهاء اللعبة
    if (sub === 'انهاء') {
      if (!isSenderAdmin) return gintokireply('⚠️ فقط المشرف يستطيع إنهاء اللعبة.');
      delete db[chatId];
      fs.writeFileSync(mafiaPath, JSON.stringify(db, null, 2));
      return gintokireply('✅ تم إنهاء اللعبة بالكامل.');
    }

    // الحالة
    if (sub === 'حالة') {
      if (!game.started) return gintokireply('❌ لا توجد لعبة حالياً.');
      return gintokireply(`🎯 المرحلة الحالية: ${game.phase}\n👥 عدد اللاعبين: ${game.players.length}\n🔄 الجولة: ${game.round}`);
    }

    // المساعدة
    return gintokireply(`🎮 *أوامر لعبة المافيا:*

${prefix + command} بدء ← فتح التسجيل
${prefix + command} توزيع ← بدء اللعبة
${prefix + command} انهاء ← إنهاء اللعبة
${prefix + command} حالة ← حالة اللعبة`);
  },

  onMessage: async function (sak) {
    const { gintoki, m, chatId, senderId, isGroup, rawText } = sak;
    if (!rawText) return;
    const msg = rawText.trim();
    const db = JSON.parse(fs.readFileSync(mafiaPath));
    const gameKey = Object.keys(db).find(k => db[k]?.phase === 'register');
    const game = db[gameKey];

    // تسجيل اللاعبين
    if (!isGroup && msg === '.انضم') {
      if (!game) return gintoki.sendMessage(senderId, { text: '❌ لا توجد لعبة مافيا مفتوحة حالياً.' });

      if (game.players.includes(senderId))
        return gintoki.sendMessage(senderId, { text: '⚠️ أنت منضم بالفعل.' });

      if (game.players.length >= 12)
        return gintoki.sendMessage(senderId, { text: '⚠️ تم اكتمال العدد (12 لاعب).' });

      game.players.push(senderId);
      game.alive[senderId] = true;
      fs.writeFileSync(mafiaPath, JSON.stringify(db, null, 2));

      await gintoki.sendMessage(senderId, { text: `✅ تم تسجيلك بنجاح (${game.players.length}/12).` });
      await gintoki.sendMessage(gameKey, {
        text: `👤 انضم: @${senderId.split('@')[0]} (${game.players.length}/12)`,
        mentions: [senderId]
      });

      if (game.players.length === 12) {
        await gintoki.sendMessage(gameKey, { text: '🎯 اكتمل العدد! أرسل .مافيا توزيع لبدء اللعبة.' });
      }
    }
  }
};

// 🔹 وظيفة تبديل الأدوار
function shuffle(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

// 🔹 نظام الليل والنهار بمؤقت
async function startNightCycle(gintoki, chatId, db) {
  let game = db[chatId];
  if (!game) return;

  game.phase = 'night';
  fs.writeFileSync(mafiaPath, JSON.stringify(db, null, 2));

  await gintoki.sendMessage(chatId, { text: '🌙 *بدأ الليل!* (مدته 60 ثانية)...' });

  setTimeout(async () => {
    game.phase = 'day';
    fs.writeFileSync(mafiaPath, JSON.stringify(db, null, 2));
    await gintoki.sendMessage(chatId, { text: '☀️ *حلّ النهار!* (مدته 15 ثانية)...' });

    setTimeout(async () => {
      game.round++;
      fs.writeFileSync(mafiaPath, JSON.stringify(db, null, 2));
      await gintoki.sendMessage(chatId, { text: `🔄 انتهى اليوم ${game.round - 1}. يبدأ الليل ${game.round} الآن!` });
      startNightCycle(gintoki, chatId, db);
    }, 15000);
  }, 60000);
}