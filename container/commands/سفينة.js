const fs = require('fs');
const path = require('path');

// وظائف المساعدة للعبة الباتلشيب
function generateBoard() {
  return Array(5).fill().map(() => Array(5).fill('🌊'));
}

function placeShipsRandomly(board) {
  let shipsPlaced = 0;
  while (shipsPlaced < 3) {
    const x = Math.floor(Math.random() * 5);
    const y = Math.floor(Math.random() * 5);
    if (board[y][x] === '🌊') {
      board[y][x] = '🚢';
      shipsPlaced++;
    }
  }
}

function displayBoard(board, showShips = false) {
  let boardStr = '⬛0️⃣1️⃣2️⃣3️⃣4️⃣\n';
  for (let i = 0; i < 5; i++) {
    boardStr += `${i}️⃣`;
    for (let j = 0; j < 5; j++) {
      boardStr += showShips ? board[i][j] : (board[i][j] === '🚢' ? '🌊' : board[i][j]);
    }
    boardStr += '\n';
  }
  return boardStr;
}

function isBoardDestroyed(board) {
  return !board.some(row => row.includes('🚢'));
}

// أمر بدء اللعبة
module.exports = {
  name: 'سفينة',
  aliases: ['باتلشيب', 'battleship', 'معركة'],
  description: '⚔️ بدء لعبة باتل شيب مع لاعب آخر',
  category: 'الألعاب',

  async execute({ gintoki, m, chatId, senderId, args }) {
    try {
      // التحقق من أن الأمر في مجموعة
      if (!chatId.endsWith('@g.us')) {
        return m.reply('❌ هذه اللعبة تعمل فقط في المجموعات!');
      }

      // الحصول على اللاعب المذكور
      const mentionedJid = m?.message?.extendedTextMessage?.contextInfo?.mentionedJid;

      if (!mentionedJid || mentionedJid.length === 0) {
        return m.reply('❌ يرجى تحديد لاعب باستخدام @مثال\nمثال: `.سفينة @صديقك`');
      }

      const player1 = senderId;
      const player2 = mentionedJid[0];

      // التحقق من عدم ذكر النفس
      if (player1 === player2) {
        return m.reply('❌ لا يمكنك لعب اللعبة مع نفسك!');
      }

      // التحقق من وجود لعبة نشطة
      if (global.battleshipGame) {
        return m.reply('⚠️ هناك لعبة نشطة حالياً! انتظر حتى تنتهي.');
      }

      // إنشاء اللوحات
      const board1 = generateBoard();
      const board2 = generateBoard();
      placeShipsRandomly(board1);
      placeShipsRandomly(board2);

      // حفظ بيانات اللعبة
      global.battleshipGame = {
        chatId,
        players: [player1, player2],
        boards: { 
          [player1]: board1, 
          [player2]: board2 
        },
        attacks: {
          [player1]: generateBoard(),
          [player2]: generateBoard()
        },
        currentPlayer: player1,
        shipsRemaining: {
          [player1]: 3,
          [player2]: 3
        },
        startTime: Date.now()
      };

      // إرسال رسالة بدء اللعبة
      await m.reply(
        `⚔️ *بدأت معركة السفن!* 🚢\n\n` +
        `🔹 اللاعب 1: @${player1.split('@')[0]}\n` +
        `🔹 اللاعب 2: @${player2.split('@')[0]}\n\n` +
        `🎯 *طريقة اللعب:*\n` +
        `• استخدم الأمر: \`.قصف X Y\`\n` +
        `• مثال: \`.قصف 3 2\`\n` +
        `• الإحداثيات من 0 إلى 4\n\n` +
        `💡 *ملاحظات مهمة:*\n` +
        `• كل لاعب لديه 3 سفن مخفية\n` +
        `• الهدف هو تدمير جميع سفن الخصم\n` +
        `• 🚢 = سفينة, 💥 = إصابة, ❌ = خطأ\n\n` +
        `🎮 *دور البداية:* @${player1.split('@')[0]}`,
        { mentions: [player1, player2] }
      );

    } catch (error) {
      console.error('❌ خطأ في بدء لعبة السفينة:', error);
      await m.reply('❌ حدث خطأ أثناء بدء اللعبة. حاول مرة أخرى.');
    }
  }
};

