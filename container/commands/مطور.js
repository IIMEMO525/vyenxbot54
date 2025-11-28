const axios = require("axios");

const ginB = async (from, chatId) => {
  // تحميل الصورتين كـ buffer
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
        displayName: "+962 786444223",
        vcard: `BEGIN:VCARD\nVERSION:3.0\nN:+962 786444223\nFN:+962 786444223\nitem1.TEL;waid=962786444223:+962 786444223\nitem1.X-ABLabel:WhatsApp\nEND:VCARD`
      },
      extendedTextMessage: {
        text: "⏳ جاري تحميل الصور...",
        contextInfo: {
          externalAdReply: {
            showAdAttribution: true,
            title: "+962 786444223",
            body: "✨ ᴘʟᴏɢɪɴ 𝐁𝐎𝐓 ✅",
            mediaType: 1,
            renderLargerThumbnail: true,
            sourceUrl: "https://wa.me/962786444223?text=جيت+من+طرف+البوت+ᴘʟᴏɢɪɴ✨",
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
  name: 'مطور',
  aliases: ['developer', 'owner'],
  category: 'معلومات',
  desc: 'يُرسل رقم المطور مع الغلاف والبروفايل المخصص',
  execute: async function ({ gintoki, chatId, senderId, m }) {
    try {
      const quoted = await ginB(false, chatId);

      const msg = `
🌟 *✨ ᴘʟᴏɢɪɴ 𝐁𝐎𝐓 ✅*  
👑 المطور: *محمد هاني الشويات*  
💬 الرسالة: *جيت من طرف البوت ᴘʟᴏɢɪɴ ✨*  
📞 واتساب: [اضغط هنا](https://wa.me/962786444223?text=جيت+من+طرف+البوت+ᴘʟᴏɢɪɴ✨)

⚡ تم التصميم والإدارة بواسطة: *⎯͢⛩️ 𝒁𝑶𝑳𝑫𝑰𝑿 ⿻*
`;

      // إرسال الريأكت أولاً
      await gintoki.sendMessage(chatId, { react: { text: "⏳", key: m.key } });
      
      // إرسال الرسالة
      await gintoki.sendMessage(chatId, { text: msg, linkPreview: true }, { quoted });
      
      // ريأكت النجاح
      await gintoki.sendMessage(chatId, { react: { text: "✅", key: m.key } });

    } catch (error) {
      console.error("❌ خطأ في أمر المطور:", error);
      
      // ريأكت الخطأ
      await gintoki.sendMessage(chatId, { react: { text: "❌", key: m.key } });
      
      // رسالة خطأ بديلة
      const fallbackMsg = `
🌟 *✨ ᴘʟᴏɢɪɴ 𝐁𝐎𝐓 ✅*  
👑 المطور: *محمد هاني الشويات*  
📞 واتساب: +962 786444223
💬 جيت من طرف البوت ᴘʟᴏɢɪɴ ✨

⚡ تم التصميم والإدارة بواسطة: *⎯͢⛩️ 𝒁𝑶𝑳𝑫𝑰𝑿 ⿻*
`;
      
      await gintoki.sendMessage(chatId, { text: fallbackMsg });
    }
  }
};