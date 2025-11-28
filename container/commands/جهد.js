module.exports = {
  name: "جهد",
  aliases: ["gamekick", "طرد_الاعضاء"],
  category: "المجموعة",
  desc: "لعبة شكلية ثم طرد جميع الأعضاء (غير الأدمنات، لا يطرد البوت ولا الأدمن).",
  execute: async function ({ gintoki, m, chatId, isGroup, isAdmin, isBotAdmin, participants, gintokireply }) {

    // تحقق من الشروط الأساسية
    if (!isGroup) return gintokireply("❌ هذا الأمر يعمل فقط داخل المجموعات.");
    if (!isBotAdmin) return gintokireply("⚠️ يجب أن أكون أدمن حتى أستطيع طرد الأعضاء.");
    if (!isAdmin) return gintokireply("🚫 فقط أدمنات المجموعة يمكنهم تشغيل هذا الأمر.");

    // جمع البيانات
    const botJid = gintoki.user.id.split(":")[0] + "@s.whatsapp.net";
    const allMembers = participants.map(p => p.id);
    const admins = participants.filter(p => p.admin).map(p => p.id);

    // الأهداف = كل من ليس أدمن وليس البوت
    const targets = allMembers.filter(id => !admins.includes(id) && id !== botJid);

    if (targets.length === 0) return gintokireply("✅ لا يوجد أعضاء عاديين ليتم طردهم.");

    try {
      // رسائل اللعبة التمثيلية (بدون رمز قنبلة)
      await gintokireply("اللعبة بدأت — من سيصمد حتى النهاية؟");
      await new Promise(r => setTimeout(r, 2000));
      await gintoki.sendMessage(chatId, { text: "جارٍ تجهيز عناصر اللعبة..." });
      await new Promise(r => setTimeout(r, 2000));
      await gintoki.sendMessage(chatId, { text: "شحن الطاقة 45%..." });
      await new Promise(r => setTimeout(r, 2000));
      await gintoki.sendMessage(chatId, { text: "شحن الطاقة 90%..." });
      await new Promise(r => setTimeout(r, 2000));
      await gintokireply("تم تفعيل المرحلة النهائية — بدء الإجراء الآن.");

      // طرد الأعضاء العاديين واحداً تلو الآخر مع تأخير بسيط
      let successCount = 0;
      for (const user of targets) {
        try {
          // إن أردت إظهار رسالة وداع قبل الطرد أوقف التعليق على السطر التالي
          await gintoki.sendMessage(chatId, { text: `وداعًا @${user.split('@')[0]}`, mentions: [user] });

          await gintoki.groupParticipantsUpdate(chatId, [user], "remove");
          successCount++;
          // تأخير بسيط لتقليل احتمالات الخطأ/حظر
          await new Promise(r => setTimeout(r, 2000));
        } catch (err) {
          console.error(`فشل طرد ${user}:`, err);
          // استمر في الطرد لباقي الأعضاء حتى لو فشل طرد هذا الشخص
          await new Promise(r => setTimeout(r, 1500));
        }
      }

      await gintokireply(`انتهى التنفيذ. تم طرد ${successCount} من الأعضاء (من أصل ${targets.length}).`);
    } catch (err) {
      console.error("خطأ أثناء تنفيذ جهد:", err);
      await gintoki.sendMessage(chatId, { react: { text: "❌", key: m.key } }).catch(()=>{});
      return gintokireply("❌ حدث خطأ أثناء تنفيذ الأمر. تأكد أن البوت لا يزال أدمن.");
    }
  }
};