// أمر الهجوم (يجب وضعه في ملف منفصل أو دمج الأوامر)
// هذا مثال لكيفية دمج الأمرين في نظام واحد
const attackCommand = {
  name: 'قصف',
  aliases: ['ضرب', 'هجوم'],
  description: '🎯 هجوم على الخصم بإحداثيات X Y في لعبة الباتلشيب',
  category: 'الألعاب',

  async execute({ gintoki, m, chatId, senderId, args }) {
    try {
      // التحقق من وجود لعبة نشطة
      if (!global.battleshipGame) {
        return m.reply('⚠️ لا توجد لعبة نشطة! ابدأ لعبة جديدة بأمر `.سفينة @لاعب`');
      }

      const game = global.battleshipGame;
      
      // التحقق من أن اللاعب مشارك في اللعبة
      if (!game.players.includes(senderId)) {
        return m.reply('🚫 أنت لست مشاركًا في هذه اللعبة!');
      }

      // التحقق من دور اللاعب
      if (senderId !== game.currentPlayer) {
        const currentPlayer = game.currentPlayer.split('@')[0];
        return m.reply(`⏳ ليس دورك الآن! الدور لـ @${currentPlayer}`, {
          mentions: [game.currentPlayer]
        });
      }

      // معالجة الإحداثيات من النص
      const input = m?.message?.conversation || m?.message?.extendedTextMessage?.text || '';
      const coords = input.match(/(\d+)\s+(\d+)/);
      
      if (!coords) {
        return m.reply('❌ استخدم: `.قصف X Y`\nمثال: `.قصف 3 2`');
      }

      const x = parseInt(coords[1]);
      const y = parseInt(coords[2]);
      
      // التحقق من صحة الإحداثيات (0-4)
      if (x < 0 || x > 4 || y < 0 || y > 4) {
        return m.reply('❌ الإحداثيات يجب أن تكون بين 0 و 4!');
      }

      const opponentId = game.players.find(p => p !== senderId);
      const opponentBoard = game.boards[opponentId];
      const playerAttacks = game.attacks[senderId];

      // التحقق من أن الخلية لم تُقصف مسبقاً
      if (playerAttacks[y][x] !== '🌊') {
        return m.reply('❌ هذه الخلية تم قصفها مسبقًا!');
      }

      // تنفيذ الهجوم
      let result;
      let hit = false;
      
      if (opponentBoard[y][x] === '🚢') {
        result = '💥 *إصابة مباشرة!*';
        playerAttacks[y][x] = '🔥';
        opponentBoard[y][x] = '🔥';
        hit = true;
        
        // تحديث عدد السفن المتبقية
        game.shipsRemaining[opponentId]--;
      } else {
        result = '🌊 *إصابة مائية!*';
        playerAttacks[y][x] = '❌';
      }

      // إرسال نتيجة الهجوم
      await m.reply(
        `${result}\n\n` +
        `🎯 لوحة هجماتك:\n${displayBoard(playerAttacks)}\n\n` +
        `📍 الإحداثيات: (${x}, ${y})\n` +
        `🚢 السفن المتبقية للخصم: ${game.shipsRemaining[opponentId]}/3`
      );

      // التحقق من الفوز
      if (isBoardDestroyed(opponentBoard) || game.shipsRemaining[opponentId] === 0) {
        await m.reply(
          `🎉 *فوز ساحق!*\n\n` +
          `🏆 الفائز: @${senderId.split('@')[0]}\n` +
          `🎯 الخاسر: @${opponentId.split('@')[0]}\n\n` +
          `💥 تم تدمير جميع السفن!`,
          { mentions: [senderId, opponentId] }
        );
        
        // إنهاء اللعبة
        delete global.battleshipGame;
        return;
      }

      // تغيير الدور
      game.currentPlayer = opponentId;
      
      await m.reply(
        `🔄 تم تغيير الدور\n\n` +
        `🎯 الدور الآن لـ: @${opponentId.split('@')[0]}\n` +
        `💡 استخدم الأمر: \`.قصف X Y\`\n` +
        `📌 مثال: \`.قصف 2 4\``,
        { mentions: [opponentId] }
      );

    } catch (error) {
      console.error('❌ خطأ في أمر القصف:', error);
      await m.reply('❌ حدث خطأ أثناء تنفيذ الهجوم. حاول مرة أخرى.');
    }
  }
};

// إذا كنت تريد ملف واحد فقط، يمكنك تصدير كلا الأمرين هكذا:
module.exports = [
  {
    name: 'سفينة',
    aliases: ['باتلشيب', 'battleship', 'معركة'],
    description: '⚔️ بدء لعبة باتل شيب مع لاعب آخر',
    category: 'الألعاب',
    execute: module.exports.execute
  },
  attackCommand
];