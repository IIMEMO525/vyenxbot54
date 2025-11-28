// commands/mamalek.js
const fs = require('fs');
const path = require('path');
const { generateWAMessageFromContent, prepareWAMessageMedia } = require('baileys-pro');

const DATA_DIR = path.join(__dirname, '..', 'data');
const MAMLAKA_FILE = path.join(DATA_DIR, 'mamlaka.json');
const LEVELS_FILE = path.join(DATA_DIR, 'levels.json');

const IMAGE_URL = 'https://files.catbox.moe/cuqc9o.jpg';

// Ensure data folder & files
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(MAMLAKA_FILE)) fs.writeFileSync(MAMLAKA_FILE, JSON.stringify({}, null, 2));
if (!fs.existsSync(LEVELS_FILE)) fs.writeFileSync(LEVELS_FILE, JSON.stringify({}, null, 2));

const loadJSON = (p) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return {}; } };
const saveJSON = (p, d) => { try { fs.writeFileSync(p, JSON.stringify(d, null, 2)); } catch (e) { console.error('Save failed', p, e); } };

const SOLDIERS = {
  "👨‍🌾 جندي": { power: 5, price: 50 },
  "🏹 رامٍ": { power: 15, price: 120 },
  "⚔️ محارب": { power: 30, price: 250 },
  "🛡️ فارس": { power: 60, price: 500 },
  "🐉 تنين": { power: 150, price: 1000 },
};

const cooldowns = {}; // senderId -> timestamp
const warCooldowns = {}; // chatId -> timestamp

// ---------- build main interactive ----------
async function buildMainInteractive(chatId, senderId, gintoki, quoted = null) {
  const mamlakat = loadJSON(MAMLAKA_FILE);
  const levels = loadJSON(LEVELS_FILE);
  const user = mamlakat[senderId] || {};
  const level = (levels[senderId]?.level) || 1;

  let media = {};
  try {
    const tmp = await prepareWAMessageMedia({ image: { url: IMAGE_URL } }, { upload: gintoki.waUploadToServer });
    if (tmp?.imageMessage) media.imageMessage = tmp.imageMessage;
  } catch (e) { /* ignore media errors */ }

  const caption = `🎮 *لعبة الممالك*\n\n👤 اللاعب: @${senderId.split('@')[0]}\n👑 مملكتك: ${user.name || 'غير موجودة'}\n🏅 المستوى: ${level}\n💰 ذهب: ${user.gold || 0}\n⚔️ قوة: ${user.power || 0}\n\nاختر أحد الخيارات من الأسفل:`;

  const sections = [{
    title: "⚙️ أدوات الممالك",
    rows: [
      { title: "🏰 إنشاء مملكة", id: ".mamalek إنشاء", description: "ابدأ مملكتك الآن" },
      { title: "👑 مملكتي", id: ".mamalek مملكتي", description: "عرض تفاصيل مملكتك" },
      { title: "🏪 المتجر", id: ".mamalek متجر", description: "شراء جنود للمملكة" },
      { title: "💰 راتب", id: ".mamalek راتب", description: "أخذ راتب كل ساعة" },
      { title: "⚔️ حرب جماعية", id: ".mamalek حرب", description: "ابدأ حرب جماعية في الجروب (كل 5 دقائق)" },
      { title: "🏆 ترتيب الممالك", id: ".mamalek ترتيب", description: "أقوى الممالك بالترتيب" },
      { title: "🔄 تحديث", id: ".mamalek تحديث", description: "تحديث واجهة اللعبة" },
    ]
  }];

  const interactive = {
    viewOnceMessage: {
      message: {
        interactiveMessage: {
          header: media.imageMessage ? { hasMediaAttachment: true, imageMessage: media.imageMessage } : { title: "لعبة الممالك" },
          body: { text: caption },
          footer: { text: "🎮 Mamalek • اللعبة" },
          nativeFlowMessage: {
            buttons: [{ name: "single_select", buttonParamsJson: JSON.stringify({ title: "قائمة الممالك", sections }) }]
          },
          contextInfo: { mentionedJid: [senderId], isForwarded: false }
        }
      }
    }
  };

  try {
    const msg = generateWAMessageFromContent(chatId, interactive, { userJid: senderId, quoted: quoted || null });
    await gintoki.relayMessage(chatId, msg.message, { messageId: msg.key.id });
  } catch (e) {
    try {
      const safeText = caption + "\n\nاستخدم الأوامر النصية: .مamalek إنشاء | مملكتي | متجر | راتب | حرب | ترتيب | تحديث";
      await gintoki.sendMessage(chatId, { text: safeText });
    } catch (e2) { console.warn('fallback send failed', e2?.message || e2); }
  }
}

