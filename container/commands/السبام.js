// commands/antispam.js
const fs = require('fs');
const path = require('path');

// --- ⚙️ الإعدادات العامة والمؤقتة ---
const dataDir = './data';
const spamPath = path.join(dataDir, 'antispam.json'); // ملف إعدادات التشغيل/الإيقاف
const spamTracker = {}; // لتتبع السبام المؤقت في الذاكرة

// مستويات تصعيد الحظر المؤقت (بالملي ثانية)
const MUTE_DURATIONS = [
    5000,           // 5 ثواني
    30 * 60 * 1000, // 30 دقيقة
    2 * 60 * 60 * 1000, // 2 ساعة
    7 * 60 * 60 * 1000, // 7 ساعات
    24 * 60 * 60 * 1000 // 1 يوم (ويثبت هنا)
];

// 🛡️ دالة آمنة لتهيئة الملفات (لن تسبب انهيار البوت)
function safeInit() {
    try {
        if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
        if (!fs.existsSync(spamPath)) fs.writeFileSync(spamPath, JSON.stringify({}));
    } catch (e) {
        console.error('🔥 خطأ فادح في تهيئة ملفات السبام (تم تخطيه):', e.message);
    }
}
safeInit();

// دالة آمنة لقراءة البيانات
function getSafeData(filePath) {
    try {
        const data = fs.readFileSync(filePath);
        const parsed = JSON.parse(data);
        return typeof parsed === 'object' && parsed !== null ? parsed : {};
    } catch (e) {
        console.error(`❌ فشل قراءة البيانات من ${filePath} (تم تخطيه).`);
        return {}; 
    }
}

// دالة آمنة لحفظ البيانات
function saveSafeData(filePath, data) {
    try {
        fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
        return true;
    } catch (e) {
        console.error(`❌ فشل حفظ البيانات لـ ${filePath} (تم تخطيه):`, e.message);
        return false; 
    }
}

