const { generateWAMessageFromContent, prepareWAMessageMedia } = require('baileys-pro');

const XO_IMAGE = "https://files.catbox.moe/cuqc9o.jpg";
const xoGames = new Map(); // تخزين الجلسات النشطة

module.exports = {
  name: 'اكس',
  aliases: ['xo', 'إكس', 'اكس_او'],
  category: 'ألعاب',
  description: '🎮 لعبة XO تفاعلية',

  execute: async function ({ gintoki, chatId, senderId, m, usedPrefix }) {
    const tag = '@' + senderId.split('@')[0];
    const media = await prepareWAMessageMedia({ image: { url: XO_IMAGE } }, { upload: gintoki.waUploadToServer });

    const caption = `🎮 *لعبة XO (إكس أوه)*  
اختبر ذكاءك ضد أصدقائك 🧠  
ابدأ اللعبة وتحدى صديقك للفوز بثلاث رموز متتالية ❌ أو ⭕.

👥 أرسل:
${usedPrefix}اكس @شخص  
أو اضغط الزر أدناه 👇`;

    const msg = generateWAMessageFromContent(chatId, {
      viewOnceMessage: {
        message: {
          interactiveMessage: {
            header: { hasMediaAttachment: true, imageMessage: media.imageMessage },
            body: { text: caption },
            footer: { text: "🎯 لعبة XO من بوتك الذكي" },
            nativeFlowMessage: {
              buttons: [
                {
                  name: "quick_reply",
                  buttonParamsJson: JSON.stringify({
                    display_text: "🎮 بدء اللعبة",
                    id: `${usedPrefix}بدء`
                  })
                }
              ]
            }
          }
        }
      }
    }, { userJid: senderId, quoted: m });

    await gintoki.relayMessage(chatId, msg.message, { messageId: msg.key.id });
  },

  onMessage: async function ({ gintoki, chatId, m, rawText, senderId, usedPrefix }) {
    const text = rawText.trim();
    const tag = '@' + senderId.split('@')[0];

    // بدء اللعبة
    if (text === `${usedPrefix}بدء`) {
      if (xoGames.has(chatId)) {
        return gintoki.sendMessage(chatId, { text: '⚠️ توجد لعبة جارية في هذا الجروب!' });
      }

      const board = Array(9).fill('⬜');
      xoGames.set(chatId, {
        board,
        turn: senderId,
        players: [senderId],
        symbols: { [senderId]: '❌' },
        state: 'waiting'
      });

      return gintoki.sendMessage(chatId, { text: `🎮 ${tag} بدأ اللعبة!\n🔹 انتظر لاعب آخر يكتب "${usedPrefix}انضم"` });
    }

    // انضمام اللاعب الثاني
    if (text === `${usedPrefix}انضم`) {
      const game = xoGames.get(chatId);
      if (!game) return;
      if (game.players.includes(senderId)) return;
      if (game.players.length >= 2) return gintoki.sendMessage(chatId, { text: 'اللعبة ممتلئة 🎯' });

      game.players.push(senderId);
      game.symbols[senderId] = '⭕';
      game.state = 'playing';

      // عرض زر الانسحاب عند بدء اللعب
      const render = (b) => `
${b[0]}${b[1]}${b[2]}
${b[3]}${b[4]}${b[5]}
${b[6]}${b[7]}${b[8]}
`;

      const media = await prepareWAMessageMedia({ image: { url: XO_IMAGE } }, { upload: gintoki.waUploadToServer });

      const caption = `${render(game.board)}\n🎯 الدور على ${'@' + game.turn.split('@')[0]} (${game.symbols[game.turn]})`;

      const msg = generateWAMessageFromContent(chatId, {
        viewOnceMessage: {
          message: {
            interactiveMessage: {
              header: { hasMediaAttachment: true, imageMessage: media.imageMessage },
              body: { text: caption },
              footer: { text: "اضغط انسحاب لإنهاء اللعبة 🚪" },
              nativeFlowMessage: {
                buttons: [
                  {
                    name: "quick_reply",
                    buttonParamsJson: JSON.stringify({
                      display_text: "🚪 انسحاب",
                      id: `${usedPrefix}انسحاب`
                    })
                  }
                ]
              }
            }
          }
        }
      }, { userJid: senderId, quoted: m });

      await gintoki.relayMessage(chatId, msg.message, { messageId: msg.key.id });
      return;
    }

    // انسحاب أحد اللاعبين
    if (text === `${usedPrefix}انسحاب`) {
      const game = xoGames.get(chatId);
      if (!game) return gintoki.sendMessage(chatId, { text: '❌ لا توجد لعبة لتنسحب منها.' });

      xoGames.delete(chatId);
      return gintoki.sendMessage(chatId, {
        text: `🚪 ${tag} انسحب من اللعبة!\n🏆 انتهت الجولة.`,
        mentions: game.players
      });
    }

    // تحقق إن كانت اللعبة جارية
    const game = xoGames.get(chatId);
    if (!game || game.state !== 'playing') return;

    const num = parseInt(text);
    if (!num || num < 1 || num > 9) return;
    if (senderId !== game.turn) return;

    // لو المربع محجوز
    if (game.board[num - 1] !== '⬜') {
      return gintoki.sendMessage(chatId, { text: `⚠️ المربع ${num} محجوز! اختر رقم آخر.` });
    }

    const symbol = game.symbols[senderId];
    game.board[num - 1] = symbol;

    const winPatterns = [
      [0,1,2],[3,4,5],[6,7,8],
      [0,3,6],[1,4,7],[2,5,8],
      [0,4,8],[2,4,6]
    ];

    const checkWin = (b, s) => winPatterns.some(p => p.every(i => b[i] === s));
    const render = (b) => `
${b[0]}${b[1]}${b[2]}
${b[3]}${b[4]}${b[5]}
${b[6]}${b[7]}${b[8]}
`;

    if (checkWin(game.board, symbol)) {
      gintoki.sendMessage(chatId, { text: `🎉 ${tag} فاز باللعبة!\n${render(game.board)}`, mentions: game.players });
      xoGames.delete(chatId);
      return;
    }

    if (game.board.every(x => x !== '⬜')) {
      gintoki.sendMessage(chatId, { text: `🤝 تعادل!\n${render(game.board)}`, mentions: game.players });
      xoGames.delete(chatId);
      return;
    }

    // تبديل الدور
    const next = game.players.find(p => p !== senderId);
    game.turn = next;

    gintoki.sendMessage(chatId, {
      text: `${render(game.board)}\n🎯 الدور الآن على ${'@' + next.split('@')[0]} (${game.symbols[next]})`,
      mentions: game.players
    });
  }
};