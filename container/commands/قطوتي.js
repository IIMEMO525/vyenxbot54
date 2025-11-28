module.exports = {
  name: "قطوتي",
  category: "المطور",
  owner: true, // ⬅️ هذا السطر يجعله للمطور فقط
  desc: "تحدي قول مياو وإلا طرد - للمطور فقط",

  execute: async ({ gintoki, chatId, m, args, settings }) => {
    try {
      // التحقق من أن المرسل هو المطور
      const sender = m.sender;
      const ownerJid = settings.ownerJid || settings.owner; // جلب معرف المطور من الإعدادات
      
      if (sender !== ownerJid) {
        return gintoki.sendMessage(chatId, { 
          text: "❌ هذا الأمر للمطور فقط!" 
        });
      }

      if (!m.isGroup)
        return gintoki.sendMessage(chatId, { text: "❌ فقط للجروبات." });

      // لازم منشن
      let target = m.mentionedJid?.[0];
      if (!target)
        return gintoki.sendMessage(chatId, { text: "❗ استخدم الأمر هكذا:\n\n.قطوتي @شخص" });

      // تأكد أن الـJID كامل
      if (!target.includes("@")) target = target + "@s.whatsapp.net";

      let time = 10;
      let escaped = false;

      // رسالة البداية (نحفظ المفتاح للـ edit)
      let sent = await gintoki.sendMessage(chatId, {
        text: `🐱 @${target.split("@")[0]}\nعندك *${time} ثانية* تقول "مياو" ولا رح تنطرد!`,
        mentions: [target]
      });

      // مستمع الرسائل (نسميه عشان نقدر نشيله)
      const onUp = async (up) => {
        try {
          const msg = up.messages?.[0];
          if (!msg) return;
          if (msg.key.remoteJid !== chatId) return;

          const sender = msg.key.participant || msg.key.remoteJid;
          if (sender !== target) return;

          const text = msg.message?.conversation || msg.message?.extendedTextMessage?.text;
          if (!text) return;

          if (text.trim() === "مياو") {
            escaped = true;

            await gintoki.sendMessage(chatId, {
              text: `😺✨ @${target.split("@")[0]} قال "مياو" ونجا!`,
              mentions: [target]
            });

            // إلغاء الاستماع
            try { gintoki.ev.off("messages.upsert", onUp); } catch (e) {}
          }
        } catch (e) {
          console.log("قطوتي listener error:", e);
        }
      };

      // تفعيل الاستماع
      gintoki.ev.on("messages.upsert", onUp);

      // العداد
      let timer = setInterval(async () => {
        try {
          if (escaped) {
            clearInterval(timer);
            return;
          }

          time--;

          // محاولة تعديل نفس الرسالة — قد لا تعمل في بعض النسخ، لكن نجرب
          try {
            await gintoki.sendMessage(chatId, {
              text: `🐱 @${target.split("@")[0]}\nتبقى *${time} ثانية* تقول "مياو"!`,
              edit: sent.key,
              mentions: [target]
            });
          } catch (e) {
            // لو فشل التعديل نكتفي بإرسال رسالة جديدة (لا يسبب مشكلة)
            await gintoki.sendMessage(chatId, {
              text: `🐱 @${target.split("@")[0]}\nتبقى *${time} ثانية* تقول "مياو"!`,
              mentions: [target]
            });
          }

          if (time <= 0) {
            clearInterval(timer);
            try { gintoki.ev.off("messages.upsert", onUp); } catch (e) {}

            // قبل الطرد نتحقق بسرعة إن البوت أدمن
            let canKick = true;
            try {
              const metadata = await gintoki.groupMetadata(chatId).catch(()=>null);
              if (metadata && metadata.participants) {
                // نحاول إيجاد البوت داخل المشاركين (id ممكن يكون gintoki.user?.id أو gintoki.user?.jid)
                const meId = (gintoki.user && (gintoki.user.id || gintoki.user.jid)) ? (gintoki.user.id || gintoki.user.jid) : null;
                if (meId) {
                  const me = metadata.participants.find(p => p.id === meId || p.jid === meId || p.id === (meId.split?.('@') ? meId.split('@')[0] + '@s.whatsapp.net' : meId));
                  // إذا لقينا بيانات وrole ليس admin -> لا يمكن طرد
                  if (me && me.admin === false) canKick = false;
                }
              }
            } catch (e) {
              // إذا فشل الفحص نترك canKick = true ونحاول الطرد (لكن غالبًا سيفشل إذا البوت مو أدمن)
            }

            if (!canKick) {
              return await gintoki.sendMessage(chatId, {
                text: `⚠️ لا أستطيع طرد @${target.split("@")[0]} — رجاءً ارفع البوت أدمن أولاً.`,
                mentions: [target]
              });
            }

            // محاولة الطرد مع التقاط أي خطأ
            try {
              await gintoki.groupParticipantsUpdate(chatId, [target], "remove");
              await gintoki.sendMessage(chatId, {
                text: `🚫🐱 @${target.split("@")[0]} ما قال "مياو" وتم طرده.`,
                mentions: [target]
              });
            } catch (e) {
              console.log("قطوتي kick error:", e);
              await gintoki.sendMessage(chatId, {
                text: `⚠️ حاولت أطلع @${target.split("@")[0]} لكن فشلت — تأكد أن البوت أدمن وصلاحياته كافية.`,
                mentions: [target]
              });
            }
          }
        } catch (e) {
          console.log("قطوتي timer error:", e);
        }
      }, 1000);

    } catch (err) {
      console.log("قطوتي Error:", err);
      try { await gintoki.sendMessage(chatId, { text: "❌ حصل خطأ داخل أمر قطوتي." }); } catch(e){}
    }
  }
};