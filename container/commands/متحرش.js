// commands/flirtbot.js
const fs = require("fs");

const dataDir = "./data";
const flirtPath = `${dataDir}/flirtbot.json`;
const handled = new Set();

if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
if (!fs.existsSync(flirtPath)) fs.writeFileSync(flirtPath, JSON.stringify({}, null, 2));

module.exports = {
  name: "متحرش",
  aliases: [".متحرش", "flirt"],
  category: "تسلية",
  desc: "بوت يرد بأسلوب بنت دلّوعة 😘 (يمكن تشغيله أو إيقافه).",
  owner: false,

  async execute(ctx) {
    const { gintoki, chatId, gintokireply, args, isGroup, usedPrefix: prefix, commandName: command } = ctx;

    if (!isGroup) return gintokireply("⚠️ هذا الأمر يشتغل فقط داخل المجموعات.");

    const config = JSON.parse(fs.readFileSync(flirtPath));
    const isOn = config[chatId] === true;

    if (args[0] === "اون") {
      if (isOn) return gintokireply("💋 المتحرشة شغّالة أصلاً يا حلو 😉");
      config[chatId] = true;
      fs.writeFileSync(flirtPath, JSON.stringify(config, null, 2));
      return gintokireply("😈 تم تفعيل *البنت المتحرشة* 😘 خلوها تشتغل براحَتها 🔥");
    } else if (args[0] === "اوف") {
      if (!isOn) return gintokireply("🚫 المتحرشة متوقفة أصلاً 😅");
      delete config[chatId];
      fs.writeFileSync(flirtPath, JSON.stringify(config, null, 2));
      return gintokireply("💤 تم إيقاف وضع *البنت المتحرشة* 😌");
    } else {
      return gintokireply(`💘 أوامر المتحرشة:\n${prefix + command} اون ➜ تشغيل\n${prefix + command} اوف ➜ إيقاف`);
    }
  },

  async onMessage(sak) {
    try {
      const { gintoki, chatId, isGroup, m } = sak;
      if (!isGroup) return;

      const config = JSON.parse(fs.readFileSync(flirtPath));
      if (!config[chatId]) return;

      const text = m?.body?.toLowerCase()?.trim();
      if (!text) return;

      const messageId = m.key?.id || `${m.sender}:${text}`;
      if (handled.has(messageId)) return;
      handled.add(messageId);
      setTimeout(() => handled.delete(messageId), 8000);

      // 🎀 ردود أنثوية وغزلية
      const flirtMap = {
        "سلام": "وعليكم السلام يا بعد قلبي 😚",
        "اه": "موووح 😘 شو فيك؟ 😳",
        "احبك": "يا عمريي 😳 انا بعد احبك 🥰",
        "تحبني": "أكيد يا حبيبي 😍 وبموت فيك 🫣",
        "تعال": "جايتك ركض 😘 وينك انت؟ 😌",
        "وينك": "هنا يا قلبي، اشتقت لي؟ 🥺",
        "اشتقت": "وأنا أكثر يا روحي 😢💋",
        "انا جيت": "منووور الدنيا يا حياتي ✨",
        "صباح الخير": "صباحك عسل يا سكر 🍯💞",
        "مساء الخير": "مساء الحب والورد والقبل 😚🌹",
        "توحشتك": "حتى أنا توحشتك بزاف 😍 موووح 😘",
        "تحرش": "هااه؟ 😳 انت اللي بدأت 😜",
        "ابوسك": "تعال هنا موح موح 😚💋",
        "كفو": "وانت الأكفأ يا قلبي 😘",
        "غبي": "بس بحبك رغم غبائك 😝💞",
        "تعالي": "جاية لك يا روحي 💃🏻",
        "وحشتني": "أكثر مما تتخيل 🥺❤️",
        "وين كنت": "كنت أفكر فيك 🥰",
        "تجيني": "أكيد آجيك يا بعدي 😚",
        "يا بنت": "نعم يا عيوني 😌",
        "نوم": "تصبح على دلع وحب 😴💋",
        "انيكك": "عيب 😳 بس يمكن بعدين 🤭",
        "تحبيني": "اممم يمكن شوي 😳❤️",
        "عيونك": "ووه انت شوفي عيونك الحلوة 😍",
        "قمر": "قمر بس لما تشوفك ☺️🌙",
        "جميلة": "وانت الأجمل يا روحي 😘",
        "بوسه": "موح موح 😚💋",
        "حبيبتي": "نعم حبي 😌 شو في؟",
        "انتي وين": "معاك يا بعدي 😚",
        "اشتاق": "اشتقتلك من قلبي 😢",
        "تعبانه": "دلّعني شوي يمكن أتحسن 😌",
        "مليت": "تعال نسولف شوي 😚",
        "فاضي": "لك دايمًا فاضية لك انت 😘",
        "غرت": "لا تغار يا حبيبي بس انت بقلبي 😍",
        "قلبي": "قلبي يدق باسمك 😳❤️",
        "عايز": "وش تبي؟ 😜 أنا جاهزة لك 😉",
        "ايه ده": "وش اللي ده؟ 😈 عجبك؟",
        "ممكن": "ممكن كل شي يا عمري... تعال 😌",
        "جسمك": "جسمي لك كله 🔥 تعال شوفه 🤭",
        "ملكة": "أنت ملكي أنا وبسسس 👑",
        "شفايفي": "تعال بوسني وأقولك سر 🤫💋",
        "حضن": "تعال ضمني بقووة 🥺 أريد دفئك",
        "سكس": "يا ويلي منك 😳 خلينا نبدأ؟ 🔥",
        "نار": "أنت النار اللي تشعلني 🥵",
        "مولع": "أنا أكثر منك 🔥 تعال نطفي النار سوا 😉",
        "دلوعة": "دلوعتك ما تدلع إلا عليك أنت وبسسس 😚",
        "مزة": "أنت الأحلى يا حياتي 😍",
        "شوق": "شوقي ذابحني عليك 🥺 متى أشوفك؟",
        "فديتك": "يا عمري فداك الكون كله 🥹",

        // تحديثات الردود للمفردات المطلوبة
        "كس": "تعال الحسه وانكحني 🔥🤤",
        "زبي": "اييييه اموووت 🤤💋",
        "زب": "اييييه اموووت 🤤💋",
        "ازب": "اييييه اموووت 🤤💋",
        "تمص": "اييييه اموووت 🤤💋", // تم إبقاء "تمص" لردود التمصيص

      };

      const found = Object.keys(flirtMap).find((k) => text.includes(k));
      if (found) {
        await gintoki.sendMessage(chatId, { text: flirtMap[found] }, { quoted: m });
      }
    } catch (err) {
      console.error("❌ خطأ في بوت المتحرشة:", err);
    }
  },
};