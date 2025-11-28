const os = require("os");
const fs = require("fs");
const path = require("path");

const FULL_RAM = 19768; // رام منصة KataBump

module.exports = {
  name: "info",
  command: "info",
  aliases: [".info", ".status", ".نظام", ".معلومات"],
  category: "النظام",
  desc: "⚡ عرض اللوحة الاحترافية لمعلومات النظام والبوت",

  execute: async function (ctx) {
    const { gintokireply, gintoki } = ctx;

    // قياس البينق
    const start = Date.now();
    await gintoki.sendMessage(ctx.chatId, { text: "⏳ فحص النظام..." });
    const ping = Date.now() - start;

    // معلومات الرام
    const totalMem = FULL_RAM;
    const freeMem = (os.freemem() / 1024 / 1024).toFixed(2);
    const usedMem = (totalMem - freeMem).toFixed(2);

    // CPU
    const cpuLoad = os.loadavg()[0].toFixed(2);
    const cpuThreads = os.cpus().length;

    // uptime
    const uptime = formatTime(process.uptime());

    // RAM الخاصة بالبروسيث
    const rss = (process.memoryUsage().rss / 1024 / 1024).toFixed(2);

    // عدد الجروبات
    let groupCount = 0;
    try {
      const groups = await gintoki.groupFetchAllParticipating();
      groupCount = Object.keys(groups).length;
    } catch {
      groupCount = "❓";
    }

    // حجم ملفات الجلسة
    const sessionPath = "./session";
    let sessionSize = "0MB";
    try {
      sessionSize = getFolderSize(sessionPath);
    } catch {}

    const isFullRam =
      process.execArgv.includes(`--max-old-space-size=${FULL_RAM}`)
        ? "🟢 مفعل (FULL-RAM 20GB)"
        : "🟡 الوضع العادي";

    const txt =
      `🛰 *لوحة المعلومات – نظام KataBump*\n\n` +
      `⚡ *Ping:* ${ping}ms\n` +
      `💾 *RAM المستخدمة:* ${usedMem}MB\n` +
      `🧠 *RAM المتبقية:* ${freeMem}MB\n` +
      `🔋 *RAM الكلية:* ${totalMem}MB\n` +
      `🪫 *استهلاك البوت:* ${rss}MB\n` +
      `🚀 *CPU Load:* ${cpuLoad}\n` +
      `🖥 *عدد الأنوية:* ${cpuThreads}\n` +
      `⏳ *مدة التشغيل:* ${uptime}\n` +
      `👥 *الجروبات:* ${groupCount}\n` +
      `🛠 *Node:* ${process.version}\n` +
      `📁 *حجم الجلسة:* ${sessionSize}\n` +
      `⚙️ *وضع التشغيل:* ${isFullRam}\n\n` +
      `✨ تم فحص النظام بالكامل.`;

    await gintokireply(txt);
  }
};

function formatTime(seconds) {
  let h = Math.floor(seconds / 3600);
  let m = Math.floor((seconds % 3600) / 60);
  let s = Math.floor(seconds % 60);
  return `${h} ساعة، ${m} دقيقة، ${s} ثانية`;
}

function getFolderSize(folderPath) {
  if (!fs.existsSync(folderPath)) return "0MB";
  let total = 0;

  function calc(dir) {
    const files = fs.readdirSync(dir);
    for (let file of files) {
      const full = path.join(dir, file);
      const stats = fs.statSync(full);
      if (stats.isDirectory()) calc(full);
      else total += stats.size;
    }
  }

  calc(folderPath);
  return (total / 1024 / 1024).toFixed(2) + "MB";
}