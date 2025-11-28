/**
 * antiDemote.js
 * بلوقن: منع سحب الإشراف
 *
 * المنطق:
 * - تفعيل / إيقاف لكل جروب على حدة (في ملف JSON)
 * - إذا حدث سحب إشراف متعددة في حدث واحد => نرجع الكل فوراً + رسالة "طقطقة"
 * - إذا حدث سحب إشراف لشخص واحد => نسجلها لمدة 60 ثانية، وإذا كرر نفس الـ demoter خلال 60s => نطبق عقوبة (demote) ونرجع المشرف
 */

const fs = require('fs');
const path = require('path');

const demotePath = path.resolve('./data/antidemote.json');
const demoteTracker = {}; // هيكل: { "<chatId>": { "<demoter>": { time, demotedList } } }

// --- ضمان وجود ملف التخزين وتهيئته ---
function ensureStorage() {
  const dir = path.dirname(demotePath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  if (!fs.existsSync(demotePath)) {
    fs.writeFileSync(demotePath, JSON.stringify({}, null, 2), 'utf-8');
  }
}
ensureStorage();

// قراءة / كتابة ملف الإعدادات
function readData() {
  try {
    const raw = fs.readFileSync(demotePath, 'utf-8');
    return JSON.parse(raw || '{}');
  } catch (e) {
    console.error('[antiDemote] خطأ بقراءة ملف antidemote.json:', e);
    return {};
  }
}
function writeData(obj) {
  try {
    fs.writeFileSync(demotePath, JSON.stringify(obj, null, 2), 'utf-8');
  } catch (e) {
    console.error('[antiDemote] خطأ بكتابة ملف antidemote.json:', e);
  }
}

// --- رسالة الطقطقة ---
function taqtaqaMessage(demoter, participants) {
  const mentionIds = [demoter, ...participants];
  const namesLine = participants.map(u => `@${u.split('@')[0]}`).join(', ');
  return {
    text: `@${demoter.split('@')[0]} وش رايك لما يرجع ذولي مشرفين\n${namesLine}\nتحداهم؟ ههههه`,
    mentions: mentionIds
  };
}

module.exports = {
  name: 'كيفك',
  aliases: ['no-demote', 'نوري-مشرف'],
  category: 'الحماية',
  owner: true,
  desc: 'منع إساءة استخدام سحب الإشراف',

  execute: async function (ctx) {
    try {
      const { gintoki, chatId, args, gintokireply, isGroup, isBotAdmin, settings, usedPrefix: prefix, commandName: command } = ctx;

      if (!isGroup) return;
      if (!isBotAdmin) return gintokireply(settings.mess.botAdmin);

      const data = readData();
      const antiDemote = data[chatId] === true;

      const sub = (args && args[0]) ? args[0].toLowerCase() : '';

      if (sub === 'اون' || sub === 'on') {
        if (antiDemote) return gintokireply('✅ منع سحب الإشراف مفعّل مسبقًا.');
        data[chatId] = true;
        writeData(data);
        return gintokireply('✅ تم تفعيل منع سحب الإشراف بنجاح.');
      } else if (sub === 'اوف' || sub === 'off') {
        if (!antiDemote) return gintokireply('⚠️ منع سحب الإشراف غير مفعل أصلاً.');
        delete data[chatId];
        writeData(data);
        return gintokireply('🚫 تم إيقاف منع سحب الإشراف.');
      } else {
        return gintokireply(`❌ الأمر غير صحيح. جرب:\n${prefix + command} اون\n${prefix + command} اوف`);
      }
    } catch (e) {
      console.error('[antiDemote.execute] خطأ غير متوقع:', e);
    }
  },

  onGroupUpdate: async function (gintoki, update) {
    try {
      const data = readData();
      const { id, participants, action, author } = update;
      if (!id || !id.endsWith('@g.us')) return;

      const antiDemote = data[id] === true;
      if (!antiDemote) return;
      if (!action || action !== 'demote') return;
      if (!participants || participants.length === 0) return;
      if (!author) return;

      if (!demoteTracker[id]) demoteTracker[id] = {};

      const demoter = author;
      const now = Date.now();
      const lastAction = demoteTracker[id][demoter];

      // حالة سحب إشراف متعدد
      if (participants.length > 1) {
        try {
          await gintoki.groupParticipantsUpdate(id, [demoter], "demote"); // عقوبة
          // نرسل رسالة الطقطقة
          const msg = taqtaqaMessage(demoter, participants);
          await gintoki.sendMessage(id, { text: msg.text, mentions: msg.mentions });

          // نعيد كل المشرفين المسحوبين
          await gintoki.groupParticipantsUpdate(id, participants, "promote");
        } catch (err) {
          console.error('[antiDemote] خطأ أثناء إعادة المشرفين المتعددين:', err);
        }
        return;
      }

      // حالة سحب إشراف لشخص واحد
      const demotedUser = participants[0];

      if (lastAction && (now - lastAction.time < 60 * 1000)) {
        try {
          await gintoki.groupParticipantsUpdate(id, [demoter], "demote"); // عقوبة
          await gintoki.groupParticipantsUpdate(id, [demotedUser], "promote"); // إعادة المشرف
          const msg = taqtaqaMessage(demoter, [demotedUser]);
          await gintoki.sendMessage(id, { text: msg.text, mentions: msg.mentions });
        } catch (err) {
          console.error('[antiDemote] خطأ أثناء تطبيق العقوبة أو إعادة المشرف:', err);
        }
        delete demoteTracker[id][demoter];
      } else {
        demoteTracker[id][demoter] = { time: now, demotedList: [demotedUser] };
        setTimeout(() => {
          if (demoteTracker[id] && demoteTracker[id][demoter]) {
            delete demoteTracker[id][demoter];
          }
        }, 60 * 1000);
      }
    } catch (e) {
      console.error('[antiDemote.onGroupUpdate] خطأ غير متوقع:', e);
    }
  }
};