// plugins/ط.js
const fs = require("fs");
const path = require("path");

const gamesFile = path.join(__dirname, "../data/russian_games.json");

// انشئ الملف لو مش موجود
if (!fs.existsSync(gamesFile)) {
  fs.mkdirSync(path.dirname(gamesFile), { recursive: true });
  fs.writeFileSync(gamesFile, JSON.stringify({}, null, 2));
}
function readGames() {
  try { return JSON.parse(fs.readFileSync(gamesFile)); }
  catch (e) { return {}; }
}
function writeGames(obj) {
  fs.writeFileSync(gamesFile, JSON.stringify(obj, null, 2));
}

// مساعدة صغيرة للرسائل
function mentionList(arr) {
  return arr.map(p => `@${p.split("@")[0]}`).join(" , ");
}

module.exports = {
  name: "ط",
  command: "ط",
  category: "ألعاب",
  desc: "جولة المسدس الروسي: .ط انضم | .ط ب | .ط بك | .ط قائمة",

  execute: async ({ gintoki, chatId, m, args }) => {
    try {
      const cmd = (args && args[0]) ? args[0].toLowerCase() : null;
      const games = readGames();

      // تهيئة حالة الجروب لو مش موجودة
      if (!games[chatId]) {
        games[chatId] = {
          players: [],
          running: false,
          state: null // حالة اللعب عندما تبدأ
        };
      }

      const room = games[chatId];

      // ---------- SUBCOMMAND: انضم (أو الرسالة 'شارك') ----------
      if (cmd === "انضم" || cmd === "join" || (m?.message?.conversation && m.message.conversation.trim() === "شارك")) {
        if (room.running) return gintoki.sendMessage(chatId, { text: "⚠️ فيه جولة شغّالة حالياً!" });

        const user = m.sender;
        if (room.players.includes(user)) {
          return gintoki.sendMessage(chatId, { text: `⚠️ انت منضم أصلاً @${user.split("@")[0]}`, mentions: [user] });
        }

        room.players.push(user);
        writeGames(games);

        await gintoki.sendMessage(chatId, {
          text: `✅ @${user.split("@")[0]} انضم للعبة!\n👥 عدد اللاعبين الآن: ${room.players.length}/6`,
          mentions: [user]
        });

        // لو وصلوا 6 يبدأ تلقائياً
        if (room.players.length === 6) {
          return startGame(gintoki, chatId, games);
        }

        return;
      }

      // ---------- SUBCOMMAND: قائمة (عرض اللاعبين) ----------
      if (cmd === "قائمة" || cmd === "list") {
        if (room.players.length === 0) return gintoki.sendMessage(chatId, { text: "لا أحد منضم حالياً." });
        return gintoki.sendMessage(chatId, {
          text: `👥 | اللاعبين (${room.players.length}/6):\n` + room.players.map((p,i)=>`${i+1} - @${p.split("@")[0]}`).join("\n"),
          mentions: room.players
        });
      }

      // ---------- SUBCOMMAND: بك (إلغاء/مسح) ----------
      if (cmd === "بك" || cmd === "cancel") {
        // احذف تذكّر الجروب
        delete games[chatId];
        writeGames(games);
        return gintoki.sendMessage(chatId, { text: "🧹 تم إلغاء الجلسة ومسح التخزين لهذا الجروب." });
      }

      // ---------- SUBCOMMAND: ب (بدء يدوي) ----------
      if (cmd === "ب" || cmd === "start") {
        if (room.running) return gintoki.sendMessage(chatId, { text: "⚠️ الجولة شغّالة بالفعل." });
        if (room.players.length < 4) return gintoki.sendMessage(chatId, { text: "❗ لازم على الأقل 4 لاعبين لبدء." });

        return startGame(gintoki, chatId, games);
      }

      // ---------- لو ما أعطى سب-أمر: نُعطي المساعدة / تعليمات ----------
      return gintoki.sendMessage(chatId, {
        text:
`🔫 --- أوامر ط --- 
• .ط انضم  — للانضمام (أو اكتب "شارك")
• .ط قائمة — لعرض المنضمين
• .ط ب     — بدء (لو 4 أو 5 لاعبين)
• .ط بك    — إلغاء ومسح تخزين الجروب
الخاصية: يبدأ تلقائياً لو وصلوا 6 لاعبين.`
      });

    } catch (err) {
      console.log("ط.execute Error:", err);
      try { await gintoki.sendMessage(chatId, { text: "حصل خطأ، حاول مرة ثانية." }); } catch(e){}
    }
  }
};


