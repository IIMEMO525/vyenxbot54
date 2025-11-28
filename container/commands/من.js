const fs = require("fs");
const path = require("path");

module.exports = {
  name: "من",
  aliases: ["mention"],
  category: "القروبات",

  execute: async function (c) {
    const { gintoki, chatId, isGroup, isOwner, pushName, m, args } = c;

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

    // 🔢 معالجة التكرار
    let repeatCount = 1;
    
    if (args.length > 0) {
      const countArg = args[0];
      const count = parseInt(countArg);
      
      if (!isNaN(count) && count > 0 && count <= 20) {
        repeatCount = count;
      } else if (!isNaN(count) && count > 20) {
        return await gintoki.sendMessage(chatId, {
          text: "❌ الحد الأقصى للتكرار هو 20 مرة فقط."
        });
      } else {
        return await gintoki.sendMessage(chatId, {
          text: "⚠️ استخدم: `.من [عدد]`\nمثال: `.من 5` أو `.من 3`"
        });
      }
    }

    // 🔍 التحقق من وجود رد على رسالة
    const quotedMessage = m.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    const isReply = !!quotedMessage;

    // إرسال رسالة تأكيد إذا كان هناك تكرار
    if (repeatCount > 1) {
      await gintoki.sendMessage(chatId, {
        text: `🔄 جاري إرسال ${repeatCount} منشن...`
      });
    }

    for (let i = 0; i < repeatCount; i++) {
      try {
        if (isReply) {
          // 📨 **الوضع الأول: رد على رسالة**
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

        } else {
          // 📢 **الوضع الثاني: منشن عادي بدون رد**
          const text = `
${icon.repeat(3)} *منشن جماعي* ${icon.repeat(3)}

📢 منشن جماعي لكل الأعضاء 🦋
🛡️ المجموعة: *${groupName}*
📊 عدد الأعضاء: *${memberCount}*
🗓️ التاريخ: ${formattedDate}
🕐 الوقت: ${time}
👑 بواسطة: *${pushName || "المشرف"}*
${repeatCount > 1 ? `🔄 التكرار: ${i + 1}/${repeatCount}` : ''}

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

        // ⏳ تأخير بين كل منشن لتجنب الحظر
        if (i < repeatCount - 1) {
          await new Promise(resolve => setTimeout(resolve, 2000));
        }

      } catch (error) {
        console.error(`❌ خطأ في إرسال المنشن ${i + 1}:`, error);
        
        if (i === 0) {
          await gintoki.sendMessage(chatId, {
            text: `❌ حدث خطأ أثناء إرسال المنشن ${i + 1}.`
          });
        }
        break;
      }
    }

    // إرسال رسالة اكتمال إذا كان هناك تكرار
    if (repeatCount > 1) {
      await gintoki.sendMessage(chatId, {
        text: `✅ تم إرسال ${repeatCount} منشن بنجاح!`
      });
    }
  },
};