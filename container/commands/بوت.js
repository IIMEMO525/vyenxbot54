const os = require("os");

module.exports = {
  name: "بوت",
  command: "بوت",
  aliases: [".بوت", "bot", ".bot"],
  category: "النظام",
  desc: "🤖 عرض معلومات البوت وأداء النظام والسرعة الكاملة",
  
  execute: async function (ctx) {
    const { gintokireply, gintoki } = ctx;

    // قياس البينق
    const start = Date.now();
    await gintoki.sendMessage(ctx.chatId, { text: "⏳ جاري جمع معلومات البوت..." });
    const ping = Date.now() - start;

    // معلومات النظام
    const totalMem = os.totalmem() / 1024 / 1024;
    const freeMem = os.freemem() / 1024 / 1024;
    const usedMem = totalMem - freeMem;

    // نسبة استهلاك المعالج
    const cpuLoad = os.loadavg()[0].toFixed(2);

    // وقت التشغيل
    const uptimeSec = process.uptime();
    const uptime = formatTime(uptimeSec);

    // عدد الجروبات
    let groupCount = 0;
    try {
      const chats = await gintoki.groupFetchAllParticipating();
      groupCount = Object.keys(chats).length;
    } catch {
      groupCount = "❓";
    }

    // هل يعمل على 8GB RAM؟
    const is8RAM = process.execArgv.includes("--max-old-space-size=8192")
      ? "🔋 *8GB MODE مفعل*"
      : "🟡 *الوضع العادي*";

    // معلومات النظام الأساسي
    const platform = os.platform();
    const arch = os.arch();
    const hostname = os.hostname();

    const txt =
      `*𝑷𝑳𝑶𝑮𝑰𝑵 - نظام معلومات البوت*\n\n` +
      `📡 *استجابة البوت:* ${ping}ms\n` +
      `🧠 *الذاكرة المستخدمة:* ${usedMem.toFixed(2)}MB\n` +
      `💾 *الذاكرة المتاحة:* ${freeMem.toFixed(2)}MB\n` +
      `🚀 *إجمالي الذاكرة:* ${totalMem.toFixed(2)}MB\n` +
      `⚡ *تحميل المعالج:* ${cpuLoad}\n` +
      `⏳ *مدة التشغيل:* ${uptime}\n` +
      `👥 *المجموعات النشطة:* ${groupCount}\n` +
      `🟢 *إصدار Node:* ${process.version}\n` +
      `💻 *النظام:* ${platform} ${arch}\n` +
      `🖥️ *اسم الخادم:* ${hostname}\n` +
      `🛰️ *وضع الذاكرة:* ${is8RAM}\n` +
      `\n✨ البوت يعمل بكفاءة عالية!`;

    await gintokireply(txt);
  }
};

// 🔧 تنسيق الوقت
function formatTime(seconds) {
  let h = Math.floor(seconds / 3600);
  let m = Math.floor((seconds % 3600) / 60);
  let s = Math.floor(seconds % 60);
  return `${h} ساعة، ${m} دقيقة، ${s} ثانية`;
}