// ---------- build shop ----------
async function buildShopInteractive(chatId, senderId, gintoki, quoted = null) {
  let media = {};
  try { media = await prepareWAMessageMedia({ image: { url: IMAGE_URL } }, { upload: gintoki.waUploadToServer }); } catch {}
  const rows = Object.entries(SOLDIERS).map(([n,i]) => ({ title: `${n} — ${i.price}💰`, id: `.mamalek شراء ${encodeURIComponent(n)}` }));

  const interactive = {
    viewOnceMessage: {
      message: {
        interactiveMessage: {
          header: media.imageMessage ? { hasMediaAttachment: true, imageMessage: media.imageMessage } : { title: "متجر الممالك" },
          body: { text: `🏪 *متجر الجنود*\nاختر الجندي للشراء (اضغط الاختيار ثم اكتب الكمية)` },
          footer: { text: "اختر الجندي" },
          nativeFlowMessage: {
            buttons: [{ name: "single_select", buttonParamsJson: JSON.stringify({ title: "اختيار جندي", sections: [{ title: "الجنود", rows }] }) }]
          }
        }
      }
    }
  };

  try {
    const msg = generateWAMessageFromContent(chatId, interactive, { userJid: senderId, quoted: quoted || null });
    await gintoki.relayMessage(chatId, msg.message, { messageId: msg.key.id });
  } catch {
    await gintoki.sendMessage(chatId, { text: "🏪 المتجر:\n" + Object.entries(SOLDIERS).map(([n,i])=>`${n} — ${i.price}💰`).join("\n") });
  }
}

