const sleep = (ms) => new Promise(res => setTimeout(res, ms));

// الرسالة المشفرة جاهزة للواتساب
const encodedMsg =
  "أنا+جاي+من+طرف+بلوقين+🙏✨+آسف+والله+😭💔+ووعد+ما+أعيدها+🔒+بس+لو+سمحت+احذف+بياناتي+وصوري+🙇‍♂️📁";

module.exports = {
  name: "تهكير",
  aliases: ["hack", "fakehack"],
  category: "مزح",

  execute: async ({ gintoki, m }) => {
    try {
      const target = m.mentionedJid?.[0];
      if (!target) {
        return gintoki.sendMessage(m.chat, {
          text: "❗ لازم تمنشن شخص\nمثال:\n.تهكير @الهدف"
        }, { quoted: m });
      }

      const tag = '@' + target.split('@')[0];

      // الرسالة الأساسية التي سيتم تعديلها (أنيميشن)
      let sent = await gintoki.sendMessage(m.chat, {
        text: `🔍 بدء تهكير ${tag} ...`,
        mentions: [target]
      }, { quoted: m });

      // إطارات الأنيميشن (تعديل نفس الرسالة فقط)
      const frames = [
        `⚡ جاري الدخول لجهازك يا ${tag} ⚡`,
        `📡 تحليل الشبكة الخاصة فيك...`,
        `🛠️ استخراج ملفاتك السرّية...`,
        `🔓 محاولة فتح كلمة السر...`,
        `💽 تحميل بياناتك...`,
        `☠️ خلاص انت واخدها مني 🔥`
      ];

      for (let frame of frames) {
        await sleep(900);
        await gintoki.sendMessage(m.chat, {
          text: frame,
          mentions: [target],
          edit: sent.key
        });
      }

      // الانتقال للرسالة الأخيرة بعد الأنيميشن
      await sleep(1200);

      await gintoki.sendMessage(m.chat, {
        text:
          `📩 *تم استخراج معلوماتك يا ${tag} 😭🔥*\n\n` +
          `للتواصل مع المطوّر لمسح صورك وبياناتك:\n\n👇 رابط مباشر:\n` +
          `https://wa.me/962786444223?text=${encodedMsg}`,
        mentions: [target]
      });

    } catch (e) {
      console.log(e);
      return gintoki.sendMessage(m.chat, {
        text: "❌ صار خطأ أثناء الأنيميشن."
      }, { quoted: m });
    }
  }
};