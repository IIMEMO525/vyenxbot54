// commands/welcome.js
const fs = require('fs');
const path = require('path');

const DATA_PATH = path.join(__dirname, '..', 'data');
const GAMES_FILE = path.join(DATA_PATH, 'games.json');

// تأكد من وجود مجلد وملف البيانات
if (!fs.existsSync(DATA_PATH)) fs.mkdirSync(DATA_PATH);
if (!fs.existsSync(GAMES_FILE)) fs.writeFileSync(GAMES_FILE, JSON.stringify({}), 'utf8');

function readGames() {
  try {
    const raw = fs.readFileSync(GAMES_FILE, 'utf8') || '{}';
    return JSON.parse(raw);
  } catch (e) {
    return {};
  }
}
function writeGames(obj) {
  fs.writeFileSync(GAMES_FILE, JSON.stringify(obj, null, 2), 'utf8');
}

// مساعدة بسيطة لمساواة اسماء الألعاب بدون حساسية لحالة الحروف
function normalizeGameName(name) {
  return (name || '').trim().toLowerCase();
}

module.exports = {
  name: 'ياهلا-welcome',
  aliases: ['welcome','ترحيب'],
  category: 'مجموعة',
  desc: 'ترحيب، حفظ ألعاب الأعضاء ومنشن اللاعبين عبر .<اسم اللعبة>',
  execute: async function (ctx) {
    const { m, text, gintoki, chatId, gintokireply, sender } = ctx;
    const raw = (text || '').trim();

    // تفعيل الترحيب عند كتابة كلمة "ياهلا" فقط
    if (raw.toLowerCase() === 'ياهلا') {
      const welcomeMessage = `
✦═════⦿ بسم الله الرحمن الرحيم ⦿═════✦

📢 Welcome to
△ Gaming Realm | Alpha Cartel △

🎮 لتسجيل لعبتك المفضلة اكتب:
  .لعبتي <اسم اللعبة>
مثال:
  .لعبتي روبلوكس

🔔 منشن لاعبي لعبة معيّنة:
  اكتب النقطة ثم اسم اللعبة مباشرة: .روبلكس أو .روبوكس
مثال:
  .روبلوكس

📌 لمسح لعبتك:
  .حذف_لعبتي

🔗 رابط المجموعة:
https://chat.whatsapp.com/EXAMPLExxxxxxx

🛠️ إدارة: Alpha Cartel
      `;
      await gintoki.sendMessage(chatId, { text: welcomeMessage }, { quoted: m });
      return;
    }

    const lower = raw.toLowerCase();

    // حفظ لعبة المستخدم: ".لعبتي <اسم>"
    if (lower.startsWith('.لعبتي')) {
      const parts = raw.split(' ');
      parts.shift(); // remove command
      const gameName = parts.join(' ').trim();
      if (!gameName) return gintokireply('✍️ اكتب اسم لعبتك بعد الأمر. مثال: .لعبتي روبلوكس');

      const all = readGames();
      // نخزن بصيغة: all[userId] = { game: originalName, norm: normalizedName, time }
      all[sender] = { game: gameName, norm: normalizeGameName(gameName), time: new Date().toISOString() };
      writeGames(all);
      return await gintoki.sendMessage(chatId, { text: `✅ تم حفظ لعبتك المفضلة: *${gameName}*` }, { quoted: m });
    }

    // حذف لعبة المستخدم
    if (lower === '.حذف_لعبتي') {
      const all = readGames();
      if (all[sender]) {
        delete all[sender];
        writeGames(all);
        return await gintoki.sendMessage(chatId, { text: '🗑️ تم حذف لعبتك المسجلة.' }, { quoted: m });
      } else {
        return gintokireply('❌ ليس لديك لعبة مسجلة حتى الآن.');
      }
    }

    // أمر المنشن بواسطة: .<اسم اللعبة>
    // نتحقق إذا الرسالة تبدأ بنقطة ثم حرف (مثال: ".روبلوكس")
    if (raw.startsWith('.') && raw.length > 1) {
      const gameCmd = raw.slice(1).trim(); // بدون النقطة
      if (!gameCmd) return; // أمر غير صالح

      const targetNorm = normalizeGameName(gameCmd);
      const all = readGames();

      // اجمع المستخدمين الذين لديهم نفس اللعبة
      const mentions = [];
      const mentionUsers = []; // قائمة أرقام المستخدمين بصيغة id@server
      const playersList = [];

      for (const userId in all) {
        if (all[userId] && all[userId].norm === targetNorm) {
          mentions.push(userId); // يستخدمه بعض المكاتب كـ mentions array
          mentionUsers.push(userId);
          playersList.push(all[userId].game + ' — ' + userId.split('@')[0]);
        }
      }

      if (mentions.length === 0) {
        return await gintoki.sendMessage(chatId, { text: `❌ لا يوجد لاعبون مسجلون للعبة: ${gameCmd}` }, { quoted: m });
      }

      // نص الارسال — نعرض أسماء الألعاب المسجلة (الأصلية) وقائمة منشن
      // ملاحظة: طريقة المنشن تعتمد على مكتبتك. هنا نرسل حقل mentions إن كانت مكتبتك تدعمه كما في baileys.
      const textToSend = `🔔 منشن لاعبي *${gameCmd}* (${mentions.length}):\n\n` +
        playersList.join('\n') + '\n\n' +
        '—';

      // إذا مكتبتك تدعم خيار mentions (مصفوفة من IDs) نمررها
      try {
        await gintoki.sendMessage(chatId, { text: textToSend, mentions }, { quoted: m });
      } catch (e) {
        // إن لم تنجح طريقة mentions، نرسل النص مع @id مبسط (بعض المكتبات تتطلب صيغة مختلفة)
        const fallback = `🔔 لاعبو ${gameCmd}:\n` + mentionUsers.map(u => `@${u.split('@')[0]}`).join(' ');
        await gintoki.sendMessage(chatId, { text: fallback }, { quoted: m });
      }
      return;
    }

    // لا نفعل شيء في حالات أخرى
  }
};