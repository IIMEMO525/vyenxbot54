const fs = require("fs");
const path = require("path");

module.exports = {
  name: "منشن",
  aliases: ["منشن_رد", "mention_reply"],
  category: "القروبات",

  execute: async function (c) {
    const { gintoki, chatId, isGroup, isOwner, pushName, m } = c;

    // 📁 devmode
    const devPath = path.join(__dirname, "../data/devmode.json");
    if (!fs.existsSync(devPath))
      fs.writeFileSync(devPath, JSON.stringify({ active: false }));
    const devData = JSON.parse(fs.readFileSync(devPath));

    if (devData.active && !isOwner) return;

    // 🧠 تحقق من أنه داخل مجموعة
    if (!isGroup) {
      return await gintoki.sendMessage(chatId, {
        text: "⚠️ هذا الأمر يستخدم داخل المجموعات فقط.",
      });
    }

    // 📊 معلومات المجموعة
    const groupMeta = await gintoki.groupMetadata(chatId);
    const groupName = groupMeta.subject;
    const participants = groupMeta.participants.map((p) => p.id);
    const memberCount = participants.length;

    if (memberCount === 0)
      return await gintoki.sendMessage(chatId, {
        text: "⚠️ لا يوجد أعضاء في هذه المجموعة.",
      });

    // 🎨 رموز خضراء
    const green = ["🟢", "💚", "🍃", "🌿", "✅"];
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const icon = pick(green);

    // ⏰ التاريخ والوقت
    const date = new Date();
    const formattedDate = date.toLocaleDateString("ar-EG", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
    const time = date.toLocaleTimeString("ar-EG", {
      hour: "2-digit",
      minute: "2-digit",
    });

    // 🔍 التحقق من وجود رد على رسالة
    const quotedMessage = m.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    const isReply = !!quotedMessage;

    if (isReply) {
      // 📨 إذا كان هناك رد، نعيد إرسال الرسالة الأصلية فقط بدون نص المنشن
      try {
        const quotedMsg = {
          key: {
            remoteJid: chatId,
            fromMe: false,
            id: m.message.extendedTextMessage.contextInfo.stanzaId
          },
          message: quotedMessage
        };

        // نعيد إرسال الرسالة المردودة فقط مع المنشن في المينشنز
        await gintoki.sendMessage(chatId, {
          forward: quotedMsg,
          mentions: participants,
          contextInfo: { 
            mentionedJid: participants,
            forwardingScore: 999,
            isForwarded: true
          }
        });

      } catch (error) {
        console.error("❌ خطأ في إعادة إرسال الرسالة:", error);
        await gintoki.sendMessage(chatId, {
          text: "❌ حدث خطأ أثناء إعادة إرسال الرسالة."
        });
      }
    } else {
      // 📢 إذا لم يكن هناك رد، نرسل المنشن العادي مع الصورة
      const text = `
${icon.repeat(3)} *منشن جماعي* ${icon.repeat(3)}

📢 منشن جماعي لكل الأعضاء 🦋
🛡️ المجموعة: *${groupName}*
📊 عدد الأعضاء: *${memberCount}*
🗓️ التاريخ: ${formattedDate}
🕐 الوقت: ${time}
👑 بواسطة: *${pushName || "المشرف"}*

${"―".repeat(20)}
💬 هذا منشن فعلي لجميع الأعضاء
`;

      // 🖼️ صورة العرض
      const imageUrl = "https://files.catbox.moe/uo61vz.jpg";

      // 🏷️ إرسال الرسالة مع منشن فعلي
      await gintoki.sendMessage(chatId, {
        image: { url: imageUrl },
        caption: text,
        mentions: participants,
        contextInfo: { mentionedJid: participants },
      });
    }
  },
};