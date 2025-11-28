// room.js
// 🏠 نظام غرف افتراضية داخل واتساب - آمن ضد الأخطاء ومتكامل

const fs = require('fs');
const path = require('path');

// ====================== 🧱 إعداد الملفات ======================
const DATA_PATH = path.join(__dirname, '../data/rooms.json');
const BANNED_PATH = path.join(__dirname, '../data/banned.json');

// تأمين وجود الملفات
function safeInitFile(filePath, defaultData) {
  try {
    if (!fs.existsSync(path.dirname(filePath))) {
      fs.mkdirSync(path.dirname(filePath), { recursive: true });
    }
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, JSON.stringify(defaultData, null, 2));
    }
  } catch (err) {
    console.error('⚠️ خطأ أثناء إنشاء ملف:', filePath, err.message);
  }
}

safeInitFile(DATA_PATH, { rooms: {}, userRoom: {} });
safeInitFile(BANNED_PATH, {});

// قراءة قاعدة البيانات بأمان
function readDB() {
  try {
    const raw = fs.readFileSync(DATA_PATH, 'utf8');
    return JSON.parse(raw || '{}');
  } catch (err) {
    console.error('⚠️ فشل قراءة rooms.json:', err.message);
    return { rooms: {}, userRoom: {} };
  }
}

// كتابة قاعدة البيانات بأمان
function writeDB(db) {
  try {
    fs.writeFileSync(DATA_PATH, JSON.stringify(db, null, 2));
    return true;
  } catch (err) {
    console.error('⚠️ فشل حفظ rooms.json:', err.message);
    return false;
  }
}

// ====================== 📤 إرسال الرسائل ======================
async function sendText(sock, chatId, text, quoted) {
  try {
    if (sock && typeof sock.sendMessage === 'function') {
      await sock.sendMessage(chatId, { text }, { quoted });
    } else if (sock && typeof sock.relayMessage === 'function') {
      await sock.relayMessage(chatId, { message: { conversation: text } }, {});
    } else {
      console.warn('⚠️ لم يتم العثور على دالة إرسال صحيحة — النص:', text);
    }
  } catch (e) {
    console.error('⚠️ خطأ أثناء إرسال الرسالة:', e?.message || e);
  }
}

