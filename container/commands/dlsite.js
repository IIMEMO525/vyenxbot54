module.exports = {
  name: "dlsite",
  execute: async ({ gintoki, m, text, gintokireply }) => {
    
    const [name, site] = text.split(" ").reduce((acc, cur, i) => {
      if (i < text.split(" ").length - 1) acc[0] += cur + " ";
      else acc[1] = cur;
      return acc;
    }, ["", ""]);

    if (!name || !site) return gintokireply("❗ خطأ في الصيغة");

    const url = `https://api.agatz.xyz/apk?query=${encodeURIComponent(name)}&site=${site}`;

    await gintokireply(`⏳ جاري البحث عن *${name.trim()}* من *${site}*...`);

    try {
      const res = await fetch(url);
      const data = await res.json();

      if (!data || !data.result) return gintokireply("❌ لم يتم العثور على التطبيق.");

      const app = data.result;

      await gintoki.sendMessage(m.chat, {
        image: { url: app.icon },
        caption: `📱 *${app.title}*\n\n💾 الحجم: ${app.size || "غير معروف"}\n🔗 رابط التحميل:\n${app.dl_url}\n\n⚠️ الملف قد يكون فوق 200MB — التحميل يتم عبر الرابط فقط.`
      }, { quoted: m });

    } catch (e) {
      console.error(e);
      gintokireply("❌ حدث خطأ أثناء جلب البيانات.");
    }

  }
};