const fs = require('fs');

// بيانات الإعدادات
const pornSettingsPath = './data/porn-detection.json';
const userWarnings = {}; // تحذيرات المستخدمين

// تأكد من وجود ملف الإعدادات
if (!fs.existsSync(pornSettingsPath)) {
  fs.mkdirSync('./data', { recursive: true });
  fs.writeFileSync(pornSettingsPath, JSON.stringify({}, null, 2));
}

// قائمة الكلمات الممنوعة
const BANNED_KEYWORDS = [
  // كلمات عربية
  'سكس', 'نيك', 'شرموطة', 'عاهرة', 'زنا', 'فاحشة', 'إباحية', 'إباحي', 'ممحونة', 
  'مومس', 'قحبة', 'دعارة', 'شهوة', 'جنس', 'اغتصاب', 'زوبر', 'كس', 'طيز', 'بزاز',
  'ثدي', 'صدر', 'مؤخرة', 'مؤخرته', 'مؤخرتها', 'مكوت', 'مكوتها', 'مكوتة', 'فحل',
  'ممحون', 'ممحونه', 'مص', 'لعق', 'جماع', 'جماعه', 'جماعها', 'مني', 'ماء الرجل',
  'سائل المنوي', 'قضيب', 'مهبل', 'شرج', 'دبر', 'لواط', 'سحاق', 'شذوذ',
  'عراة', 'عاري', 'عارية', 'عريان', 'تعرية', 'تعرى', 'تعرت', 'تخلع ملابسها',
  'تخلع ملابسه', 'تخلع ثيابها', 'تخلع ثيابه', 'تتعرى', 'يتعرى',

  // كلمات إنجليزية
  'porn', 'sex', 'nude', 'naked', 'fuck', 'dick', 'cock', 'pussy', 'ass', 'boobs',
  'tits', 'breasts', 'penis', 'vagina', 'anal', 'blowjob', 'handjob', 'orgasm',
  'cum', 'sperm', 'erotic', 'xxx', 'horny', 'sexy', 'bikini', 'lingerie', 'bra',
  'panties', 'underwear', 'thong', 'strip', 'nudity', 'adult', 'nsfw', 'explicit',
  'masturbation', 'masturbate', 'fetish', 'bdsm', 'rape', 'hentai', 'ecchi'
];

