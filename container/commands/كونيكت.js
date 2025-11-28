const fs = require('fs');
const path = require('path');

module.exports = {
  name: 'كونيكت',
  aliases: ['connect', 'لعبة', 'connect4'],
  description: '🎮 لعبة كونيكت 4 متعددة اللاعبين مع نظام النقاط',
  category: 'الألعاب',

  async execute({ gintoki, m, chatId, senderId, args }) {
    try {
      const DATA_DIR = path.join(__dirname, '..', 'data');
      const POINTS_FILE = path.join(DATA_DIR, 'points.json');

      if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
      if (!fs.existsSync(POINTS_FILE)) fs.writeFileSync(POINTS_FILE, JSON.stringify({}, null, 2));

      // تعريف المتغيرات العامة للعبة
      const games = {};
      const timeouts = {};

      const ROWS = 6;
      const COLS = 7;
      const EMPTY = '⚪';
      const P1_SYMBOL = '🔴';
      const P2_SYMBOL = '🔵';
      const TURN_SECONDS = 120;

      // وظائف المساعدة
      function loadPoints() {
        try { return JSON.parse(fs.readFileSync(POINTS_FILE)); } catch { return {}; }
      }

      function savePoints(obj) { 
        fs.writeFileSync(POINTS_FILE, JSON.stringify(obj, null, 2)); 
      }

      function createBoard() {
        return Array.from({ length: ROWS }, () => Array(COLS).fill(EMPTY));
      }

      function renderBoard(board) {
        return board.map(row => row.join(' ')).join('\n') + '\n\n1️⃣ 2️⃣ 3️⃣ 4️⃣ 5️⃣ 6️⃣ 7️⃣';
      }

      function dropPiece(board, colIndex, symbol) {
        for (let r = ROWS - 1; r >= 0; r--) {
          if (board[r][colIndex] === EMPTY) {
            board[r][colIndex] = symbol;
            return r;
          }
        }
        return -1;
      }

      function checkWin(board, symbol) {
        // أفقي
        for (let r = 0; r < ROWS; r++) {
          for (let c = 0; c <= COLS - 4; c++) {
            if (board[r][c] === symbol && board[r][c+1] === symbol && board[r][c+2] === symbol && board[r][c+3] === symbol) return true;
          }
        }
        // عمودي
        for (let c = 0; c < COLS; c++) {
          for (let r = 0; r <= ROWS - 4; r++) {
            if (board[r][c] === symbol && board[r+1][c] === symbol && board[r+2][c] === symbol && board[r+3][c] === symbol) return true;
          }
        }
        // قطري \
        for (let r = 0; r <= ROWS - 4; r++) {
          for (let c = 0; c <= COLS - 4; c++) {
            if (board[r][c] === symbol && board[r+1][c+1] === symbol && board[r+2][c+2] === symbol && board[r+3][c+3] === symbol) return true;
          }
        }
        // قطري /
        for (let r = 3; r < ROWS; r++) {
          for (let c = 0; c <= COLS - 4; c++) {
            if (board[r][c] === symbol && board[r-1][c+1] === symbol && board[r-2][c+2] === symbol && board[r-3][c+3] === symbol) return true;
          }
        }
        return false;
      }

      function startTurnTimer(chatId) {
        if (timeouts[chatId]) clearTimeout(timeouts[chatId]);
        timeouts[chatId] = setTimeout(async () => {
          const g = games[chatId];
          if (!g || !g.started) return;
          const loserIndex = g.turnIndex;
          const winnerIndex = 1 - loserIndex;
          const winnerJid = g.players[winnerIndex];

          const pts = loadPoints();
          pts[winnerJid] = (pts[winnerJid] || 0) + 200;
          savePoints(pts);

          await gintoki.sendMessage(chatId, {
            text: `⌛ انتهى وقت الدور (2 دقيقة)!\n@${winnerJid.split('@')[0]} فاز بالانقضاء.\n🎉 حصل على 200 نقطة. رصيده الآن: ${pts[winnerJid]}`,
            mentions: [winnerJid]
          });

          cleanupGame(chatId);
        }, TURN_SECONDS * 1000);
      }

      function cleanupGame(chatId) {
        try {
          const g = games[chatId];
          if (g?.listener) {
            // إزالة المستمع إذا كان موجوداً
            gintoki.ev.off('messages.upsert', g.listener);
          }
        } catch (e) {}
        delete games[chatId];
        if (timeouts[chatId]) { 
          clearTimeout(timeouts[chatId]); 
          delete timeouts[chatId]; 
        }
      }

      // الحصول على النص من الرسالة
      function getTextFromMsg(msg) {
        return (msg?.message?.conversation ||
                msg?.message?.extendedTextMessage?.text ||
                msg?.message?.imageMessage?.caption ||
                msg?.message?.videoMessage?.caption || '').toString().trim();
      }

      // التعامل مع الأمر الرئيسي
      const text = m?.message?.conversation || m?.message?.extendedTextMessage?.text || '';
      const command = text.toLowerCase().trim();

      // إنشاء لعبة جديدة
      if (!games[chatId] && (command === '.كونيكت' || command === 'كونيكت')) {
        games[chatId] = {
          players: [senderId, null],
          board: createBoard(),
          turnIndex: 0,
          started: false,
          listener: null
        };

        // إنشاء مستمع للرسائل
        const listener = async (ev) => {
          if (ev.type !== 'notify') return;
          const message = ev.messages[0];
          if (!message || !message.message) return;
          if (message.key.remoteJid !== chatId) return;

          const msgText = getTextFromMsg(message).toLowerCase();
          const who = message.key.participant || message.key.remoteJid;
          const game = games[chatId];
          if (!game) return;

          // حذف الجلسة
          if (msgText === 'حذفكونيكت' || msgText === '.حذفكونيكت') {
            await gintoki.sendMessage(chatId, {
              text: `🗑️ تم حذف جلسة كونيكت بواسطة @${who.split('@')[0]}.`,
              mentions: [who]
            }, { quoted: message });
            cleanupGame(chatId);
            return;
          }

          // انسحاب اللاعب
          if (msgText === 'انسحاب' || msgText === '.انسحاب') {
            const idx = game.players.findIndex(p => p === who);
            if (idx === -1) {
              await gintoki.sendMessage(chatId, { text: '❗ أنت غير مشارك في هذه اللعبة.' }, { quoted: message });
              return;
            }
            const other = game.players[1 - idx];
            if (!other) {
              await gintoki.sendMessage(chatId, { text: `🏳️ @${who.split('@')[0]} انسحب. تم إلغاء الجلسة.`, mentions: [who] }, { quoted: message });
              cleanupGame(chatId);
              return;
            }

            const pts = loadPoints();
            pts[other] = (pts[other] || 0) + 200;
            savePoints(pts);

            await gintoki.sendMessage(chatId, {
              text: `🏳️ انسحب @${who.split('@')[0]}!\n🏆 الفائز: @${other.split('@')[0]}\n🎉 تلقى 200 نقطة (رصيده الآن: ${pts[other]})`,
              mentions: [other]
            }, { quoted: message });

            cleanupGame(chatId);
            return;
          }

          // الانضمام
          if (!game.started && (msgText === 'انضم' || msgText === '.انضم' || msgText === 'join')) {
            if (who === game.players[0]) {
              await gintoki.sendMessage(chatId, { text: '❌ لا يمكنك الانضمام للعبة التي أنشأتها.' }, { quoted: message });
              return;
            }
            if (game.players[1]) {
              await gintoki.sendMessage(chatId, { text: '⚠️ لاعب آخر انضم بالفعل.' }, { quoted: message });
              return;
            }

            game.players[1] = who;
            game.started = true;
            game.turnIndex = 0;
            startTurnTimer(chatId);

            await gintoki.sendMessage(chatId, {
              text: `✅ تم بدء لعبة كونيكت بين @${game.players[0].split('@')[0]} و @${game.players[1].split('@')[0]}.\n\n${renderBoard(game.board)}\n🔴 @${game.players[0].split('@')[0]}  —  🔵 @${game.players[1].split('@')[0]}\n⏳ مدة الدور: دقيقتان (120 ثانية)\nدور الآن: @${game.players[game.turnIndex].split('@')[0]}`,
              mentions: [game.players[0], game.players[1]]
            }, { quoted: message });

            return;
          }

          if (!game.started) return;

          // التعامل مع الحركات
          const num = parseInt(msgText);
          if (!num || num < 1 || num > 7) {
            if (!isNaN(Number(msgText))) {
              await gintoki.sendMessage(chatId, { text: '❗ اختر رقم من 1 إلى 7 فقط!', mentions: [who] }, { quoted: message });
            }
            return;
          }

          const expected = game.players[game.turnIndex];
          if (who !== expected) {
            await gintoki.sendMessage(chatId, { text: '⛔ ليس دورك الآن!', mentions: [who] }, { quoted: message });
            return;
          }

          const colIdx = num - 1;
          const symbol = game.turnIndex === 0 ? P1_SYMBOL : P2_SYMBOL;
          const row = dropPiece(game.board, colIdx, symbol);
          if (row === -1) {
            await gintoki.sendMessage(chatId, { text: '❗ هذا العمود ممتلئ، اختر رقم آخر من 1 إلى 7.', mentions: [who] }, { quoted: message });
            return;
          }

          const boardText = renderBoard(game.board);

          if (checkWin(game.board, symbol)) {
            const winnerJid = game.players[game.turnIndex];
            const pts = loadPoints();
            pts[winnerJid] = (pts[winnerJid] || 0) + 200;
            savePoints(pts);

            await gintoki.sendMessage(chatId, {
              text: `🏆 انتهت اللعبة!\n${boardText}\n\nالفائز: @${winnerJid.split('@')[0]}\n🎉 حصل على 200 نقطة. رصيده الآن: ${pts[winnerJid]}`,
              mentions: [winnerJid]
            }, { quoted: message });

            cleanupGame(chatId);
            return;
          }

          if (game.board.every(r => r.every(c => c !== EMPTY))) {
            await gintoki.sendMessage(chatId, { text: `⚠️ انتهت اللعبة بتعادل.\n${boardText}`, mentions: [game.players[0], game.players[1]] }, { quoted: message });
            cleanupGame(chatId);
            return;
          }

          game.turnIndex = 1 - game.turnIndex;
          startTurnTimer(chatId);

          await gintoki.sendMessage(chatId, {
            text: `${boardText}\n\n⏳ الدور على: @${game.players[game.turnIndex].split('@')[0]}\nمدة الدور: دقيقتان (120 ثانية)`,
            mentions: [game.players[0], game.players[1]]
          }, { quoted: message });

        };

        games[chatId].listener = listener;
        gintoki.ev.on('messages.upsert', listener);

        await gintoki.sendMessage(chatId, {
          text: `✅ تم إنشاء جلسة كونيكت!
🔴 منشئ الجلسة: @${senderId.split('@')[0]}
🔵 اللاعب الثاني: (في انتظار الانضمام)
📩 كيف تنضم: اكتب "انضم" أو ".انضم"
📌 بعد الانضمام: ارسل رقم العمود (1 - 7) بدون بادئة لوضع قطعتك.
⏳ مدة الدور: دقيقتان (120 ثانية)`,
          mentions: [senderId]
        }, { quoted: m });

        return;
      }

      // التعامل مع الأوامر المباشرة
      const game = games[chatId];
      if (!game) return;

      if (command === 'حذفكونيكت' || command === '.حذفكونيكت') {
        await gintoki.sendMessage(chatId, { 
          text: `🗑️ تم حذف جلسة كونيكت بواسطة @${senderId.split('@')[0]}.`, 
          mentions: [senderId] 
        });
        cleanupGame(chatId);
        return;
      }

      if (command === 'انسحاب' || command === '.انسحاب') {
        const idx = game.players.findIndex(p => p === senderId);
        if (idx === -1) {
          await gintoki.sendMessage(chatId, { text: '❗ أنت غير مشارك في هذه اللعبة.' }, { quoted: m });
          return;
        }
        const other = game.players[1 - idx];
        if (!other) {
          await gintoki.sendMessage(chatId, { text: `🏳️ @${senderId.split('@')[0]} انسحب. تم إلغاء الجلسة.`, mentions: [senderId] }, { quoted: m });
          cleanupGame(chatId);
          return;
        }
        const pts = loadPoints();
        pts[other] = (pts[other] || 0) + 200;
        savePoints(pts);
        await gintoki.sendMessage(chatId, { 
          text: `🏳️ انسحب @${senderId.split('@')[0]}!\n🏆 الفائز: @${other.split('@')[0]}\n🎉 تلقى 200 نقطة.`, 
          mentions: [other] 
        }, { quoted: m });
        cleanupGame(chatId);
        return;
      }

      // التعامل مع الحركات المباشرة
      if (game.started) {
        const possibleNum = parseInt(command);
        if (possibleNum >= 1 && possibleNum <= 7) {
          const who = senderId;
          const expected = game.players[game.turnIndex];
          if (who !== expected) {
            await gintoki.sendMessage(chatId, { text: '⛔ ليس دورك الآن!', mentions: [who] }, { quoted: m });
            return;
          }
          const colIdx = possibleNum - 1;
          const symbol = game.turnIndex === 0 ? P1_SYMBOL : P2_SYMBOL;
          const row = dropPiece(game.board, colIdx, symbol);
          if (row === -1) {
            await gintoki.sendMessage(chatId, { text: '❗ هذا العمود ممتلئ، اختر آخر من 1 إلى 7.', mentions: [who] }, { quoted: m });
            return;
          }

          const boardText = renderBoard(game.board);

          if (checkWin(game.board, symbol)) {
            const winnerJid = game.players[game.turnIndex];
            const pts = loadPoints();
            pts[winnerJid] = (pts[winnerJid] || 0) + 200;
            savePoints(pts);
            await gintoki.sendMessage(chatId, { 
              text: `🏆 انتهت اللعبة!\n${boardText}\n\nالفائز: @${winnerJid.split('@')[0]}\n🎉 حصل على 200 نقطة.`, 
              mentions: [winnerJid] 
            }, { quoted: m });
            cleanupGame(chatId);
            return;
          }

          if (game.board.every(r => r.every(c => c !== EMPTY))) {
            await gintoki.sendMessage(chatId, { 
              text: `⚠️ انتهت اللعبة بتعادل.\n${boardText}`, 
              mentions: [game.players[0], game.players[1]] 
            }, { quoted: m });
            cleanupGame(chatId);
            return;
          }

          game.turnIndex = 1 - game.turnIndex;
          startTurnTimer(chatId);
          await gintoki.sendMessage(chatId, { 
            text: `${boardText}\n\n⏳ الدور على: @${game.players[game.turnIndex].split('@')[0]}`, 
            mentions: [game.players[0], game.players[1]] 
          }, { quoted: m });
          return;
        } else {
          if (!isNaN(Number(command))) {
            await gintoki.sendMessage(chatId, { text: '❗ اختر رقم من 1 إلى 7 فقط!', mentions: [senderId] }, { quoted: m });
          }
        }
      }

    } catch (err) {
      console.error('❌ خطأ في لعبة كونيكت:', err);
      await gintoki.sendMessage(chatId, { 
        text: '❌ حدث خطأ أثناء معالجة اللعبة. حاول مرة أخرى.' 
      }, { quoted: m });
    }
  }
};