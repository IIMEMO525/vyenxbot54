const { generateWAMessageFromContent } = require("baileys-pro");

module.exports = {
  name: 'فيك',
  description: 'إرسال رسالة وكأنها من رقم مزيف أو من البوت.',
  category: 'tools',

  async execute({ gintoki, m, args, text }) {
    try {
      const number = args[0];
      const mode = args[1] === "fromme"; // لو حطيت fromme كخيار يكون من البوت
      const textMessage = text.replace(number, '').replace("fromme", '').trim();

      if (!number) {
        return await gintoki.sendMessage(
          m.chat,
          { text: "❗ لازم تدخل رقم\nمثال: .فيك 966512345678 رسالة تجريبية أو .فيك 966512345678 fromme" },
          { quoted: m }
        );
      }

      let rawNumber = number.replace(/\D/g, "");
      if (!rawNumber || rawNumber.length < 6) {
        return await gintoki.sendMessage(
          m.chat,
          { text: "❗ رقم غير صالح. أدخل رقمًا بالشكل الدولي بدون + مثل: 9665xxxxxxx" },
          { quoted: m }
        );
      }

      const msgText = textMessage || "رسالة مزيفة ✨";
      const fakeSender = `${rawNumber}@s.whatsapp.net`;

      const botJid =
        (gintoki?.user && (gintoki.user.id || gintoki.user.jid)) ||
        (typeof gintoki?.user === "string" ? gintoki.user : null) ||
        null;

      if (!botJid) {
        return await gintoki.sendMessage(
          m.chat,
          { text: "❌ ما قدرت أحدد رقم البوت (bot JID)." },
          { quoted: m }
        );
      }
      const bot = gintoki.decodeJid(botJid);

      // نبني الرسالة بدون اقتباس
      const msg = generateWAMessageFromContent(
        fakeSender,
        {
          extendedTextMessage: {
            text: msgText,
            contextInfo: {
              participant: fakeSender
            }
          }
        },
        { userJid: fakeSender }
      );

      // التحكم بالـ key
      if (mode) {
        msg.key.fromMe = true;       // يظهر كأن البوت أرسل الرسالة
        msg.key.participant = bot;   // ضروري للمحادثات الجماعية
        msg.key.remoteJid = bot;
      } else {
        msg.key.fromMe = false;      // الرقم المزيف
        msg.key.participant = fakeSender;
        msg.key.remoteJid = fakeSender;
      }

      // إرسال الرسالة
      await gintoki.relayMessage(
        msg.key.remoteJid,
        msg.message,
        { messageId: msg.key.id }
      );

      await gintoki.sendMessage(
        m.chat,
        { text: `✅ تم الإرسال كالتالي:\nمن: ${mode ? "البوت" : rawNumber}\nإلى: ${botJid} ${JSON.stringify(msg, null, 2)}` },
        { quoted: m }
      );

    } catch (err) {
      console.error(err);
      await gintoki.sendMessage(m.chat, { text: "❌ صار خطأ أثناء الإرسال." }, { quoted: m });
    }
  }
};