// ---------- handle commands ----------
async function handleTextCommand({ text, chatId, senderId, gintoki, m }) {
  const parts = text.trim().split(/\s+/);
  const sub = parts.slice(1).join(' ').trim();
  const mamlakat = loadJSON(MAMLAKA_FILE);
  const levels = loadJSON(LEVELS_FILE);

  if (!mamlakat[senderId]) mamlakat[senderId] = { name: null, gold: 0, soldiers: {}, power: 0, lastSalary: 0, wins: 0, loses: 0 };
  if (!levels[senderId]) levels[senderId] = { xp: 0, level: 1 };

  // تحديث
  if (sub === 'تحديث') return await buildMainInteractive(chatId, senderId, gintoki, m);

  // إنشاء
  if (sub === 'إنشاء') {
    mamlakat[senderId].awaitingName = true;
    saveJSON(MAMLAKA_FILE, mamlakat);
    return await gintoki.sendMessage(chatId, { text: "🏰 ارسل اسم مملكتك الآن (اكتب رسالة النص فقط، بدون نقاط)." });
  }

  // استقبال اسم المملكة
  if (mamlakat[senderId].awaitingName && !text.startsWith('.')) {
    const name = text.trim().slice(0, 50);
    mamlakat[senderId].name = name;
    mamlakat[senderId].gold = mamlakat[senderId].gold || 200;
    mamlakat[senderId].soldiers = mamlakat[senderId].soldiers || {};
    mamlakat[senderId].power = mamlakat[senderId].power || 0;
    delete mamlakat[senderId].awaitingName;
    saveJSON(MAMLAKA_FILE, mamlakat);
    return await gintoki.sendMessage(chatId, { text: `🎉 تم إنشاء مملكتك باسم: *${name}*` });
  }

  // مملكتي
  if (sub === 'مملكتي') {
    const u = mamlakat[senderId];
    if (!u.name) return await gintoki.sendMessage(chatId, { text: "⚠️ ليس لديك مملكة بعد. اضغط إنشاء." });
    const troops = Object.entries(u.soldiers).map(([n,c])=>`${n}: ${c}`).join('\n') || 'لا يوجد جنود';
    const level = levels[senderId].level || 1;
    return await gintoki.sendMessage(chatId, {
      text: `👑 *${u.name}*\n💰 ذهب: ${u.gold}\n⚔️ قوة: ${u.power}\n🏅 مستوى اللاعب: ${level}\n\n🪖 جنود:\n${troops}`
    });
  }

  // متجر
  if (sub === 'متجر') return await buildShopInteractive(chatId, senderId, gintoki, m);

  // شراء زر
  if (parts[0] === '.mamalek' && parts[1] === 'شراء') {
    const encoded = parts.slice(2).join(' ');
    const name = decodeURIComponent(encoded || '').trim();
    if (!SOLDIERS[name]) return await gintoki.sendMessage(chatId, { text: '❌ الجندي غير موجود.' });
    mamlakat[senderId].awaitingBuy = name;
    saveJSON(MAMLAKA_FILE, mamlakat);
    return await gintoki.sendMessage(chatId, { text: `كمية الشراء لـ ${name}؟ ارسل رقم (مثال: 3)` });
  }

  // استقبال كمية الشراء
  if (mamlakat[senderId].awaitingBuy && /^\d+$/.test(text.trim())) {
    const cnt = parseInt(text.trim());
    const name = mamlakat[senderId].awaitingBuy;
    const price = SOLDIERS[name].price * cnt;
    if ((mamlakat[senderId].gold || 0) < price)
      return await gintoki.sendMessage(chatId, { text: `💸 لا تملك كفاية ذهب. تحتاج: ${price}` });

    mamlakat[senderId].gold = (mamlakat[senderId].gold || 0) - price;
    mamlakat[senderId].soldiers[name] = (mamlakat[senderId].soldiers[name] || 0) + cnt;
    mamlakat[senderId].power = (mamlakat[senderId].power || 0) + (SOLDIERS[name].power * cnt);
    delete mamlakat[senderId].awaitingBuy;
    saveJSON(MAMLAKA_FILE, mamlakat);
    return await gintoki.sendMessage(chatId, { text: `✅ اشتريت ${cnt} من ${name} بنجاح!` });
  }

  // راتب
  if (sub === 'راتب') {
    const now = Date.now();
    const last = mamlakat[senderId].lastSalary || 0;
    const HOUR = 60 * 60 * 1000;
    if (now - last < HOUR) {
      const left = Math.ceil((HOUR - (now - last)) / 60000);
      return await gintoki.sendMessage(chatId, { text: `⏳ يمكنك أخذ راتبك بعد ${left} دقيقة.` });
    }
    const amount = 150;
    mamlakat[senderId].gold = (mamlakat[senderId].gold || 0) + amount;
    mamlakat[senderId].lastSalary = now;
    saveJSON(MAMLAKA_FILE, mamlakat);
    return await gintoki.sendMessage(chatId, { text: `💰 حصلت على راتب ${amount} ذهب!` });
  }

  // حرب
  if (sub === 'حرب') {
    const now = Date.now();
    const lastWar = warCooldowns[chatId] || 0;
    const FIVE_MIN = 5 * 60 * 1000;
    if (now - lastWar < FIVE_MIN) {
      const left = Math.ceil((FIVE_MIN - (now - lastWar)) / 1000);
      return await gintoki.sendMessage(chatId, { text: `⏳ الحرب تعمل الآن. انتظر ${left} ثانية.` });
    }

    const entries = Object.entries(mamlakat);
    if (entries.length < 2) return await gintoki.sendMessage(chatId, { text: "⚠️ لا يوجد مملكتين كافيتين للحرب." });

    const levelsData = loadJSON(LEVELS_FILE);
    const results = entries.map(([id, u]) => {
      const lvl = (levelsData[id] && levelsData[id].level) ? levelsData[id].level : 1;
      return { id, name: u.name || 'مجهول', score: (lvl * 2) + (u.power || 0) + Math.random() * 20 };
    });

    results.sort((a,b)=> b.score - a.score);
    const winner = results[0];
    const loser = results[results.length - 1];

    mamlakat[winner.id].gold = (mamlakat[winner.id].gold || 0) + 300;
    mamlakat[loser.id].gold = Math.max(0, (mamlakat[loser.id].gold || 0) - 100);
    mamlakat[winner.id].wins = (mamlakat[winner.id].wins || 0) + 1;
    mamlakat[loser.id].loses = (mamlakat[loser.id].loses || 0) + 1;

    if (!levelsData[winner.id]) levelsData[winner.id] = { xp:0, level:1 };
    if (!levelsData[loser.id]) levelsData[loser.id] = { xp:0, level:1 };
    levelsData[winner.id].level = Math.min(100, (levelsData[winner.id].level || 1) + 5);
    levelsData[loser.id].level = Math.max(1, (levelsData[loser.id].level || 1) - 1);

    saveJSON(MAMLAKA_FILE, mamlakat);
    saveJSON(LEVELS_FILE, levelsData);
    warCooldowns[chatId] = now;

    return await gintoki.sendMessage(chatId, {
      text: `⚔️ *نتيجة الحرب الجماعية*\n\n🏆 الفائز: ${winner.name} (+300 ذهب ، +5 مستويات)\n\n💀 الخاسر: ${loser.name} (-100 ذهب ، -1 مستوى)`
    });
  }

  // ترتيب
  if (sub === 'ترتيب') {
    const top = Object.entries(mamlakat)
      .map(([id,u]) => ({ id, name: u.name || 'مجهول', power: u.power || 0 }))
      .sort((a,b)=> b.power - a.power)
      .slice(0, 10)
      .map((x,i)=> `${i+1}. ${x.name} — ⚔️ ${x.power}`)
      .join('\n') || 'لا توجد ممالك';
    return await gintoki.sendMessage(chatId, { text: `🏆 ترتيب الممالك:\n\n${top}` });
  }

  // IMPORTANT: لا نفعل أي شيء كـ fallback — نَرجع بدون إرسال واجهة
  return;
}