module.exports = {
  name: 'اباحي',
  aliases: ['porn', 'nsfw'],
  category: 'الحماية',
  desc: 'نظام كشف وحذف المحتوى الإباحي 🔞 - متاح للجميع',
  owner: false,

  execute: async function (ctx) {
    const { gintoki, m, chatId, gintokireply, isBotAdmin, isGroup, args } = ctx;
    const settings = JSON.parse(fs.readFileSync(pornSettingsPath));
    const isPornDetection = isGroup ? settings[chatId] === true : false;

    if (!isGroup) return gintokireply('❌ هذا الأمر يشتغل فقط داخل الجروبات');
    if (!isBotAdmin) return gintokireply('⚠️ لازم أكون مشرف حتى أقدر أحذف المحتوى الإباحي');

    // إزالة التحقق من صلاحية المشرف - السماح للجميع
    if (args[0] === "اون") {
      if (isPornDetection) return gintokireply('✅ نظام كشف الإباحية شغال بالفعل!');
      settings[chatId] = true;
      fs.writeFileSync(pornSettingsPath, JSON.stringify(settings, null, 2));
      gintokireply('✅ تم تفعيل نظام كشف المحتوى الإباحي بنجاح.');
      gintokireply(`📢 *تنبيه للأعضاء:*
🔞 سيتم حذف أي محتوى إباحي تلقائياً
🚫 بما في ذلك الملصقات المخلة
📵 والصور والفيديوهات غير اللائقة
⚡ النظام سيعمل تلقائياً على جميع الرسائل`);
    }

    else if (args[0] === "اوف") {
      if (!isPornDetection) return gintokireply('⚠️ النظام مبند فعلاً.');
      delete settings[chatId];
      fs.writeFileSync(pornSettingsPath, JSON.stringify(settings, null, 2));
      gintokireply('✅ تم تعطيل نظام كشف المحتوى الإباحي.');
    }

    else if (args[0] === "تحذيرات") {
      // أي عضو يمكنه رؤية التحذيرات
      const warnings = userWarnings[chatId] || {};
      const userWarnCount = warnings[m.sender] || 0;
      
      let warningList = '';
      Object.keys(warnings).forEach(userId => {
        const count = warnings[userId];
        if (count > 0) {
          warningList += `👤 @${userId.split('@')[0]} - ${count} تحذير${count > 1 ? 'ات' : ''}\n`;
        }
      });

      await gintokireply(`⚠️ *إحصائيات التحذيرات*\n\n${warningList || '❌ لا توجد تحذيرات حالياً'}\n\n📝 *تحذيراتك الشخصية:* ${userWarnCount}`, {
        mentions: Object.keys(warnings).map(userId => userId)
      });
    }

    else if (args[0] === "مسح-تحذيرات") {
      // السماح للجميع بمسح تحذيراتهم الشخصية فقط
      if (userWarnings[chatId] && userWarnings[chatId][m.sender]) {
        delete userWarnings[chatId][m.sender];
        await gintokireply('✅ تم مسح تحذيراتك الشخصية بنجاح');
      } else {
        await gintokireply('❌ لا توجد تحذيرات لمسحها');
      }
    }

    else {
      const status = isPornDetection ? 'مفعل' : 'معطل';
      await gintokireply(`🔞 *نظام كشف المحتوى الإباحي: ${status}*

📝 *الأوامر المتاحة للجميع:*
• اباحي اون - تشغيل النظام
• اباحي اوف - تعطيل النظام
• اباحي تحذيرات - عرض التحذيرات
• اباحي مسح-تحذيرات - مسح تحذيراتك الشخصية

⚡ *الميزات:*
• حذف الملصقات الإباحية
• حذف الصور المخلة
• حذف الفيديوهات المخلة
• كشف النصوص الإباحية
• نظام تحذيرات تلقائي
• حذف من جهاز المرسل والجميع

👥 *ملاحظة:* النظام متاح لجميع الأعضاء`);
    }
  },

  onMessage: async (ctx) => {
    const { gintoki, m, chatId, senderId, isBotAdmin, isSenderAdmin, isGroup } = ctx;
    if (!isGroup) return;

    const settings = JSON.parse(fs.readFileSync(pornSettingsPath));
    const isPornDetection = settings[chatId] === true;

    if (!isPornDetection) return;
    if (!isBotAdmin) return;

    const message = m.message;
    if (!message) return;

    let detected = false;
    let reason = '';
    let mediaType = '';

    // كشف النصوص
    if (message.conversation || message.extendedTextMessage) {
      const text = message.conversation || message.extendedTextMessage?.text || '';
      if (containsBannedContent(text)) {
        detected = true;
        reason = 'نص إباحي';
        mediaType = 'text';
      }
    }

    // كشف الملصقات
    if (message.stickerMessage) {
      const sticker = message.stickerMessage;
      // تحقق من وصف الملصق
      const caption = sticker.contextInfo?.quotedMessage?.conversation || '';
      if (containsBannedContent(caption)) {
        detected = true;
        reason = 'ملصق إباحي';
        mediaType = 'sticker';
      }
      
      // كشف بناءً على اسم الحزمة (قد تحتوي على كلمات ممنوعة)
      const packName = sticker.stickerSentMessage?.contextInfo?.stickerPackName || '';
      if (containsBannedContent(packName)) {
        detected = true;
        reason = 'حزمة ملصقات إباحية';
        mediaType = 'sticker';
      }
    }

    // كشف الصور
    if (message.imageMessage) {
      const image = message.imageMessage;
      const caption = image.caption || '';
      if (containsBannedContent(caption)) {
        detected = true;
        reason = 'صورة مخلة';
        mediaType = 'image';
      }
    }

    // كشف الفيديوهات
    if (message.videoMessage) {
      const video = message.videoMessage;
      const caption = video.caption || '';
      if (containsBannedContent(caption)) {
        detected = true;
        reason = 'فيديو مخل';
        mediaType = 'video';
      }
    }

    // إذا تم كشف محتوى إباحي
    if (detected) {
      try {
        // حذف الرسالة الأصلية من الجميع
        await gintoki.sendMessage(chatId, {
          delete: {
            remoteJid: chatId,
            fromMe: false,
            id: m.key.id,
            participant: senderId
          }
        });

        // إرسال رسالة حذف عامة
        const deleteMsg = await gintoki.sendMessage(chatId, {
          text: `🚫 *تم حذف محتوى إباحي*\n\n👤 المستخدم: @${senderId.split('@')[0]}\n📝 السبب: ${reason}\n⚠️ يمنع نشر المحتوى الإباحي في هذه المجموعة`,
          mentions: [senderId]
        });

        // حذف رسالة التحذير بعد 5 ثواني
        setTimeout(async () => {
          try {
            await gintoki.sendMessage(chatId, {
              delete: {
                remoteJid: chatId,
                fromMe: true,
                id: deleteMsg.key.id
              }
            });
          } catch (error) {
            console.error('Error deleting warning message:', error);
          }
        }, 5000);

        // نظام التحذيرات
        if (!userWarnings[chatId]) userWarnings[chatId] = {};
        if (!userWarnings[chatId][senderId]) userWarnings[chatId][senderId] = 0;
        
        userWarnings[chatId][senderId]++;
        
        // إذا تعدى 3 تحذيرات، طرد (فقط إذا لم يكن مشرف)
        if (userWarnings[chatId][senderId] >= 3 && !isSenderAdmin) {
          try {
            await gintoki.groupParticipantsUpdate(chatId, [senderId], "remove");
            await gintoki.sendMessage(chatId, {
              text: `👋 *تم طرد المستخدم*\n\n@${senderId.split('@')[0]} تم طرده بسبب تكرار إرسال محتوى إباحي (3 تحذيرات)`,
              mentions: [senderId]
            });
            
            // مسح تحذيراته
            delete userWarnings[chatId][senderId];
          } catch (error) {
            console.error('Error kicking user:', error);
          }
        }

        console.log(`🚫 Deleted porn content from ${senderId} in ${chatId}. Reason: ${reason}`);

      } catch (error) {
        console.error('Error handling porn content:', error);
      }
    }
  }
};

// دالة للتحقق من المحتوى الممنوع
function containsBannedContent(text) {
  if (!text) return false;
  
  const normalizedText = text.toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\w\s\u0600-\u06FF]/gi, '');
  
  return BANNED_KEYWORDS.some(keyword => 
    normalizedText.includes(keyword.toLowerCase())
  );
}

// دالة لمسح تحذيرات المستخدم (اختيارية)
function clearUserWarnings(chatId, userId) {
  if (userWarnings[chatId] && userWarnings[chatId][userId]) {
    delete userWarnings[chatId][userId];
  }
}