module.exports = {
  name: 'السبام',
  aliases: ['antispam', 'مكافحة_السبام'],
  category: 'الحماية',
  desc: '🚫 نظام لمنع الإزعاج (السبام) داخل الجروب، مع تصعيد في مدة التجميد.',
  admin: true,

  execute: async function (ctx) {
    const { gintoki, chatId, gintokireply, isGroup, args, usedPrefix: prefix, commandName: command, mentionedJidList } = ctx;
    if (!gintoki || !gintokireply) return; 

    // 🛡️ صمام أمان عام
    try {
        if (!isGroup) return await gintokireply('❌ هذا الأمر يشتغل فقط داخل الجروبات').catch(()=>{});

        const spamData = getSafeData(spamPath);
        const action = args[0] ? args[0].toLowerCase() : null;
        const isAntiSpam = spamData[chatId] === true;

        // --- 1. تشغيل النظام (.السبام اون) ---
        if (action === "اون") {
            if (isAntiSpam) return await gintokireply('✅ نظام مانع السبام شغال بالفعل!').catch(()=>{});
            spamData[chatId] = true;
            saveSafeData(spamPath, spamData);
            await gintokireply('✅ تم تفعيل نظام مانع السبام بنجاح.').catch(()=>{});
            return await gintokireply(`📢 *تنبيه:* إرسال رسائل بسرعة مفرطة سيؤدي إلى تجميد متصاعد: (30 دقيقة ➞ 2 ساعة ➞ 7 ساعات ➞ يوم)`).catch(()=>{});
        } 
        
        // --- 2. إيقاف النظام (.السبام اوف) ---
        else if (action === "اوف") {
            if (!isAntiSpam) return await gintokireply('⚠️ النظام متوقف بالفعل.').catch(()=>{});
            delete spamData[chatId];
            saveSafeData(spamPath, spamData);
            return await gintokireply('✅ تم تعطيل نظام مانع السبام.').catch(()=>{});
        }

        // --- 3. عرض الحالة (.السبام عرض) ---
        else if (action === "عرض" || action === "status") {
            const status = isAntiSpam ? '✅ *شغال*' : '❌ *متوقف*';
            return await gintokireply(`⚙️ حالة نظام مكافحة السبام في هذا الجروب هي: ${status}`).catch(()=>{});
        }
        
        // --- 4. مسامحة عضو / تصفير المستوى (.السبام مسامح @) ---
        else if (action === 'مسامح' || action === 'forgive') {
            const targetJid = mentionedJidList[0];
            if (!targetJid) return await gintokireply(`⚠️ *الاستخدام:*\n${prefix + command} مسامح @العضو (لتصفير مستوى التجميد لديه).`).catch(()=>{});

            // تصفير بيانات التتبع للعضو في الذاكرة
            if (spamTracker[chatId] && spamTracker[chatId][targetJid]) {
                spamTracker[chatId][targetJid] = { count: 0, last: 0, level: 0, banned: false };
                return await gintokireply(`✅ تم تصفير عداد السبام ومستوى التجميد المؤقت للعضو *@${targetJid.split('@')[0]}*.`).catch(()=>{});
            } else {
                return await gintokireply(`⚠️ العضو *@${targetJid.split('@')[0]}* لم يسبق له أن أزعج، أو بياناته نظيفة أصلاً.`).catch(()=>{});
            }
        }

        // --- 5. عرض المساعدة ---
        else {
            await gintokireply(`⚙️ *أوامر نظام مكافحة السبام:*\n\n`
            + `*${prefix + command} اون*\n`
            + `   ➜ لتشغيل نظام الحظر التلقائي المتصاعد.\n\n`
            + `*${prefix + command} اوف*\n`
            + `   ➜ لإيقاف نظام الحظر التلقائي.\n\n`
            + `*${prefix + command} عرض*\n`
            + `   ➜ لمعرفة حالة النظام (شغال/متوقف).\n\n`
            + `*${prefix + command} مسامح @العضو*\n`
            + `   ➜ لتصفير عداد ومستوى السبام لعضو معين.`).catch(()=>{});
        }
    } catch (err) {
        console.error('🔥 خطأ عام في أمر السبام (تم تخطيه):', err?.message || err);
        try {
            await gintokireply('⚠️ حدث خطأ داخلي أثناء معالجة الأمر، لكن البوت سيبقى شغّالاً.').catch(()=>{});
        } catch {}
    }
  },

  onMessage: async (sak) => {
    const { gintoki, m, chatId, senderId, isGroup } = sak;
    if (!gintoki || !m || !chatId || !senderId || !isGroup) return; 

    // 🛡️ صمام أمان حول onMessage بالكامل
    try {
        const spamData = getSafeData(spamPath);
        const isAntiSpam = spamData[chatId] === true;
        
        if (!isAntiSpam) return;

        // 1. إعداد التخزين المؤقت للسبام التلقائي
        if (!spamTracker[chatId]) spamTracker[chatId] = {};
        if (!spamTracker[chatId][senderId]) spamTracker[chatId][senderId] = { count: 0, last: 0, level: 0, banned: false };

        const tracker = spamTracker[chatId][senderId];
        const now = Date.now();
        const diff = now - tracker.last;
        
        // إذا كان العضو في فترة التجميد المؤقت، يمنع رسالته
        if (tracker.banned) {
            try { await gintoki.sendMessage(chatId, { delete: m.key }); } catch (e) {
                console.warn('⚠️ فشل حذف الرسالة (مجمّد مؤقتًا).');
            }
            return;
        }

        // --- 2. منطق كشف السبام والتصعيد ---
        // إذا أرسل خلال أقل من 5 ثواني
        if (diff < 5000) {
            tracker.count++;

            if (tracker.count >= 5) {
                tracker.count = 0;
                
                // تحديد مدة التجميد من قائمة التصعيد
                const muteLevel = tracker.level < MUTE_DURATIONS.length ? tracker.level : MUTE_DURATIONS.length - 1;
                const muteDuration = MUTE_DURATIONS[muteLevel];
                const nextLevel = muteLevel + 1;
                
                // إرسال رسالة التجميد
                await gintoki.sendMessage(chatId, {
                    text: `🚫 *@${senderId.split('@')[0]}* تم تجميدك مؤقتًا (المستوى ${muteLevel + 1}) بسبب الإزعاج (سبام)!`,
                    mentions: [senderId]
                }).catch(()=>{});

                tracker.banned = true;
                tracker.level = nextLevel; // تصعيد المستوى للمرة القادمة

                // تفعيل التجميد لمدة محددة
                setTimeout(() => {
                    if (spamTracker[chatId] && spamTracker[chatId][senderId] && spamTracker[chatId][senderId].banned) {
                        spamTracker[chatId][senderId].banned = false;
                        gintoki.sendMessage(chatId, {
                            text: `✅ *@${senderId.split('@')[0]}* انتهت فترة التجميد المؤقت.`,
                            mentions: [senderId]
                        }).catch(()=>{});
                    }
                }, muteDuration);
            }
        } else {
            // تصفير العداد إذا مر وقت كافٍ
            tracker.count = 0;
        }

        tracker.last = now;

    } catch (err) {
        // صمام الأمان النهائي لتجنب انهيار البوت بسبب onMessage
        console.error('🔥 خطأ غير متوقع في onMessage لـ السبام (تم تخطيه):', err?.message || err);
    }
  }
};