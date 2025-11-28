const fs = require("fs");

// دالة تأخير بسيطة
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

module.exports = {
  name: "اقبل",
  aliases: ["قبول", "approve"],
  category: "المجموعة",
  desc: "✅ قبول طلبات الانضمام للمجموعة",
  
  execute: async function ({ gintoki, m, chatId, args, isGroup, isAdmin, isBotAdmin, participants, gintokireply, isOwner }) {

    // 🧠 فحص وضع التطوير
    const devData = JSON.parse(fs.readFileSync("./data/devmode.json"));
    if (devData.active && !isOwner) {
      return gintokireply("⚙️ البوت حالياً في *وضع التطوير*، الأوامر متاحة فقط للمالك 👑");
    }

    // ✅ تحقق أن الأمر داخل مجموعة
    if (!isGroup) return gintokireply("❌ هذا الأمر يعمل فقط داخل المجموعات.");

    // ✅ تحقق أن البوت أدمن
    if (!isBotAdmin) return gintokireply("⚠️ يجب أن أكون أدمن لقبول الطلبات.");

    // ✅ تحقق أن المستخدم أدمن
    if (!isAdmin) return gintokireply("🚫 فقط الأدمن يمكنه استخدام هذا الأمر.");

    try {
      // 📋 جلب قائمة طلبات الانضمام
      let joinRequestList = await gintoki.groupRequestParticipantsList(chatId);

      if (!joinRequestList || joinRequestList.length === 0) {
        await gintoki.sendMessage(chatId, { react: { text: "📭", key: m.key } });
        return gintokireply("📭 لا توجد طلبات انضمام حالياً.");
      }

      // ⚡ حد أقصى 200 فقط
      joinRequestList = joinRequestList.slice(0, 200);

      // 🔄 إرسال رد بالبداية
      await gintoki.sendMessage(chatId, { react: { text: "⏳", key: m.key } });
      
      const processingMsg = await gintokireply(`🔄 جاري معالجة ${joinRequestList.length} طلب...`);

      // ✅ قبول الطلبات واحدة تلو الأخرى
      let successCount = 0;
      let failCount = 0;

      for (const request of joinRequestList) {
        try {
          await gintoki.groupRequestParticipantsUpdate(chatId, [request.jid], "approve");
          successCount++;
          await sleep(150); // تأخير 150 ملي ثانية بين كل طلب لتفادي الحظر
        } catch (error) {
          console.error(`فشل في قبول ${request.jid}:`, error);
          failCount++;
        }
      }

      // 🎉 رسالة النتيجة النهائية
      let resultMessage = `✅ *تم الانتهاء*\n\n`;
      resultMessage += `✓ تم القبول: ${successCount}\n`;
      if (failCount > 0) {
        resultMessage += `✗ فشل في: ${failCount}\n`;
      }
      resultMessage += `\n*منوࢪين 🤍*`;

      // ❌ حذف رسالة المعالجة
      try {
        await gintoki.sendMessage(chatId, { 
          delete: processingMsg.key 
        });
      } catch (e) {}

      // ✅ إرسال النتيجة النهائية
      await gintoki.sendMessage(chatId, { react: { text: "✅", key: m.key } });
      
      return gintokireply(resultMessage);

    } catch (error) {
      console.error("خطأ في أمر الاقبل:", error);
      await gintoki.sendMessage(chatId, { react: { text: "❌", key: m.key } });
      return gintokireply("❌ حصل خطأ أثناء قبول الطلبات. تأكد أن البوت أدمن.");
    }
  }
};