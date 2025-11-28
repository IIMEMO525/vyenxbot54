const os = require("os");

module.exports = {
  name: "سرعة",
  command: "سرعة",
  aliases: [".سرعة", "speed", ".speed"],
  category: "النظام",
  desc: "⚡ عرض سرعة النظام واستهلاك الرام والمعلومات الكاملة",
  
  execute: async function (ctx) {
    const { gintokireply, gintoki } = ctx;

    // قياس البينق
    const start = Date.now();
    await gintoki.sendMessage(ctx.chatId, { text: "⏳ جاري الفحص..." });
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

    const txt =
      `⚡ *فحص السرعة – نظام KataBump*\n\n` +
      `📡 *البينق:* ${ping}ms\n` +
      `🧠 *RAM المستخدمة:* ${usedMem.toFixed(2)}MB\n` +
      `💾 *RAM المتبقية:* ${freeMem.toFixed(2)}MB\n` +
      `🚀 *RAM الكلية:* ${totalMem.toFixed(2)}MB\n` +
      `🧩 *CPU Load:* ${cpuLoad}\n` +
      `⏳ *وقت التشغيل:* ${uptime}\n` +
      `👥 *الجروبات:* ${groupCount}\n` +
      `🟢 *Node:* ${process.version}\n` +
      `🛰 *الوضع:* ${is8RAM}\n` +
      `\n✨ تم الفحص بنجاح.`;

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