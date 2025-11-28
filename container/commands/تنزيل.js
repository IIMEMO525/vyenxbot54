// const { prepareWAMessageMedia } = require('baileys-pro'); 
const axios = require('axios'); // ضرورية لإنشاء stream وتقليل استهلاك الذاكرة

module.exports = {
  // 1. تغيير اسم الأمر إلى 'تنزيل'
  name: 'تنزيل',
  aliases: ['apk', 'بحث_تطبيق', 'ملف', 'تحميل'],
  category: 'البحث',

  execute: async ({ gintoki, m, text, gintokireply, usedPrefix: prefix, commandNam: command, settings }) => {
    const query = text?.trim();
    if (!query) {
      // رسالة توجيهية عند عدم إدخال الاستعلام
      return gintokireply(
        `⊱⊹•─๋︩︪╾─•┈⧽ 🀄 ⧼┈•─╼─๋︩︪•⊹⊰
> ❗ *يرجى كتابة اسم التطبيق الذي تريد البحث عنه!*
> 🌸 مثال:
> ➤  ${prefix + command} Free Fire
> ➤  ${prefix + command} WhatsApp
⊱⊹•─๋︩︪╾─•┈⧽ 🀄 ⧼┈•─╼─๋︩︪•⊹⊰`
      );
    }

    // إرسال رد فعل للبحث
    await gintoki.sendMessage(m.chat, { react: { text: '🔍', key: m.key } });

    try {
      // 1. جلب بيانات التطبيق من API
      const apiUrl = `https://api-streamline.vercel.app/dlapk?search=${encodeURIComponent(query)}`;
      const res = await fetch(apiUrl);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();

      if (!data || !data.id) {
          await gintoki.sendMessage(m.chat, { react: { text: '❌', key: m.key } });
          return gintokireply('❌ لم يتم العثور على التطبيق 😔');
      }

      const { name, file, icon } = data;
      const size = file.size ? (file.size / 1024 / 1024).toFixed(2) + " MB" : "غير متوفر";
      const appUrl = file.path || file.path_alt;

      if (!appUrl) {
           await gintoki.sendMessage(m.chat, { react: { text: '❌', key: m.key } });
           return gintokireply('⚠️ لا يتوفر رابط تحميل مباشر لهذا التطبيق حاليًا.');
      }

      // 2. إرسال معلومات التطبيق وصورته
      const caption = `╭───〔📦 *نتائج البحث عن: ${query}* 〕───╮
📱 *الاسم:* ${name}
💾 *الحجم:* ${size}
🔗 *رابط التحميل المباشر:* ${appUrl}
╰────────────────────╯

*⚡ جاري إرسال الملف كمستند عبر التدفق (Streaming). نأمل أن يتم بنجاح رغم قيود الذاكرة.*`;

      await gintoki.sendMessage(m.chat, {
          image: { url: icon },
          caption: caption
      }, { quoted: m });


      // 3. محاولة إرسال الملف باستخدام stream (للتعامل مع الملفات الكبيرة بفعالية)
      let fileStream;
      
      try {
          // استخدام axios للحصول على stream (الدفق) لتقليل استهلاك الذاكرة قدر الإمكان
          const fileStreamResponse = await axios.get(appUrl, { 
              responseType: 'stream',
              // مهلة عالية (دقيقتان) للسماح بالوقت الكافي لرفع الملفات الكبيرة
              timeout: 120000 
          });
          fileStream = fileStreamResponse.data;

          // إرسال الملف باستخدام stream
          await gintoki.sendMessage(m.chat, {
            document: { stream: fileStream }, 
            mimetype: 'application/vnd.android.package-archive',
            fileName: `${name.replace(/\s/g, '_')}.apk`,
            caption: `✅ تم إرسال ملف *${name}* (حجم: ${size}) بنجاح.`,
          }, { quoted: m });
          
          // إرسال رد فعل بالنجاح
          await gintoki.sendMessage(m.chat, { react: { text: '✔️', key: m.key } });

      } catch (uploadError) {
          // 💡 هذا الجزء يمنع البوت من الانهيار ويشرح المشكلة للمستخدم
          console.error("⚠️ فشل في إرسال الملف عبر Stream (قد يكون بسبب الذاكرة):", uploadError.message);
          
          // إرسال رد فعل بالفشل
          await gintoki.sendMessage(m.chat, { react: { text: '⚠️', key: m.key } });
          
          // رسالة واضحة توضح الفشل وتوفر الحل البديل
          await gintokireply(`🚨 فشل إرسال الملف *${name}* (حجم: ${size}).
سبب الفشل المحتمل: *نقص في موارد الخادم (الذاكرة)* أو *انتهاء المهلة الزمنية*.
*لتحميل الملف:* يرجى استخدام الرابط المباشر في الرسالة السابقة. هذا هو الحل الوحيد الموثوق للملفات الكبيرة على استضافة محدودة.`);
      } finally {
          // 4. التأكد من إغلاق stream لتحرير الذاكرة
          if (fileStream && typeof fileStream.destroy === 'function') {
              fileStream.destroy();
          }
      }

    } catch (err) {
      console.error("⚠️ خطأ عام أثناء البحث:", err);
      // إرسال رد فعل بالفشل
      await gintoki.sendMessage(m.chat, { react: { text: '🚨', key: m.key } });
      gintokireply('🚨 حدث خطأ أثناء جلب التطبيق أو تحميله. حاول لاحقًا.');
    }
  },

  onMessage: async ({ gintoki, m, rawText: body }) => {
    // ...
  }
};