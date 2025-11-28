const IMAGE_URL = "https://files.catbox.moe/cuqc9o.jpg"; // يمكن تغيير الصورة إلى صورة مناسبة

module.exports = {
  // اسم الأمر الأساسي بالعربية (سيُستخدم مثل: .جهز)
  name: 'جهز',
  // أوامر بديلة يمكن استخدامها أيضًا
  aliases: ['فحص_هاردوير', 'hwinfo', 'hwprobe'],
  // تصنيف الأمر
  category: 'معلومات',
  // وصف مختصر للأمر
  desc: '🖥️ عرض ملخص إصدار HW PROBE 1.6، أداة فحص معلومات الأجهزة.',

  /**
   * دالة التنفيذ الرئيسية للأمر
   * @param {object} params - معلمات الأمر
   * @param {object} params.gintoki - كائن البوت (عميل الواتساب)
   * @param {string} params.chatId - معرف الدردشة
   * @param {object} params.m - كائن الرسالة المستلمة
   */
  execute: async function ({ gintoki, chatId, m }) {
    try {

      const summary = `
      🌟 **HW PROBE 1.6: ملخص الإصدار** (21 سبتمبر 2021) 🌟
      ---
      
      هذه الأداة متخصصة في جمع معلومات تفصيلية عن الأجهزة المادية وأنظمة التشغيل (Linux/BSD).
      
      ### 🆕 أبرز الميزات الجديدة:
      * ✅ دعم مُثبَّت ومُحسَّن لجميع أنظمة **BSD** تقريباً.
      * ✅ توفير ميزة **LHWM** (Linux/BSD Hardware Monitoring) للعامة.
      * ✅ دعم فحص مصفوفات **HP Smart Array**.
      * ✅ التعرف على توزيعات لينكس مختلفة مثل **Kubuntu, Xubuntu, Lubuntu, Unity**.
      * ✅ تحسين تزيين وإخفاء البيانات الحساسة (Anonymization) في السجلات.
      
      ### 🔧 أبرز الإصلاحات:
      * ✅ إصلاحات نهائية لميزة LHWM.
      * ✅ إصلاح تحديد **طراز المعالج** و**إصدار نظام التشغيل**.
      * ✅ تحسين تحديد **محركات الأقراص والبطاريات** و**بطاقات الشبكة**.
      
      *هذا الأمر يعرض ملخصًا عن الأداة ولا يقوم بفحص جهازك المتصل بالواتساب.*
      `;

      // إرسال الرسالة مع الصورة
      await gintoki.sendMessage(chatId, {
        image: { url: IMAGE_URL },
        caption: summary.trim()
      }, { quoted: m });

    } catch (err) {
      console.error('خطأ في أمر .جهز:', err);
      await gintoki.sendMessage(chatId, { text: `❌ حدث خطأ أثناء عرض ملخص HW Probe:\n${err.message}` }, { quoted: m });
    }
  }
};