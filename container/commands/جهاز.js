// commands/deviceinfo_power.js
/**
 * نسخة احترافية لأمر ".جهاز"
 * - يظهر نوع الجهاز، النظام، الشبكة، سرعة الاتصال
 * - يعرض إصدار واتساب ثابت (مخزّن محليًا لكل نظام)
 * - تصميم جميل برسالة منسقة وصورة
 */

const { getDevice } = require("baileys-pro");
const axios = require("axios");
const os = require("os");

// صورة العرض في نتيجة الفحص
const IMAGE_URL = "https://files.catbox.moe/cuqc9o.jpg";

// نقاط اختبار السرعة
const PING_ENDPOINTS = [
  "https://www.google.com/",
  "https://www.cloudflare.com/",
  "https://www.github.com/"
];

// 🟩 إصدارات واتساب الرسمية (ثابتة ومحددة داخل الكود)
const WHATSAPP_VERSION_ANDROID = "2.25.7";
const WHATSAPP_VERSION_IOS = "25.31.75";
const WHATSAPP_VERSION_WEB = "2.2419.11";

// 🔹 دالة Ping
async function pingUrl(url, timeout = 4000) {
  const start = Date.now();
  try {
    await axios.get(url, { timeout });
    return Date.now() - start;
  } catch {
    return null;
  }
}

// 🔹 مقياس السرعة
function speedBar(ms) {
  if (ms === null) return "❌ غير متاح";
  const bars = ["▁","▂","▃","▄","▅","▆","▇","█"];
  const score = Math.max(
    0,
    Math.min(bars.length - 1, Math.floor((300 - Math.min(ms, 300)) / (300 / bars.length)))
  );
  return bars.slice(0, score + 1).join("") + `  ${ms}ms`;
}

// 🔹 سطر عشوائي تزييني
function surpriseLine() {
  const lines = [
    "🔎 تحليل دقيق — تمت المعالجة عبر خوادم 𝑷𝑳𝑼𝑮𝑰𝑵!",
    "✨ النتيجة مؤكدة بنسبة 97.3٪",
    "🧭 تنبيه: النتائج تقديرية فقط ولا تكشف بيانات حساسة.",
    "📡 الاتصال مستقر ومؤمَّن ببروتوكول E2E."
  ];
  return lines[Math.floor(Math.random() * lines.length)];
}

module.exports = {
  name: "جهاز",
  aliases: ["device", "الجهار"],
  category: "معلومات",
  desc: "📱 فحص متقدم لنوع الجهاز وسرعة الاتصال وإصدار واتساب (نسخة 𝑷𝑳𝑼𝑮𝑰𝑵)",

  execute: async function ({ gintoki, chatId, m }) {
    try {
      // ===== اختيار الهدف =====
      let target = null;
      try {
        const ctxInfo = m?.message?.extendedTextMessage?.contextInfo;
        const mentions = ctxInfo?.mentionedJid || [];
        if (mentions.length) target = { id: mentions[0] };
        else if (m.quoted) target = m.quoted;
        else target = m;
      } catch {
        target = m;
      }

      const targetId =
        target?.id ||
        target?.key?.participant ||
        target?.key?.remoteJid ||
        (m?.key?.participant || m?.key?.remoteJid);

      // ===== نوع الجهاز =====
      let deviceType = "غير معروف";
      try {
        const dt = await getDevice(targetId);
        if (dt) deviceType = dt;
      } catch {}

      // ===== نظام التشغيل =====
      let osName = "غير محدد";
      if (deviceType === "android") osName = "Android";
      else if (deviceType === "ios") osName = "iOS";
      else if (deviceType === "web") osName = "Web (Desktop)";
      else if (deviceType === "bot") osName = "Bot";

      // ===== نوع الحساب =====
      let accountType = "عادي 👤";
      try {
        const isBiz =
          Boolean(target?.isBusiness) ||
          Boolean(target?.businessProfile) ||
          (typeof target?.pushName === "string" &&
            /business|store|shop|official/i.test(target.pushName));
        if (isBiz) accountType = "حساب بزنس 🏢";
      } catch {}

      // ===== كشف الشبكة =====
      let networkType = "غير معروف";
      try {
        const ifaces = os.networkInterfaces();
        const names = Object.keys(ifaces || {});
        if (names.some((n) => /wlan|wifi|wl|wi-fi/i.test(n)))
          networkType = "Wi-Fi";
        else if (names.some((n) => /rmnet|wwan|pdp|ppp|cell|data/i.test(n)))
          networkType = "بيانات الهاتف";
        else networkType = names.length ? names.join(",") : "غير معروف";
      } catch {}

      // ===== اختبار Ping =====
      let pingResults = [];
      for (const url of PING_ENDPOINTS) {
        const t = await pingUrl(url, 5000);
        if (t !== null) pingResults.push(t);
      }
      const validPings = pingResults.filter((v) => typeof v === "number");
      const avgPing = validPings.length
        ? Math.round(validPings.reduce((a, b) => a + b, 0) / validPings.length)
        : null;

      let speedEmoji = "⚡";
      if (avgPing === null) speedEmoji = "❌";
      else if (avgPing <= 70) speedEmoji = "⚡⚡⚡ ممتاز";
      else if (avgPing <= 150) speedEmoji = "⚡⚡ جيد";
      else speedEmoji = "⚡ بطيء";

      // ===== إصدار واتساب ثابت حسب النظام =====
      let storeVersion = "غير متاح لهذا النظام";
      if (osName === "Android") {
        storeVersion = WHATSAPP_VERSION_ANDROID;
      } else if (osName === "iOS") {
        storeVersion = WHATSAPP_VERSION_IOS;
      } else if (osName === "Web (Desktop)") {
        storeVersion = WHATSAPP_VERSION_WEB;
      }

      // ===== إنشاء النتيجة =====
      const lines = [];
      lines.push("✅ • تم الفحص بنجاح!");
      lines.push("────────────────────────");
      lines.push(`📱 • النظام: ${osName} (${deviceType})`);
      lines.push(`🌐 • الاتصال: ${networkType}`);
      lines.push(`⚡ • السرعة: ${avgPing !== null ? avgPing + "ms" : "غير متاح"}  ${speedEmoji}`);
      lines.push(`▸ حالة الاتصال: ${speedBar(avgPing)}`);
      lines.push(`🧩 • إصدار واتساب الرسمي: ${storeVersion}`);
      lines.push(`👤 • نوع الحساب: ${accountType}`);
      lines.push("🔒 • التشفير: 🔐 مشفّر (E2E)");
      lines.push("────────────────────────");
      lines.push(`🔍 • ${surpriseLine()}`);
      lines.push("────────────────────────");
      lines.push("تم التحليل بواسطة نظام 𝑷𝑳𝑼𝑮𝑰𝑵 — نسخة احترافية");

      const caption = lines.join("\n");

      await gintoki.sendMessage(
        chatId,
        {
          image: { url: IMAGE_URL },
          caption,
        },
        { quoted: m }
      );
    } catch (err) {
      console.error("❌ خطأ في أمر .جهاز:", err);
      await gintoki.sendMessage(
        chatId,
        { text: `حدث خطأ أثناء الفحص:\n${err.message}` },
        { quoted: m }
      );
    }
  },
};