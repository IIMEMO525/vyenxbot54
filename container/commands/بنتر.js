const axios = require('axios');
const baileys = require('baileys-pro');
const { generateWAMessageContent, generateWAMessageFromContent, proto } = baileys;

module.exports = {
  name: 'بنتر',
  aliases: ['بينتر'],
  category: 'التحميل',
  execute: async (context) => {
    const { gintoki, m, args, gintokireply } = context;
    const text = args.join(' ');

    if (!text) {
      return await gintokireply("⚠️ أدخل مصطلح البحث.\n\nمثال: *.بنتر جينتوكي*");
    }

    await gintoki.sendMessage(m.key.remoteJid, { react: { text: "⌛", key: m.key } });
    await gintoki.sendMessage(m.key.remoteJid, {
      text: '```⏳ جاري البحث عن الصور...```'
    }, { quoted: m });

    // إنشاء صورة من الرابط
    async function createImageMessage(url) {
      const { imageMessage } = await generateWAMessageContent(
        { image: { url } },
        { upload: gintoki.waUploadToServer }
      );
      return imageMessage;
    }

    let results = [];

    try {
      const res = await axios.get(`https://api.siputzx.my.id/api/s/pinterest?query=${encodeURIComponent(text)}`);
      if (res.data && Array.isArray(res.data.data)) {
        results = res.data.data.filter(item =>
          item.image_url && item.pin && typeof item.image_url === 'string' && typeof item.pin === 'string'
        );
      }
    } catch (e) {
      console.error(`⚠️ خطأ أثناء جلب الصور: ${e.message}`);
    }

    if (results.length === 0) {
      await gintoki.sendMessage(m.key.remoteJid, { react: { text: "❌", key: m.key } });
      return await gintoki.sendMessage(m.key.remoteJid, {
        text: `❌ لم يتم العثور على نتائج لـ *"${text}"*.`
      }, { quoted: m });
    }

    // اختيار 6 عناصر عشوائية
    const getRandomItems = (arr, count) => {
      const shuffled = arr.sort(() => 0.5 - Math.random());
      return shuffled.slice(0, count);
    };
    const selectedItems = getRandomItems(results, 6);

    let imagesList = [];
    let counter = 1;

    for (let item of selectedItems) {
      imagesList.push({
        body: proto.Message.InteractiveMessage.Body.fromObject({
          text: `🔎 *نتيجة البحث عن:* ${text}\n📸 𝐏𝐇𝐎𝐓𝐎 ${counter++}`
        }),
        header: proto.Message.InteractiveMessage.Header.fromObject({
          hasMediaAttachment: true,
          imageMessage: await createImageMessage(item.image_url)
        }),
        nativeFlowMessage: proto.Message.InteractiveMessage.NativeFlowMessage.fromObject({
          buttons: [{
            name: "cta_url",
            buttonParamsJson: JSON.stringify({
              display_text: "فتح في Pinterest",
              url: item.pin
            })
          }]
        })
      });
    }

    const finalMessage = generateWAMessageFromContent(m.key.remoteJid, {
      viewOnceMessage: {
        message: {
          interactiveMessage: proto.Message.InteractiveMessage.fromObject({
            body: proto.Message.InteractiveMessage.Body.create({
              text: "> 📸 *تم العثور على بعض الصور من Pinterest*"
            }),
            carouselMessage: proto.Message.InteractiveMessage.CarouselMessage.fromObject({
              cards: imagesList
            })
          })
        }
      }
    }, { quoted: m });

    await gintoki.sendMessage(m.key.remoteJid, { react: { text: "✅", key: m.key } });
    await gintoki.relayMessage(m.key.remoteJid, finalMessage.message, { messageId: finalMessage.key.id });
  }
};