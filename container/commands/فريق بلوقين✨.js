const axios = require("axios");

const devCard = async (from, chatId) => {
  // تحميل الصور
  const profilePic = await axios.get("https://files.catbox.moe/hjxpnw.jpg", { responseType: "arraybuffer" });
  const coverPic = await axios.get("https://files.catbox.moe/rqupin.jpg", { responseType: "arraybuffer" });

  return {
    key: {
      fromMe: false,
      participant: `0@s.whatsapp.net`,
      ...(from ? { remoteJid: "0@s.whatsapp.net" } : {})
    },
    message: {
      contactMessage: {
        displayName: "فريق بلوقين✨",
        vcard: `BEGIN:VCARD\nVERSION:3.0\nN:PL💠GIN\nFN:PL💠GIN BOT\nitem1.TEL;waid=201112939559:+20 11 12939559\nitem1.X-ABLabel:WhatsApp\nEND:VCARD`
      },
      extendedTextMessage: {
        text: "⏳ جاري تحميل معلومات المطورين...",
        contextInfo: {
          externalAdReply: {
            showAdAttribution: true,
            title: "✨ ᴘʟᴏɢɪɴ 𝐁𝐎𝐓 ⚡",
            body: "⚙️ فريق مطورين بلوقين بوت الرسمي 💫",
            mediaType: 1,
            renderLargerThumbnail: true,
            sourceUrl: "https://wa.me/201112939559?text=جيت+من+طرف+البوت+ᴘʟᴏɢɪɴ✨",
            thumbnail: Buffer.from(profilePic.data, "binary"),
            thumbnailUrl: "https://files.catbox.moe/hjxpnw.jpg",
            mediaUrl: "https://files.catbox.moe/rqupin.jpg",
            jpegThumbnail: Buffer.from(coverPic.data, "binary"),
          }
        }
      }
    }
  };
};

module.exports = {
  name: 'مطورين',
  aliases: ['developers', 'owners'],
  category: 'معلومات',
  desc: 'يعرض قائمة المطورين الرسميين للبوت',
  execute: async function (ctx) {
    const { gintoki, chatId } = ctx;
    const quoted = await devCard(false, chatId);

    const msg = `
🌟 *✨ ᴘʟᴏɢɪɴ 𝐁𝐎𝐓 ⚡*  
👑 *قائمة المطورين الرسميين:*

━━━━━━━━━━━━━━━
🧠 *المؤسس الأساسي:*  
💎 الاسم: *عبدالله الضبيبي*  
👤 اللقب: *إيانزوما | مستر سلطع*  
📞 الرقم: [اضغط هنا للتواصل](https://wa.me/201112939559?text=جيت+من+طرف+البوت+ᴘʟᴏɢɪɴ✨)

━━━━━━━━━━━━━━━
⚙️ *مطور مساعد:*  
💎 الاسم: *محمد الشويات*  
👤 اللقب: *Zoldix*  
📞 الرقم: [اضغط هنا للتواصل](https://wa.me/962786444223?text=جيت+من+طرف+البوت+ᴘʟᴏɢɪɴ✨)

━━━━━━━━━━━━━━━
⚙️ *مطور مساعد:*  
💎 الاسم: *محمد*  
👤 اللقب: *كيلوا*  
📞 الرقم: [اضغط هنا للتواصل](https://wa.me/963931456604?text=جيت+من+طرف+البوت+ᴘʟᴏɢɪɴ✨)

━━━━━━━━━━━━━━━
⚙️ *مطور مساعد:*  
💎 الاسم: *ياسين*  
👤 اللقب: *ويليام*  
📞 الرقم: [اضغط هنا للتواصل](https://wa.me/201099800953?text=جيت+من+طرف+البوت+ᴘʟᴏɢɪɴ✨)

━━━━━━━━━━━━━━━

💬 *الرسالة:*  
> جيت من طرف البوت ✨ᴘʟᴏɢɪɴ 𝐁𝐎𝐓⚡

⚡ *تم التطوير والإشراف بواسطة فريق بلوقين الرسمي*
`;

    await gintoki.sendMessage(chatId, { text: msg, linkPreview: true }, { quoted });
  }
};