// ------------------- دوال اللعبة -------------------
async function startGame(gintoki, chatId, gamesObj) {
  const games = gamesObj;
  const room = games[chatId];
  if (!room) return;

  // تهيئة حالة اللعبة
  const chambers = 6;
  const liveBullets = Math.floor(Math.random() * 3) + 1; // 1..3
  const state = {
    running: true,
    players: room.players.slice(), // نسخة للمشاركين
    currentIndex: 0, // من يبدأ (نستخدم الترتيب)
    chambers,
    liveBullets,
    tried: 0,
    maxAttempts: chambers,
    timestamp: Date.now()
  };

  room.running = true;
  room.state = state;
  writeGames(games);

  // تقرير من هو المشارك الحالي (target)
  const target = state.players[state.currentIndex];

  await gintoki.sendMessage(chatId, {
    text:
`🔫 --- بدأت جولة المسدس الروسي ---\n\n` +
`👥 اللاعبين:\n${state.players.map((p,i)=>`${i+1} - @${p.split("@")[0]}`).join("\n")}\n\n` +
`🎯 الدور الأول على: @${target.split("@")[0]}\n` +
`🔋 الرصاصات في الماسورة: ${chambers}\n` +
`💥 رصاصات حية: ${state.liveBullets}\n\n` +
`اختيارات اللاعب الحالي:\n` +
`1 = إطلاق على مشارك آخر (منشنه أو يختار البوت عشوائياً)\n` +
`2 = المخاطرة (تطلق على نفسك)\n\n` +
`⏳ لديك 30 ثانية للرد وإلا ينتقل الدور.`,
    mentions: state.players
  });

  // ربط مستمع الردود (الرد فقط من اللاعب الحالي مسموح أو من المشرف اللي أطلق؟ هنا نسمح اللاعب الحالي فقط)
  const listener = async (ev) => {
    try {
      if (!ev || !ev[0]) return;
      const up = ev[0];
      const msgs = up.messages ? up.messages : [up];

      for (const msg of msgs) {
        if (!msg || msg.key?.remoteJid !== chatId) continue;

        const from = msg.key.participant || msg.key.remoteJid;

        // نأخذ الحالة المحدثة من الملف (في حال تغير)
        const fresh = readGames();
        const g = fresh[chatId];
        if (!g || !g.running || !g.state) continue;
        const s = g.state;
        const currentPlayer = s.players[s.currentIndex];

        // من يقدر يرد؟ فقط currentPlayer
        if (from !== currentPlayer) continue;

        const text = msg.message?.conversation ||
                     msg.message?.extendedTextMessage?.text || "";
        if (!text) continue;

        const choice = text.trim().split(/\s+/)[0];

        if (choice === "1") {
          // خيار اطلاق على شخص آخر
          const mentionedNow = msg.message?.extendedTextMessage?.contextInfo?.mentionedJid || [];
          let victim = mentionedNow[0] || null;

          // لو ما منشن -> نختار عشوائي من اللاعبين غير اللاعب الحالي
          if (!victim) {
            const candidates = s.players.filter(p => p !== currentPlayer);
            if (candidates.length > 0) {
              victim = candidates[Math.floor(Math.random() * candidates.length)];
            }
          }

          if (!victim) {
            await gintoki.sendMessage(chatId, { text: "❗ ما لقيت ضحية متاحة لإطلاق." });
            continue;
          }

          const result = takeShot(s);
          // حفظ التغيرات
          fresh[chatId] = g;
          writeGames(fresh);

          if (result === "hit") {
            await gintoki.sendMessage(chatId, {
              text: `💥🔫 @${currentPlayer.split("@")[0]} أطلق على @${victim.split("@")[0]} => *مصيب!* \n\n☠️ تم إقصاء: @${victim.split("@")[0]}`,
              mentions: [currentPlayer, victim]
            });
            // ازالة الضحية من لائحة اللاعبين
            s.players = s.players.filter(p => p !== victim);
            // لو بقي لاعب واحد أو انتهت الشروط ننهي الجولة
            if (s.players.length <= 1) {
              await endGameCleanup(gintoki, chatId, fresh, `🏆 انتهت الجولة! الفائز: @${s.players[0]?.split("@")[0] || "لا أحد"}`, s.players);
              return;
            }
            // اذا الضحية قبل currentIndex وي affect index - نعدل index
            if (s.players.indexOf(currentPlayer) === -1) {
              // لو المتسبب نفسه انحذف (نادر)، نقل index لصيغة آمنة
              s.currentIndex = 0;
            } else {
              s.currentIndex = s.players.indexOf(currentPlayer); // يبقى الدور لنفس اللاعب بعد حذف الضحية
            }
            writeGames(fresh);
            // استمر اللعبة (لا ننهي مباشرة) — تابع الدور لنفس اللاعب بعد الإقصاء
            continue;
          } else {
            await gintoki.sendMessage(chatId, {
              text: `✅ @${currentPlayer.split("@")[0]} أطلق على @${victim.split("@")[0]} ونجا! (محاولات نُفذت: ${s.tried}/${s.maxAttempts})`,
              mentions: [currentPlayer, victim]
            });
            // انتقل الدور للاعب التالي
            advanceTurnAndNotify(gintoki, chatId);
            return;
          }

        } else if (choice === "2") {
          // مخاطرة على نفسه
          const result = takeShot(s);
          fresh[chatId] = g;
          writeGames(fresh);

          if (result === "hit") {
            await gintoki.sendMessage(chatId, {
              text: `💥🔫 @${currentPlayer.split("@")[0]} خاطر => *مصيب!* \n\n☠️ تم إقصاؤه!`,
              mentions: [currentPlayer]
            });
            // ازالة اللاعب
            s.players = s.players.filter(p => p !== currentPlayer);
            if (s.players.length <= 1) {
              await endGameCleanup(gintoki, chatId, fresh, `🏆 انتهت الجولة! الفائز: @${s.players[0]?.split("@")[0] || "لا أحد"}`, s.players);
              return;
            }
            // currentIndex تبقى كما هي (اللاعب القادم الآن نفس index لأنه انحذف current)
            if (s.currentIndex >= s.players.length) s.currentIndex = 0;
            writeGames(fresh);
            // أعلِن الدور الجديد
            advanceTurnAndNotify(gintoki, chatId);
            return;
          } else {
            await gintoki.sendMessage(chatId, {
              text: `✅ @${currentPlayer.split("@")[0]} خاطر ونجا! (محاولات نُفذت: ${s.tried}/${s.maxAttempts})`,
              mentions: [currentPlayer]
            });
            advanceTurnAndNotify(gintoki, chatId);
            return;
          }

        } else {
          await gintoki.sendMessage(chatId, { text: `ℹ️ رد بـ رقم: 1 أو 2 فقط.` });
        }
      }
    } catch (err) {
      console.log("listener error:", err);
    }
  };

  // شغّل المستمع
  gintoki.ev.on("messages.upsert", listener);

  // مؤقت عالمي لإنهاء الجولة لو طوال (مثلاً 10 دقائق) — تنظيف آمن
  setTimeout(async () => {
    const cur = readGames();
    const g = cur[chatId];
    if (!g || !g.running) return;
    await endGameCleanup(gintoki, chatId, cur, "⏱️ انتهى الوقت! الجولة أُلغيت لعدم النشاط.", g.state?.players || []);
    try { gintoki.ev.off("messages.upsert", listener); } catch(e){}
  }, 10 * 60 * 1000); // 10 دقائق
}

