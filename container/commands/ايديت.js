const axios = require('axios');
const { proto, generateWAMessageFromContent, prepareWAMessageMedia } = require('baileys-pro');

module.exports = {
  name: 'ايديت',
  aliases: ['ايدت', 'ايدين', 'اديت'],
  category: 'وسائط', // وين نحط الأمر عشان الناس تدري وينه
  execute: async function(context) {
    const { gintoki, m, settings, text, gintokireply, chatId } = context;
    const wm = settings.footer; // الحقوق محفوظة يا عمي

    if (!text) return gintokireply("[الشخصية مطلوبة] عطني وش الشخصية اللي تبي تصميم لها؟");

    // جاري البحث يا بعد قلبي
    await gintoki.sendMessage(chatId, { react: { text: '🕝', key: m.key } });

    async function createVideoMedia(url) {
      return await prepareWAMessageMedia({ video: { url } }, { upload: gintoki.waUploadToServer });
    }

    function shuffleArray(array) {
      for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
      }
    }

    try {
      const q = 'ايديت' + text; // وش الكلمة اللي ندور عليها؟
      let { data: response } = await axios.get('https://apis-starlights-team.koyeb.app/starlight/tiktoksearch?text=' + encodeURIComponent(q)); // جبنا الرابط حق البحث

      // لقينا لك مقاطع يا عيني
      await gintoki.sendMessage(chatId, { react: { text: '🎥', key: m.key } }); // يعني خلاص خلصنا البحث

      let searchResults = response.data; // حطينا النتائج في متغير عشان نشتغل عليها
      shuffleArray(searchResults); // خلطنا النتائج عشان ما يكون فيه شي مفضل على شي
      let selectedResults = searchResults.slice(0, 8);
      let cards = []; // كروت العرض اللي بنرسلها

      for (let result of selectedResults) {
        const videoMedia = await createVideoMedia(result.nowm); // جبنا الفيديو بدون علامة مائية
        cards.push({
          body: proto.Message.InteractiveMessage.Body.fromObject({ text: null }),
          footer: proto.Message.InteractiveMessage.Footer.fromObject({ text: wm }), // الحقوق محفوظة يا عمي
          header: proto.Message.InteractiveMessage.Header.fromObject({
            title: result.title // عنوان المقطع
              .split(' ')
              .filter(word => !word.startsWith('#') && !word.startsWith('@')) // شلنا الهاشتاقات والمنشن عشان يكون العنوان نظيف
              .join(' '),
            hasMediaAttachment: true,
            videoMessage: videoMedia.videoMessage || videoMedia,
          }),
          nativeFlowMessage: proto.Message.InteractiveMessage.NativeFlowMessage.fromObject({
            buttons: []
          })
        });
      }

      const message = {
        viewOnceMessage: {
          message: {
            interactiveMessage: proto.Message.InteractiveMessage.fromObject({
              header: proto.Message.InteractiveMessage.Header.create({ hasMediaAttachment: false }),
              body: proto.Message.InteractiveMessage.Body.create({ text: `[${text}] نتائج البحث عن :` }), // وش دورنا لك عنه
              footer: proto.Message.InteractiveMessage.Footer.create({ text: wm }), // الحقوق محفوظة يا عمي
              carouselMessage: proto.Message.InteractiveMessage.CarouselMessage.fromObject({ cards })
            })
          }
        }
      };

      const waMsg = generateWAMessageFromContent(chatId, message, { quoted: m }); // جهزنا الرسالة
      await gintoki.relayMessage(chatId, waMsg.message, { messageId: waMsg.key.id }); // أرسلنا الرسالة يا بعد قلبي

      // تم الإرسال بنجاح يا حبيبي
      await gintoki.sendMessage(chatId, { react: { text: '👍', key: m.key } }); // يعني كل شي تمام

    } catch (error) {
      await gintoki.sendMessage(chatId, { react: { text: '❌', key: m.key } }); // فيه مشكلة الشخصية مطلوبة
      await gintoki.sendMessage(chatId, { text: 'صار فيه مشكلة: ' + error.message }, { quoted: m }); // وش المشكلة بالضبط؟
    }
  }
};