// =========== module exports ===========
module.exports = {
  name: 'ممالك',
  aliases: ['مملكة','mamalek'],
  category: 'ألعاب',
  description: 'لعبة الممالك التفاعلية (زرّية)',

  // execute (عند استخدام الأمر صراحة)
  execute: async function ({ gintoki, chatId, senderId, args, m }) {
    const now = Date.now();
    if (cooldowns[senderId] && now - cooldowns[senderId] < 2000)
      return await gintoki.sendMessage(chatId, { text: "⏳ انتظر ثانيتين قبل استخدام الأمر مجددًا." });
    cooldowns[senderId] = now;
    return await buildMainInteractive(chatId, senderId, gintoki, m);
  },

  // onMessage: استقبل كل رسالة هنا لكن لا تفعل إلا بشروط واضحة
  onMessage: async function ({ gintoki, chatId, senderId, rawText, m }) {
    try {
      if (!rawText) return;
      const text = rawText.trim();

      // شرط تشغيل الأوامر: الرسالة تبدأ بالأمر .mamalek أو .ممالك
      const isCmd = /^\.mamalek\b/i.test(text) || /^\.ممالك\b/.test(text);

      // لو المستخدم في حالة انتظار (اسم مملكة أو شراء) نمرر الرسالة دائمًا
      const mamlakat = loadJSON(MAMLAKA_FILE);
      const isAwaiting = mamlakat[senderId]?.awaitingName || mamlakat[senderId]?.awaitingBuy;

      if (isCmd) {
        // نمرر النص كما هو (الزر قد يرسل ".mamalek شراء %name%")
        return await handleTextCommand({ text, chatId, senderId, gintoki, m });
      }

      if (isAwaiting) {
        // لو في انتظار نمرر النص (وليست أوامر عامة)
        return await handleTextCommand({ text, chatId, senderId, gintoki, m });
      }

      // غير كذا لا نفعل شيئًا — هذا يمنع إعادة إرسال الواجهة على أي رسالة عادية
      return;
    } catch (e) {
      console.error('onMessage mamalek error', e?.message || e);
      try { await gintoki.sendMessage(chatId, { text: '⚠️ خطأ داخلي في لعبة الممالك.' }); } catch {}
    }
  }
};