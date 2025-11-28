module.exports = {
  // 🔄 تم تغيير اسم الأمر الأساسي إلى "ترتيب"
  name: "ترتيب",
  aliases: ["restart", "إعادة_تشغيل", "fix_bot"],
  category: "الإدارة", // أمر إداري

  execute: async ({ gintoki, m, gintokireply, usedPrefix: prefix, commandNam: command }) => {
    
    // ⚠️ ملاحظة: لضمان الأمان، يفضل إضافة منطق للتحقق من أن المُستخدم هو مالك البوت.
    
    try {
        await gintoki.sendMessage(m.chat, { react: { text: "🔄", key: m.key } });
        
        // إرسال رسالة تأكيد قبل الإغلاق
        await gintokireply("✅ *جارٍ ترتيب وتحديث البوت...*\n\nيرجى الانتظار لإعادة التشغيل.");

        // 💡 الأمر الأساسي: يغلق العملية بوضع فشل (exit code 1)
        // هذا يجبر مدير العمليات في منصة Katabump على إعادة تشغيل السكريبت.
        process.exit(1);

    } catch (err) {
      console.error("🚨 خطأ أثناء محاولة ترتيب/إعادة تشغيل البوت:", err.message);
      // في حالة فشل عملية الإغلاق، نرسل رسالة خطأ
      gintokireply("🚨 فشلت عملية إعادة التشغيل البرمجية. قد تحتاج إلى إعادة تشغيل البوت يدوياً.");
    }
  },
};