// ====================== 🧩 تنفيذ الأمر ======================
module.exports = {
  name: 'room',
  aliases: ['غرفة', 'room'],
  description: 'إنشاء ودخول وخروج من غرف افتراضية داخل الشات (آمن ضد الأخطاء).',

  async execute({ sock, msg, args, from, sender, isAdmin }) {
    try {
      args = Array.isArray(args) ? args : (typeof args === 'string' ? args.split(/\s+/) : []);
      from = from || (msg?.key?.remoteJid) || '';
      sender = sender || (msg?.key?.participant) || 'unknown';
      isAdmin = !!isAdmin;

      const db = readDB();
      const sub = (args[0] || '').toLowerCase();
      const save = () => writeDB(db);

      // ✅ CREATE
      if (sub === 'create' || sub === 'انشئ') {
        const roomName = args[1];
        if (!roomName) return sendText(sock, from, 'استخدام: .room create <اسم_الغرفة>');
        if (db.rooms[roomName]) return sendText(sock, from, `الغرفة "${roomName}" موجودة بالفعل.`);
        db.rooms[roomName] = { name: roomName, owner: sender, members: [], locked: false, password: null, description: 'غرفة فارغة' };
        save();
        return sendText(sock, from, `تم إنشاء الغرفة "${roomName}". استخدم .room enter ${roomName} للدخول.`);
      }

      // 🚪 ENTER
      if (sub === 'enter' || sub === 'ادخل') {
        const roomName = args[1];
        if (!roomName) return sendText(sock, from, 'استخدام: .room enter <اسم_الغرفة>');
        const room = db.rooms[roomName];
        if (!room) return sendText(sock, from, `لا توجد غرفة باسم "${roomName}".`);
        if (room.locked && !(isAdmin || sender === room.owner)) {
          const pass = args[2];
          if (room.password && room.password !== pass) {
            return sendText(sock, from, `الغرفة مقفلة بكلمة مرور. للدخول اكتب: .room enter ${roomName} <كلمة_المرور>`);
          }
        }
        if (!room.members.includes(sender)) room.members.push(sender);
        db.userRoom[sender] = roomName;
        save();
        return sendText(sock, from, `✅ دخلت الغرفة "${roomName}". اكتب .room exit للخروج.`);
      }

      // 🏃 EXIT
      if (sub === 'exit' || sub === 'خروج' || sub === 'اخرج') {
        const myRoom = db.userRoom[sender];
        if (!myRoom) return sendText(sock, from, 'أنت لست داخل أي غرفة.');
        const room = db.rooms[myRoom];
        if (room) room.members = room.members.filter(m => m !== sender);
        delete db.userRoom[sender];
        save();
        return sendText(sock, from, `🚪 خرجت من الغرفة "${myRoom}".`);
      }

      // 🔒 LOCK
      if (sub === 'lock' || sub === 'قفل') {
        const roomName = args[1];
        const pass = args[2] || null;
        if (!roomName) return sendText(sock, from, 'استخدام: .room lock <اسم_الغرفة> [كلمة_مرور]');
        const room = db.rooms[roomName];
        if (!room) return sendText(sock, from, `لا توجد غرفة "${roomName}".`);
        if (!(isAdmin || sender === room.owner)) return sendText(sock, from, 'فقط المالك أو الأدمن يستطيع قفلها.');
        room.locked = true;
        room.password = pass;
        save();
        return sendText(sock, from, `🔒 تم قفل الغرفة "${roomName}". ${pass ? `كلمة المرور: ${pass}` : ''}`);
      }

      // 🔓 UNLOCK
      if (sub === 'unlock' || sub === 'فتح') {
        const roomName = args[1];
        if (!roomName) return sendText(sock, from, 'استخدام: .room unlock <اسم_الغرفة>');
        const room = db.rooms[roomName];
        if (!room) return sendText(sock, from, `لا توجد غرفة "${roomName}".`);
        if (!(isAdmin || sender === room.owner)) return sendText(sock, from, 'فقط المالك أو الأدمن يستطيع فتحها.');
        room.locked = false;
        room.password = null;
        save();
        return sendText(sock, from, `🔓 تم فتح الغرفة "${roomName}".`);
      }

      // 🧾 INFO
      if (sub === 'info' || sub === 'معلومات') {
        const roomName = args[1] || db.userRoom[sender];
        if (!roomName) return sendText(sock, from, 'استخدام: .room info <اسم_الغرفة>');
        const room = db.rooms[roomName];
        if (!room) return sendText(sock, from, `لا توجد غرفة "${roomName}".`);
        const members = room.members.join('\n') || 'لا يوجد أعضاء.';
        return sendText(sock, from, `📘 معلومات الغرفة "${roomName}":\nالمالك: ${room.owner}\nمقفلة: ${room.locked}\nعدد الأعضاء: ${room.members.length}\n${members}`);
      }

      // 🎮 PLAYSTORE (محاكاة)
      if (sub === 'playstore' || sub === 'play') {
        const myRoom = db.userRoom[sender];
        if (!myRoom) return sendText(sock, from, 'ادخل غرفة أولاً.');
        const apps = [
          { name: 'MiniGames', desc: 'ألعاب بسيطة داخل الغرفة', id: 'com.example.minigames' },
          { name: 'ThemeStore', desc: 'تخصيص الثيمات', id: 'com.example.themestore' },
        ];
        let text = `📱 Google Play (محاكاة) - الغرفة: ${myRoom}\n\n`;
        apps.forEach((a, i) => {
          text += `${i + 1}. ${a.name}\n   ${a.desc}\n   لتثبيته: .room install ${a.id}\n\n`;
        });
        return sendText(sock, from, text);
      }

      // 📦 INSTALL (محاكاة)
      if (sub === 'install' || sub === 'تثبيت') {
        const myRoom = db.userRoom[sender];
        if (!myRoom) return sendText(sock, from, 'ادخل غرفة أولاً.');
        const appId = args[1];
        if (!appId) return sendText(sock, from, 'استخدام: .room install <app_id>');
        return sendText(sock, from, `✅ تم "تثبيت" ${appId} داخل الغرفة ${myRoom} (محاكاة).`);
      }

      // 📋 LIST
      if (sub === 'list' || sub === 'قائمة') {
        const names = Object.keys(db.rooms);
        if (!names.length) return sendText(sock, from, 'لا توجد غرف حتى الآن.');
        return sendText(sock, from, `📜 قائمة الغرف:\n${names.map(n => `- ${n}`).join('\n')}`);
      }

      // 🆘 HELP
      const help = `أوامر الغرف:\n` +
        `.room create <اسم> - إنشاء غرفة\n` +
        `.room enter <اسم> [كلمة مرور] - دخول غرفة\n` +
        `.room exit - الخروج من الغرفة\n` +
        `.room lock <اسم> [كلمة مرور] - قفل الغرفة\n` +
        `.room unlock <اسم> - فتح الغرفة\n` +
        `.room info [اسم] - معلومات عن الغرفة\n` +
        `.room list - عرض كل الغرف\n` +
        `.room playstore - قسم Google Play (محاكاة)\n` +
        `.room install <app_id> - تثبيت (محاكاة)`;
      return sendText(sock, from, help);

    } catch (err) {
      console.error('🔥 خطأ داخل room.js:', err.message);
      await sendText(sock, from, '⚠️ حصل خطأ داخلي بالأمر لكن البوت مستمر.');
    }
  }
};