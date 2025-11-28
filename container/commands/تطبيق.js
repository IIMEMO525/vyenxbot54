const { prepareWAMessageMedia } = require('baileys-pro'); // قد لا تحتاج لهذه الأداة إذا كنت لا تستخدم الرسائل التفاعلية/الـ viewOnce

module.exports = {
  name: 'تطبيق',
  aliases: ['apk', 'بحث_تطبيق'],
  category: 'البحث',

  execute: async ({ gintoki, m, text, gintokireply, usedPrefix: prefix, commandNam: command, settings }) => {
    const query = text?.trim();
    if (!query) {
      return gintokireply(
        `⊱⊹•─๋︩︪╾─•┈⧽ 🀄 ⧼┈•─╼─๋︩︪•⊹⊰
> ❗ *يرجى كتابة اسم التطبيق الذي تريد البحث عنه!*
> 🌸 مثال:
> ➤  ${prefix + command} Free Fire
> ➤  ${prefix + command} WhatsApp
⊱⊹•─๋︩︪╾─•┈⧽ 🀄 ⧼┈•─╼─๋︩︪•⊹⊰`
      );
    }

    try {
      // إرسال رد فعل للبحث
      await gintoki.sendMessage(m.chat, { react: { text: '🔍', key: m.key } });

      const apiUrl = `https://api-streamline.vercel.app/dlapk?search=${encodeURIComponent(query)}`;
      const res = await fetch(apiUrl);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();

      if (!data || !data.id) {
          // إرسال رد فعل بالفشل
          await gintoki.sendMessage(m.chat, { react: { text: '❌', key: m.key } });
          return gintokireply('❌ لم يتم العثور على التطبيق 😔');
      }

      const { name, file, icon } = data;
      // حساب الحجم مع التأكد من وجوده
      const size = file.size ? (file.size / 1024 / 1024).toFixed(2) + " MB" : "غير متوفر";
      const appUrl = file.path || file.path_alt;

      // التأكد من وجود رابط تحميل قبل المتابعة
      if (!appUrl) {
           await gintoki.sendMessage(m.chat, { react: { text: '❌', key: m.key } });
           return gintokireply('⚠️ لا يتوفر رابط تحميل مباشر لهذا التطبيق حاليًا.');
      }

      // 1. إرسال معلومات التطبيق وصورته (اختياريًا)
      const caption = `╭───〔📦 *نتائج البحث عن: ${query}* 〕───╮
📱 *الاسم:* ${name}
💾 *الحجم:* ${size}
🔗 *رابط التحميل المباشر:* ${appUrl}
╰────────────────────╯

*⚠️ جاري إرسال ملف التطبيق (APK)... قد يستغرق الأمر بعض الوقت حسب حجمه.*`;

      // إرسال صورة التطبيق مع معلوماته
      await gintoki.sendMessage(m.chat, {
          image: { url: icon },
          caption: caption
      }, { quoted: m });


      // 2. إرسال ملف التطبيق مباشرةً في الدردشة
      // ملاحظة: يتم تسمية الملف باسم التطبيق ليكون أوضح للمستخدم
      await gintoki.sendMessage(m.chat, {
        document: { url: appUrl },
        mimetype: 'application/vnd.android.package-archive',
        fileName: `${name.replace(/\s/g, '_')}.apk`, // استبدال المسافات بشرطات سفلية
        caption: `✅ تم تحميل وإرسال ملف *${name}* بنجاح.`,
      }, { quoted: m });

      // إرسال رد فعل بالنجاح
      await gintoki.sendMessage(m.chat, { react: { text: '✔️', key: m.key } });

    } catch (err) {
      console.error("⚠️ خطأ أثناء البحث:", err);
      // إرسال رد فعل بالفشل
      await gintoki.sendMessage(m.chat, { react: { text: '🚨', key: m.key } });
      gintokireply('🚨 حدث خطأ أثناء جلب التطبيق أو تحميله. حاول لاحقًا.');
    }
  },

  // تم حذف دالة onMessage لأنه لا نحتاج لـ 'تحميل_خاص'
  onMessage: async ({ gintoki, m, rawText: body }) => {
    // يمكن تركها فارغة أو حذفها إذا لم تكن ضرورية لأي وظيفة أخرى
  }
};