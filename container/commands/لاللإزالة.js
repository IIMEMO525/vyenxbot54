/**
 * antiRemove.js
 * بلوقن: مضاد الإزالة
 *
 * المنطق:
 * - تفعيل / إيقاف لكل جروب على حدة (في ملف JSON)
 * - إذا حدث إزالة متعددة في حدث واحد => نرجع الكل فوراً + رسالة "طقطقة"
 * - إذا حدث إزالة لشخص واحد => نسجلها لمدة 60 ثانية، وإذا كرر نفس الـ remover الإزالة خلال 60s => نطبق عقوبة (demote) ونرجع المزال
 */

const fs = require('fs');
const path = require('path');

const removalPath = path.resolve('./data/antiremoval.json');
const removalTracker = {}; // هيكل: { "<chatId>": { "<remover>": { time, removedList } } }

// --- ضمان وجود ملف التخزين وتهيئته ---
function ensureStorage() {
  const dir = path.dirname(removalPath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  if (!fs.existsSync(removalPath)) {
    fs.writeFileSync(removalPath, JSON.stringify({}, null, 2), 'utf-8');
  }
}
ensureStorage();

// قراءة / كتابة ملف الإعدادات (مزامنة بسيطة لمنع مشاكل السباقات في البلوقن)
function readData() {
  try {
    const raw = fs.readFileSync(removalPath, 'utf-8');
    return JSON.parse(raw || '{}');
  } catch (e) {
    console.error('[antiRemove] خطأ بقراءة ملف antiremoval.json:', e);
    return {};
  }
}
function writeData(obj) {
  try {
    fs.writeFileSync(removalPath, JSON.stringify(obj, null, 2), 'utf-8');
  } catch (e) {
    console.error('[antiRemove] خطأ بكتابة ملف antiremoval.json:', e);
  }
}

// --- رسالة الطقطقة (تقدر تعدلها لو تبي) ---
function taqtaqaMessage(remover, participants) {
  // mentions: أول عنصر هو اللي أزال + بقية الأشخاص
  const mentionIds = [remover, ...participants];
  const namesLine = participants.map(u => `@${u.split('@')[0]}`).join(', ');
  return {
    text: `@${remover.split('@')[0]} وش رايك لما يرجع ذولي\n${namesLine}\nيجيبون لك كنتاكي؟ ههههههه`,
    mentions: mentionIds
  };
}

module.exports = {
  name: 'لاللإزالة',
  aliases: ['نوري', 'no-remove'],
  category: 'الحماية',
  owner: true,
  desc: 'منع إساءة استخدام الإزالة من الأدمنية',

  // تنفيذ الأمر لتفعيل/إيقاف
  execute: async function (ctx) {
    try {
      const { gintoki, chatId, args, gintokireply, isGroup, isBotAdmin, settings, usedPrefix: prefix, commandName: command } = ctx;

      if (!isGroup) return;
      if (!isBotAdmin) return gintokireply(settings.mess.botAdmin);

      const data = readData();
      const antiRemoval = data[chatId] === true;

      const sub = (args && args[0]) ? args[0].toLowerCase() : '';

      if (sub === 'اون' || sub === 'on') {
        if (antiRemoval) return gintokireply('✅ مضاد الإزالة مفعّل مسبقًا.');
        data[chatId] = true;
        writeData(data);
        return gintokireply('✅ تم تفعيل مضاد الإزالة بنجاح.');
      } else if (sub === 'اوف' || sub === 'off') {
        if (!antiRemoval) return gintokireply('⚠️ مضاد الإزالة غير مفعل أصلاً.');
        delete data[chatId];
        writeData(data);
        return gintokireply('🚫 تم إيقاف مضاد الإزالة.');
      } else {
        return gintokireply(`❌ الأمر غير صحيح. جرب:\n${prefix + command} اون\n${prefix + command} اوف`);
      }
    } catch (e) {
      console.error('[antiRemove.execute] خطأ غير متوقع:', e);
    }
  },

  // هذه الدالة تُستدعى عند وجود تحديثات على الجروب (اعتمادًا على بنية مكتبتك)
  onGroupUpdate: async function (gintoki, update) {
    try {
      // نقرأ بيانات التخزين في كل مرة لضمان التزامن مع التفعيلات
      const data = readData();

      const { id, participants, action, author } = update;
      if (!id || !id.endsWith('@g.us')) return;

      const antiRemoval = data[id] === true;
      if (!antiRemoval) return;
      if (!action || action !== 'remove') return;
      if (!participants || participants.length === 0) return;
      if (!author) return;

      // جهز هياكل المتابعة
      if (!removalTracker[id]) removalTracker[id] = {};

      const remover = author; // من قام بالإزالة
      const now = Date.now();
      const lastAction = removalTracker[id][remover];

      // لو أزال أكثر من شخص في حدث واحد --> نرجعهم فوراً
      if (participants.length > 1) {
        try {
          // نحاول إعادة الكل
          await gintoki.groupParticipantsUpdate(id, [remover], "demote");
          // نرسل رسالة الطقطقة
          const msg = taqtaqaMessage(remover, participants);
          await gintoki.sendMessage(id, { text: msg.text, mentions: msg.mentions });
          await gintoki.groupParticipantsUpdate(id, participants, "add");
        } catch (err) {
          console.error('[antiRemove] خطأ أثناء إعادة المشاركين المتعددين:', err);
        }
        // لا نسجل هذه الحالة كـ "محاولة" مؤقتة لأنها تعامل فوري
        return;
      }

      // هنا حالة حذف شخص واحد فقط
      const removedUser = participants[0];

      // إذا كان هناك محاولة سابقة خلال 60 ثانية -> نطبق العقوبة (demote) ونرجع المزال
      if (lastAction && (now - lastAction.time < 60 * 1000)) {
        try {
          // نخفض رتبة الشخص اللي أزال (عقوبة) ثم نعيد المزال
          await gintoki.groupParticipantsUpdate(id, [remover], "demote");

          // نعيد المستخدم الذي تمت إزالتها
          await gintoki.groupParticipantsUpdate(id, [removedUser], "add");

          // نرسل رسالة الطقطقة
          const msg = taqtaqaMessage(remover, [removedUser]);
          await gintoki.sendMessage(id, { text: msg.text, mentions: msg.mentions });
        } catch (err) {
          console.error('[antiRemove] خطأ أثناء تطبيق عقوبة على remover أو إعادة المزال:', err);
        }

        // نمسح التسجيل القديم
        delete removalTracker[id][remover];
      } else {
        // أول إزالة لشخص واحد -> نسجلها لمدة 60 ثانية لنراقب التكرار
        removalTracker[id][remover] = {
          time: now,
          removedList: [removedUser]
        };

        // مؤقت لحذف السجل بعد 60 ثانية تلقائياً
        setTimeout(() => {
          try {
            if (removalTracker[id] && removalTracker[id][remover]) {
              delete removalTracker[id][remover];
            }
          } catch (e) {
            console.error('[antiRemove] خطأ في مسح سجل المؤقت:', e);
          }
        }, 60 * 1000);
      }
    } catch (e) {
      console.error('[antiRemove.onGroupUpdate] خطأ غير متوقع:', e);
    }
  }
};