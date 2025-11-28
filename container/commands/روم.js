const fs = require('fs');
const path = require('path');
const axios = require('axios');

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

// 🔹 قائمة المالكين مباشرة داخل الكود
const owners = [
  '201207219182',
  '212727173699'
];

module.exports = {
  name: 'روم',
  category: 'الإدارة',
  owner: true, // 🔒 للمطور فقط
  description: '💣 يقوم بزرف الجروب مع احترام المالكين (owners)',

  execute: async function ({ gintoki, m, chatId, gintokireply, settings }) {
    try {
      // 🔒 التحقق من صلاحية المستخدم
      const sender = m.sender;
      
      // تحويل ownerNumber إلى نص إذا كان رقم
      const ownerNumberStr = settings.ownerNumber ? settings.ownerNumber.toString() : '';
      const isOwner = ownerNumberStr && sender.includes(ownerNumberStr.replace(/[^0-9]/g, ''));
      
      // التحقق من المالكين المحددين في الكود
      const isHardcodedOwner = owners.some(owner => 
        sender.includes(owner.replace(/[^0-9]/g, ''))
      );

      if (!isOwner && !isHardcodedOwner) {
        await gintoki.sendMessage(chatId, { react: { text: '❌', key: m.key } });
        return gintokireply('❗ هذا الأمر مقصور على المطور والمستخدمين المصرح لهم فقط.');
      }

      if (!chatId.endsWith('@g.us')) {
        return gintokireply('❗ هذا الأمر يعمل فقط داخل المجموعات.');
      }

      const groupMetadata = await gintoki.groupMetadata(chatId);
      const botNumber = gintoki.user.id.split(':')[0] + '@s.whatsapp.net';
      
      // 🔹 الحصول على المالكين من القائمة الثابتة والإعدادات
      const ownerNumbers = owners.map(o => o.replace(/[^0-9]/g, '') + '@s.whatsapp.net');
      
      // 🔹 إضافة المالك من الإعدادات إذا موجود
      if (settings.ownerNumber) {
        const settingsOwner = settings.ownerNumber.toString().replace(/[^0-9]/g, '') + '@s.whatsapp.net';
        if (!ownerNumbers.includes(settingsOwner)) {
          ownerNumbers.push(settingsOwner);
        }
      }

      // ⚡ بدء التنفيذ السريع
      await gintoki.sendMessage(chatId, { react: { text: '🎥', key: m.key } });
      
      // ⏱️ تنفيذ جميع العمليات في وقت واحد تقريباً
      const promises = [];

      // 1. 🔒 قفل المجموعة فوراً
      promises.push(
        gintoki.groupSettingUpdate(chatId, 'announcement').catch(() => {})
      );

      // 2. 🔽 نزع الإشراف من الجميع (غير المالكين والبوت)
      const membersToDemote = groupMetadata.participants
        .filter(p => p.id !== botNumber && !ownerNumbers.includes(p.id))
        .map(p => p.id);
      
      if (membersToDemote.length > 0) {
        // تقسيم إلى مجموعات صغيرة للسرعة
        const chunks = [];
        for (let i = 0; i < membersToDemote.length; i += 10) {
          chunks.push(membersToDemote.slice(i, i + 10));
        }
        
        chunks.forEach(chunk => {
          promises.push(
            gintoki.groupParticipantsUpdate(chatId, chunk, 'demote').catch(() => {})
          );
        });
      }

      // 3. 🛡️ إعطاء أدمن للمالكين
      const ownersNotAdmin = groupMetadata.participants
        .filter(p => ownerNumbers.includes(p.id) && !p.admin)
        .map(p => p.id);
      
      if (ownersNotAdmin.length > 0) {
        promises.push(
          gintoki.groupParticipantsUpdate(chatId, ownersNotAdmin, 'promote').catch(() => {})
        );
      }

      // 4. ✏️ تغيير اسم الجروب فوراً
      promises.push(
        gintoki.groupUpdateSubject(chatId, '•°•✯•𝔸.𝕥.𝕜•✯•°•🧭✨').catch(() => {})
      );

      // 5. 📝 تغيير وصف الجروب
      promises.push(
        gintoki.groupUpdateDescription(chatId, 'Follow this link to join my WhatsApp group: https://chat.whatsapp.com/LOqQsxrzavVEAKqH5oJM2N?mode=wwt').catch(() => {})
      );

      // 6. 🖼️ تغيير صورة الجروب
      promises.push(
        (async () => {
          try {
            const imageURL = 'https://files.catbox.moe/d16tii.jpeg';
            const res = await axios.get(imageURL, { responseType: 'arraybuffer', timeout: 5000 });
            const imageBuffer = Buffer.from(res.data, 'binary');
            await gintoki.updateProfilePicture(chatId, imageBuffer);
          } catch (err) {
            console.error('❌ فشل في تغيير صورة الجروب:', err.message);
          }
        })()
      );

      // ⚡ تنفيذ جميع العمليات بشكل متوازي
      await Promise.all(promises);
      
      // ⏱️ انتظار قصير جداً
      await sleep(500);

      // 7. 💬 إرسال رسالة المنشن
      const allMentions = groupMetadata.participants.map(p => p.id);
      await gintoki.sendMessage(chatId, { 
        text: 'يامي عمكم Follow this link to join my WhatsApp group: https://chat.whatsapp.com/LOqQsxrzavVEAKqH5oJM2N?mode=wwt', 
        mentions: allMentions 
      });

      // 8. 🔊 إرسال الصوت (إذا كان مفعل)
      if (settings?.audio?.status === "on" && settings.audio.file) {
        const audioPath = path.join(process.cwd(), settings.audio.file);
        if (fs.existsSync(audioPath)) {
          try {
            const audioBuffer = fs.readFileSync(audioPath);
            await gintoki.sendMessage(chatId, { 
              audio: audioBuffer, 
              mimetype: 'audio/mp4', 
              ptt: true 
            });
          } catch (err) { 
            console.error('خطأ إرسال الصوت:', err); 
          }
        }
      }

      // 9. 🟢 إرسال الملصق
      const stickerPath = path.join(process.cwd(), 'Temp', 'final-sticker.webp');
      if (fs.existsSync(stickerPath)) {
        try {
          const stickerBuffer = fs.readFileSync(stickerPath);
          await gintoki.sendMessage(chatId, { sticker: stickerBuffer });
        } catch (err) { 
          console.error('خطأ إرسال الملصق:', err); 
        }
      }

      // ✅ تأكيد الانتهاء
      await gintoki.sendMessage(chatId, { react: { text: '✅', key: m.key } });

    } catch (err) {
      console.error('❌ خطأ أثناء تنفيذ الزرف:', err);
      await gintoki.sendMessage(chatId, { react: { text: '❌', key: m.key } });
      return gintokireply(`⚠️ حدث خطأ أثناء تنفيذ الزرف:\n${err.message || err}`);
    }
  }
};