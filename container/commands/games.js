// commands/games.js
const fs = require('fs');
const path = require('path');
const { prepareWAMessageMedia, generateWAMessageFromContent } = require('baileys-pro');

const DATA_DIR = path.join(__dirname, '..', 'data');
const GAMES_FILE = path.join(DATA_DIR, 'games.json');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(GAMES_FILE)) fs.writeFileSync(GAMES_FILE, JSON.stringify({}, null, 2), 'utf8');

const BOT_NAME = 'ᴘʟᴏɢɪɴ 𝐁𝐎𝐓';
const MENU_IMAGE = 'https://files.catbox.moe/cuqc9o.jpg'; // غلاف القائمة (غير إلزامي)

function safeReadGames() {
  try {
    return JSON.parse(fs.readFileSync(GAMES_FILE, 'utf8') || '{}');
  } catch {
    return {};
  }
}
function safeWriteGames(data) {
  fs.writeFileSync(GAMES_FILE, JSON.stringify(data, null, 2), 'utf8');
}

module.exports = {
  name: 'games',
  aliases: ['لعب', 'لعبتي', 'منشن', 'قائمة_الألعاب', 'ابدأ_اللعب', 'منشن_الكل', 'الالعاب'],
  category: '🎮 الألعاب',
  description: 'قائمة ألعاب تفاعلية — تسجيل، عرض، منشن، واجهة أزرار مثل الصور',

  // execute يُستدعى عندما يتم تشغيل الأمر (متوافق مع نمط البوتات المستند على Baileys-Pro)
  execute: async function ({ gintoki, chatId, m, args = [], senderId, usedPrefix = '.' , settings }) {
    try {
      const body = (m && m.body) ? m.body.trim() : '';
      const argText = args.join(' ').trim();
      const games = safeReadGames();

      // ---- أمر: .لعبتي <اسم اللعبة> ----
      if (body.startsWith(`${usedPrefix}لعبتي`) || body.startsWith(`${usedPrefix}لعب `)) {
        if (!argText) return await gintoki.sendMessage(chatId, { text: `⚠️ اكتب اسم اللعبة بعد الأمر.\nمثال:\n${usedPrefix}لعبتي فري فاير` }, { quoted: m });

        const game = argText;
        if (!games[game]) games[game] = [];
        if (games[game].includes(senderId)) {
          return await gintoki.sendMessage(chatId, { text: `✅ أنت مسجل بالفعل في لعبة *${game}*.` }, { quoted: m });
        }

        games[game].push(senderId);
        safeWriteGames(games);

        const reply = `✅ *تم تسجيلك في اللعبة بنجاح!*\n\n🎮 اللعبة: *${game}*\n👤 اللاعب: @${senderId.split('@')[0]}\n\n📌 لعمل منشن لكل اللاعبين: ${usedPrefix}منشن ${game}`;
        return await gintoki.sendMessage(chatId, { text: reply, mentions: [senderId] }, { quoted: m });
      }

      // ---- أمر: .منشن <اسم اللعبة> ----
      if (body.startsWith(`${usedPrefix}منشن `)) {
        if (!argText) return await gintoki.sendMessage(chatId, { text: `⚠️ اكتب اسم اللعبة بعد الأمر.\nمثال:\n${usedPrefix}منشن فري فاير` }, { quoted: m });

        const game = argText;
        if (!games[game] || games[game].length === 0) {
          return await gintoki.sendMessage(chatId, { text: `🚫 لا يوجد لاعبين مسجلين في *${game}* بعد.` }, { quoted: m });
        }

        const mentions = games[game].map(u => `@${u.split('@')[0]}`).join('\n');
        const text = `🎮 *لاعبو ${game}*\n\n${mentions}\n\n📊 *إجمالي اللاعبين:* ${games[game].length}`;
        return await gintoki.sendMessage(chatId, { text, mentions: games[game] }, { quoted: m });
      }

      // ---- أمر: .قائمة_الألعاب ----
      if (body === `${usedPrefix}قائمة_الألعاب` || body === `${usedPrefix}الالعاب` || body === `${usedPrefix}لعب`) {
        const keys = Object.keys(games);
        if (keys.length === 0) {
          // رسالة بسيطة عند عدم وجود ألعاب
          const emptyText = `🚫 لا توجد ألعاب مسجلة بعد.\n\nلإضافة نفسك لُعبة استخدم:\n${usedPrefix}لعبتي اسم_اللعبة`;
          return await gintoki.sendMessage(chatId, { text: emptyText }, { quoted: m });
        }

        // تجهيز الصورة (آمن)
        let media = {};
        try {
          const tmp = await prepareWAMessageMedia({ image: { url: MENU_IMAGE } }, { upload: gintoki.waUploadToServer });
          if (tmp && tmp.imageMessage) media.imageMessage = tmp.imageMessage;
        } catch (e) {
          media = {};
        }

        const caption = `🎮 *قائمة الألعاب المسجلة — ${BOT_NAME}*\n────────────────\n${keys.map((g, i) => `${i+1}. *${g}* 👥 ${games[g].length}`).join('\n')}\n────────────────\nاضغط على اسم اللعبة لعمل منشن لكل اللاعبين أو استخدم:\n${usedPrefix}منشن اسم_اللعبة`;

        // نبني صفوف (rows) لواجهة الاختيار
        const rows = keys.map(g => ({
          title: `${g}  👥 ${games[g].length}`,
          id: `${usedPrefix}منشن ${g}`
        }));

        const interactive = {
          viewOnceMessage: {
            message: {
              interactiveMessage: {
                header: media.imageMessage ? { hasMediaAttachment: true, imageMessage: media.imageMessage } : { title: `🎮 ${BOT_NAME} — قائمة الألعاب` },
                body: { text: caption },
                footer: { text: BOT_NAME },
                nativeFlowMessage: {
                  buttons: [
                    {
                      name: "single_select",
                      buttonParamsJson: JSON.stringify({
                        title: "🎯 اختر لعبة",
                        sections: [{ title: "الألعاب المسجلة", rows }]
                      })
                    },
                    {
                      name: "quick_reply",
                      buttonParamsJson: JSON.stringify({
                        display_text: "➕ إضافة لعبة",
                        id: `${usedPrefix}ابدأ_اللعب`
                      })
                    }
                  ]
                }
              }
            }
          }
        };

        const msg = generateWAMessageFromContent(chatId, interactive, { userJid: senderId, quoted: m });
        return await gintoki.relayMessage(chatId, msg.message, { messageId: msg.key && msg.key.id });
      }

      // ---- أمر: .ابدأ_اللعب (الزر أو النص) ----
      if (body === `${usedPrefix}ابدأ_اللعب` || body === `${usedPrefix}ابدأ` || body === `${usedPrefix}ابدأ_اللعب`) {
        // رسالة ترحيبية مع زر سريع لإضافة لعبة
        const text = `╭───⊷🎮 مركز الألعاب — ${BOT_NAME} ⊶───╮\n│ ✦ اهلاً بك! اضغط "➕ إضافة لعبة" لتسجل اسمك في أي لعبة.\n│ ✦ أو اكتب: ${usedPrefix}لعبتي اسم_اللعبة\n╰────────────────────────────╯`;
        const interactive = {
          viewOnceMessage: {
            message: {
              interactiveMessage: {
                header: { title: `🎮 ${BOT_NAME}` },
                body: { text },
                footer: { text: BOT_NAME },
                nativeFlowMessage: {
                  buttons: [
                    { name: "quick_reply", buttonParamsJson: JSON.stringify({ display_text: "➕ إضافة لعبة", id: `${usedPrefix}ابدأ_اضافة` }) },
                    { name: "quick_reply", buttonParamsJson: JSON.stringify({ display_text: "📋 قائمة الألعاب", id: `${usedPrefix}قائمة_الألعاب` }) }
                  ]
                }
              }
            }
          }
        };
        const msg = generateWAMessageFromContent(chatId, interactive, { userJid: senderId, quoted: m });
        return await gintoki.relayMessage(chatId, msg.message, { messageId: msg.key && msg.key.id });
      }

      // ---- زر داخلي: .ابدأ_اضافة (زر يفتح شرح) ----
      if (body === `${usedPrefix}ابدأ_اضافة`) {
        return await gintoki.sendMessage(chatId, { text: `💡 لإضافة لعبتك اكتب:\n${usedPrefix}لعبتي اسم_اللعبة\nمثال:\n${usedPrefix}لعبتي ببجي` }, { quoted: m });
      }

      // ---- أمر: .منشن_الكل أو .منشن_جميع (منشن كامل للجروب بصيغة مزخرفة) ----
      if (body === `${usedPrefix}منشن_الكل` || body === `${usedPrefix}منشن_جميع` || body === `${usedPrefix}all`) {
        try {
          const meta = await gintoki.groupMetadata(chatId);
          const participants = meta.participants || [];
          if (!participants.length) return await gintoki.sendMessage(chatId, { text: '⚠️ لا يوجد أعضاء في المجموعة.' }, { quoted: m });

          const customName = '•°•✯•𝔸.𝕥.𝕜•✯•°•🧭✨';
          const mentionList = participants.map(p => `│┊ ۬.͜ـ⚡˖ ⟨@${p.id.split('@')[0]} ⌯ ${customName}☇`).join('\n');

          const header = `╮••─๋︩︪──๋︩︪─═⊐‹💬›⊏═─๋︩︪──๋︩︪─┈☇\n╿↵ مـنـشـن جمـاعـي (${participants.length} عضـو)\n── • ◈ • ──\n${mentionList}\n╯─ׅ─๋︩︪─┈─๋︩︪─═⊐‹⚡›⊏═┈ ─๋︩︪─┈⥶`;

          return await gintoki.sendMessage(chatId, { text: header, mentions: participants.map(p => p.id) }, { quoted: m });
        } catch (err) {
          console.error('منشن_الكل خطأ:', err);
          return await gintoki.sendMessage(chatId, { text: '❌ حدث خطأ أثناء عمل منشن للكل.' }, { quoted: m });
        }
      }

      // ---- افتراضي: إذا لم يطابق شيء، لا نفعل شيئاً هنا (هذا الملف مجرد نظام الألعاب + بعض أزرار القائمة) ----
      return; // ينتهي التنفيذ بدون أخطاء

    } catch (err) {
      console.error('خطأ في أمر games.js:', err);
      try { await gintoki.sendMessage(chatId, { text: '⚠️ حدث خطأ داخلي في أمر الألعاب.' }, { quoted: m }); } catch {}
    }
  }
};