// ينقل الدور ويعلم المجموعة من هو التالي، أو ينهي لو ما في أحد
async function advanceTurnAndNotify(gintoki, chatId) {
  const cur = readGames();
  const g = cur[chatId];
  if (!g || !g.running || !g.state) return;
  const s = g.state;

  // إذا استنفدت كل المحاولات (عمليات tried >= maxAttempts) => نهاية الجولة
  if (s.tried >= s.maxAttempts) {
    await endGameCleanup(gintoki, chatId, cur, "🔚 انتهت الجولة: ما في طلقة حية نُفذت.", s.players);
    return;
  }

  // الانتقال لدور اللاعب التالي
  s.currentIndex = (s.currentIndex + 1) % s.players.length;
  writeGames(cur);

  const next = s.players[s.currentIndex];
  await gintoki.sendMessage(chatId, {
    text: `➡️ الدور الآن على: @${next.split("@")[0]}\nاختر: 1 أو 2`,
    mentions: [next]
  });
}

// دالة تنفيذ طلقة: ترجع "hit" أو "miss" وتحدّث الحالة s
function takeShot(s) {
  const remainingSlots = s.chambers - s.tried;
  if (remainingSlots <= 0) {
    s.tried = s.maxAttempts;
    return "miss";
  }
  const prob = s.liveBullets / remainingSlots;
  const roll = Math.random();
  s.tried = (s.tried || 0) + 1;
  if (roll < prob) {
    s.liveBullets = Math.max(0, s.liveBullets - 1);
    return "hit";
  } else {
    return "miss";
  }
}

// تنظيف ونهاية الجولة: يحذف تخزين الجروب ويبلغ النتيجة
async function endGameCleanup(gintoki, chatId, gamesObj, message, survivors) {
  // حذف حالة الجروب نهائياً
  delete gamesObj[chatId];
  writeGames(gamesObj);

  const mentions = (Array.isArray(survivors) ? survivors : []);
  await gintoki.sendMessage(chatId, {
    text: `${message}`,
    mentions
  });
}