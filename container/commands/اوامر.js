const fs = require('fs');
const path = require('path');
const { prepareWAMessageMedia } = require('baileys-pro');

module.exports = {
  name: 'اوامر',
  aliases: ['منيو', 'menu', 'قائمة', 'القائمة'],
  description: 'عرض قائمة أوامر البوت مقسمة حسب الأقسام والأوامر (آمن ومضاد للانهيار).',
  category: 'البوت',

  execute: async function ({ gintoki, chatId, m, senderId, settings, usedPrefix }) {
    // حماية إضافية: إذا ما جت المتغيرات الأساسية اجعلها افتراضية
    usedPrefix = usedPrefix || '.';
    try {
      const taguser = '@' + (senderId || '').split('@')[0] || '@user';

      // معلومات أساسية مع قيم افتراضية
      const botName = (settings && settings.botName) ? settings.botName : 'بوتي';
      const ownerName = (settings && settings.ownerName) ? settings.ownerName : 'المطور';
      const ownerNumber = (settings && settings.ownerNumber) ? settings.ownerNumber : '0000000000';
      const groupUrl = (settings && settings.supportGroup && settings.supportGroup.url) ? settings.supportGroup.url : 'https://chat.whatsapp.com';
      const channelUrl = (settings && settings.developerChannel && settings.developerChannel.url) ? settings.developerChannel.url : 'https://whatsapp.com/channel/';
      const menuImage = (settings && settings.menu && settings.menu.image) ? settings.menu.image : 'https://files.catbox.moe/cuqc9o.jpg';
      
      // رابط الدفع الجديد
      const paymentLink = "https://www.paypal.me/Zoldixwld";

      // تحميل الصورة بأمان (لا يفشل لو تعذر)
      let media = {};
      try {
        const tmp = await prepareWAMessageMedia({ image: { url: menuImage } }, { upload: gintoki.waUploadToServer });
        if (tmp && tmp.imageMessage) media.imageMessage = tmp.imageMessage;
      } catch (err) {
        console.warn('⚠️ تحميل صورة المينيو فشل، سيتم المتابعة بدون صورة:', err?.message || err);
        media = {};
      }

      // التاريخ واليوم
      const now = new Date();
      const week = now.toLocaleDateString('ar-SA', { weekday: 'long' });
      const date = now.toLocaleDateString('ar-SA', { year: 'numeric', month: 'long', day: 'numeric' });

      // نص المقدمة
      const textBody = `أهلاً بـك ${taguser} 🌙
╭───⊷🌟 معلومات البوت 🌟⊶───╮
│ 💠 الاسم: ${botName}
│ 👨‍💻 المطور: ${ownerName}
│ ☎️ الرقم: +${ownerNumber}
│ 📆 اليوم: ${week}
│ 📅 التاريخ: ${date}
╰────────────────────────────╯`;

      // -------- قراءة الأوامر (آمن) --------
      const categories = {};
      const tryDirs = [__dirname, path.join(__dirname, '..')];

      for (const dir of tryDirs) {
        try {
          if (!fs.existsSync(dir)) continue;
          const files = fs.readdirSync(dir).filter(f => f.endsWith('.js'));
          for (const file of files) {
            const fullPath = path.join(dir, file);
            if (fullPath === __filename) continue;
            try {
              // لا نحذف cache أثناء التشغيل لتفادي سلوك غير متوقع
              const cmd = require(fullPath);
              const cat = cmd && cmd.category ? String(cmd.category) : 'أوامر عامة';
              const name = cmd && cmd.name ? String(cmd.name) : file.replace('.js', '');
              if (!categories[cat]) categories[cat] = [];
              if (!categories[cat].includes(name)) categories[cat].push(name);
            } catch (eCmd) {
              // تجاهل ملف الأمر إذا سبب خطأ في require (لا نريد أن يكسر البوت)
              console.warn('⚠️ تجاهل أمر يسبب خطأ عند require:', file, eCmd.message || eCmd);
            }
          }
        } catch (edir) {
          console.warn('⚠️ لا يمكن قراءة المجلد:', dir, edir.message || edir);
        }
      }

      if (Object.keys(categories).length === 0) {
        categories['أوامر عامة'] = ['اوامر', 'menu', 'help'];
      }

      // -------- بناء صفوف آمنة مع حدود (chunking) --------
      // نجعل كل صف يمثل قسم مع وصف مختصر للأوامر. نمنع أكثر من 50 صف في المجموع.
      const MAX_TOTAL_ROWS = 50;
      const rows = [];
      let idx = 1;
      for (const [cat, cmds] of Object.entries(categories)) {
        const desc = cmds.join(' | ');
        const shortDesc = desc.length > 240 ? desc.slice(0, 236) + ' ...' : desc;
        rows.push({
          header: `القسم ${idx++}`,
          title: `🍫 ${cat}`,
          description: shortDesc,
          id: `.قسم ${cat}`
        });
        if (rows.length >= MAX_TOTAL_ROWS) break;
      }

      // قسم الصفوف إلى مجموعات كل مجموعة حتى 10 صفوف (آمن لواتساب)
      const CHUNK = 10;
      const chunked = [];
      for (let i = 0; i < rows.length; i += CHUNK) chunked.push(rows.slice(i, i + CHUNK));

      // بناء nativeSections
      const nativeSections = chunked.map((chunkRows, ix) => ({
        title: `❪🐣┊مـهـام_الـبـوت┊🍡❫${chunked.length > 1 ? ' (جزء ' + (ix + 1) + ')' : ''}`,
        highlight_label: botName.replace(/\s+/g, '_'),
        rows: chunkRows.map(r => ({
          header: r.header,
          title: r.title,
          id: r.id,
          description: r.description
        }))
      }));

      // -------- إنشاء الرسالة التفاعلية آمن --------
      const interactiveObj = {
        viewOnceMessage: {
          message: {
            interactiveMessage: {
              header: media.imageMessage ? { hasMediaAttachment: true, imageMessage: media.imageMessage } : { title: "قائمة أوامر البوت" },
              body: { text: textBody },
              contextInfo: { mentionedJid: [senderId], isForwarded: false },
              nativeFlowMessage: {
                buttons: [
                  {
                    name: 'single_select',
                    buttonParamsJson: JSON.stringify({
                      title: '📜 قائمة الأوامر',
                      sections: nativeSections
                    })
                  },
                  {
                    name: 'single_select',
                    buttonParamsJson: JSON.stringify({
                      title: '⭐ تقييم البوت',
                      sections: [
                        {
                          title: "❪⭐┊تـقـيـيـم_الـبـوت┊🌟❫",
                          highlight_label: "التقييم",
                          rows: [
                            {
                              header: "تقييم 1",
                              title: "⭐ نجمة واحدة",
                              id: ".تقييم 1",
                              description: "تقييم ضعيف - يحتاج تحسين"
                            },
                            {
                              header: "تقييم 2", 
                              title: "⭐⭐ نجمتين",
                              id: ".تقييم 2",
                              description: "مقبول - لكن يحتاج تطوير"
                            },
                            {
                              header: "تقييم 3",
                              title: "⭐⭐⭐ 3 نجوم", 
                              id: ".تقييم 3",
                              description: "جيد - أداء مقبول"
                            },
                            {
                              header: "تقييم 4",
                              title: "⭐⭐⭐⭐ 4 نجوم",
                              id: ".تقييم 4", 
                              description: "ممتاز - أداء رائع"
                            },
                            {
                              header: "تقييم 5",
                              title: "⭐⭐⭐⭐⭐ 5 نجوم",
                              id: ".تقييم 5",
                              description: "مذهل - البوت ممتاز"
                            }
                          ]
                        }
                      ]
                    })
                  },
                  {
                    name: 'cta_url',
                    buttonParamsJson: JSON.stringify({
                      display_text: '📩 قناة المطور',
                      url: channelUrl
                    })
                  },
                  {
                    name: 'cta_url', // ⬅️ الزر الجديد للمساعدة والدعم
                    buttonParamsJson: JSON.stringify({
                      display_text: '💳 المساعدة والدعم',
                      url: paymentLink
                    })
                  }
                ]
              }
            }
          }
        }
      };

      // -------- إرسال الرسالة بسلام (مع fallback) --------
      try {
        // نرسِل ونلتقط أي خطأ بدون أن نعيد طرحه
        await gintoki.relayMessage(chatId, interactiveObj, {});
        return; // نجاح؛ نخرج
      } catch (eRelay) {
        console.warn('⚠️ فشل إرسال الرسالة التفاعلية، سنرسل بديل نصي آمن:', eRelay?.message || eRelay);
      }

      // fallback نصي خفيف وسهل
      try {
        let menuText = `${textBody}\n\n📚 الأقسام والأوامر:\n`;
        for (const [cat, cmds] of Object.entries(categories)) {
          menuText += `\n🔹 ${cat}:\n`;
          for (const cmd of cmds) {
            menuText += `• ${usedPrefix}${cmd}\n`;
          }
        }
        menuText += `\n⭐ *لتقييم البوت:*\n`;
        menuText += `• ${usedPrefix}تقييم 1 - 5 نجوم\n`;
        menuText += `• ${usedPrefix}عرض - لعرض التقييمات\n`;
        menuText += `\n💳 *للدعم والمساعدة:*\n`;
        menuText += `${paymentLink}\n`;
        
        // إرسال كنص بسيط (لا يكسر البوت حتى لو فشل)
        await gintoki.sendMessage(chatId, { text: menuText }).catch(e => {
          console.warn('⚠️ فشل إرسال القائمة النصية أيضاً (تجاهل):', e?.message || e);
        });
      } catch (eFallback) {
        console.warn('⚠️ خطأ غير متوقع في ارسال fallback:', eFallback?.message || eFallback);
      }

    } catch (err) {
      // لا تسمح لأي خطأ داخلي بأن يَسقِط البوت؛ سجّل فقط وأرسل رسالة خفيفة
      console.error('🔥 خطأ عام في اوامر.js (تم التقاطه):', err?.message || err);
      try {
        await gintoki.sendMessage(chatId, { text: '⚠️ حدث خطأ أثناء جلب الأوامر، لكن البوت سيبقى شغّالاً.' }).catch(()=>{});
      } catch {}
    }
  }
};