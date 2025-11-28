process.on('uncaughtException', console.error);
process.on('unhandledRejection', console.error);
const fs = require('fs');
const path = require('path');
const settings = require('../settings');
const { isBanned } = require('./isBanned');
const isAdmin = require('./isAdmin');
const {
  isMainOwner,
  isOwner,
  isPremium
} = require('./isOwner');
const chokidar = require('chokidar');
const commands = new Map();
let commandExecutionInProgress = false;
const createContext = require('../helpers/context');

// 🤖⚙️ تحميل الاوامر ⚙️🤖
function loadSingleCommand(file) {
    try {
        delete require.cache[require.resolve(file)];
        const command = require(file);
        if (command.name) {
            command.__filePath = file; // 👈 نحط مسار الملف عشان نعرف مكانه بعدين
            commands.set(command.name.toLowerCase(), command);
            if (command.aliases && Array.isArray(command.aliases)) {
                command.aliases.forEach(alias => commands.set(alias.toLowerCase(), command));
            }
        }
    } catch (err) {
        console.error(`Error loading command ${file}:`, err);
    }
}

// 🗑️ حذف الاوامر 🗑️
function removeCommand(file) {
    try {
        delete require.cache[require.resolve(file)];
        for (const [name, cmd] of commands.entries()) {
            if (cmd.__filePath === file) commands.delete(name);
        }
    } catch (err) {
        console.error(`Error removing command ${file}:`, err);
    }
}

// 🔄 تحميل وتحديث الاوامر بشكل اوتوماتيكي 🔄
function loadCommands() {
    const commandFolderPath = path.join(__dirname, '../commands');

    const watcher = chokidar.watch(commandFolderPath, {
        persistent: true,
        ignoreInitial: false,
        depth: 1,
        awaitWriteFinish: true
    });

    watcher.on('add', file => {
        if (!file.endsWith('.js')) return;
        console.log(`➕ Command added: ${file}`);
        loadSingleCommand(file);
    });

    watcher.on('change', file => {
        if (!file.endsWith('.js')) return;
        console.log(`📝 Command changed: ${file}`);
        loadSingleCommand(file);
    });

    watcher.on('unlink', file => {
        if (!file.endsWith('.js')) return;
        console.log(`➖ Command removed: ${file}`);
        removeCommand(file);
    });

    // TODO: نضيف دعم لملفات التجاهل عشان مانحمل ملفات معينة. نستخدم صيغة تشبه .gitignore.
    // TODO: نضيف دعم لنمط البحث (glob pattern). مثال: *.command.js.
    // TODO: نضيف دعم لتعطيل اوامر معينة (مثلا !reloadcommands).
}

const { saveAll } = require('../helpers/userCache');

// كل دقيقة يحفظ كل الكاش بالـ DB
setInterval(() => {
  saveAll();
  console.log("✅ تم حفظ بيانات الكاش في قاعدة البيانات");
}, 60 * 1000);
/**
 * تقوم الدالة بمسح جميع ملفات مجلد session الذي يكون خارج المجلد الحالي ما عدا ملف creds.json
 * وتعمل كل 10 دقائق.
 */
function cleanSession() {
  const sessionFolderPath = path.join(__dirname, '..', 'session'); // مجلد session خارج المجلد الحالي
  const credsFilePath = path.join(sessionFolderPath, 'creds.json'); // مسار ملف creds.json

  // التحقق من وجود مجلد session
  if (fs.existsSync(sessionFolderPath)) {
    fs.readdir(sessionFolderPath, (err, files) => {
      if (err) {
        console.error('خطأ في قراءة مجلد session:', err);
        return;
      }

      files.forEach(file => {
        const filePath = path.join(sessionFolderPath, file);

        // لا تحذف ملف creds.json
        if (filePath !== credsFilePath) {
          fs.unlink(filePath, err => {
            if (err) {
              console.error(`خطأ في حذف الملف ${file}:`, err);
            } else {
              console.log(`تم حذف الملف ${file}`);
            }
          });
        }
      });
    });
  } else {
    console.warn('مجلد session غير موجود.');
  }
}

// تشغيل الدالة كل 10 دقائق (600000 مللي ثانية)
setInterval(cleanSession, 600000);
// ================== معالجة الرسائل الواردة ==================
async function handleMessage(sock, messageUpdate, printLog) {
    try {
        const { messages, type } = messageUpdate;
        if (type !== 'notify') return;
        
        const message = messages[0];
        if (!message?.message) return;
        commandExecutionInProgress = true;

        const context = await createContext(sock, message);
        const reply = context.gintokireply;

        try {
          if (message.message?.protocolMessage?.type === 0) {
          await handleMessageRevoke(sock, message);
          return;
          }
        } catch (ero) {
          console.log("فيه مشكله في المسح:", ero);
        }

        for (const command of commands.values()) {
            if (typeof command.onMessage === 'function') {
                await command.onMessage(context);
            }
        }

        const usedPrefix = settings.prefix.find(p => context.rawText.startsWith(p));
        if (!usedPrefix) return;

        const command = commands.get(context.commandName.toLowerCase());
        if (!command) return;
        console.log(`command ${context.commandName} used.`);
        if (context.isBanned && command.name !== 'فك_الباند') {
            if (Math.random() < 0.1) {
                await reply('ياخي وش ذا الباند اللي ما يخلص.');
            }
            return;
        }

        if (command.main) {
          const ishemain = await isMainOwner(context.senderId);
          if (!ishemain) {
            return await reply('معليش بس هذا الامر حق الكبار!');
          }
        }
        
        if (command.owner) {
          const isheowner = await isOwner(context.senderId);
          if (!isheowner) {
            return await reply('هذا الامر بس للادمن ياحبيبي!');
          }
        }
        
        if (command.premium) {
          const ishepremium = await isPremium(context.senderId)
          if (!ishepremium) {
            return await reply('اشترك بريميوم عشان تستخدمه!');
          }
        }

        if (command.adminOnly && context.isGroup) {
            const { isSenderAdmin } = await isAdmin(sock, context.chatId, context.senderId, message);
            if (!isSenderAdmin) {
                return await reply('لا ياحبيبي هذا الامر بس للادمنيه.');
            }
        }
        if (command.botAdminOnly && context.isGroup) {
          const { isBotAdmin } = await isAdmin(sock, context.chatId, context.senderId, message)
          if (!isBotAdmin) {
            return await reply('لازم البوت يكون ادمن عشان يشتغل');
          }
        }

        try {
            await command.execute(context);
        } catch (error) {
            console.error(`Error executing command ${command.name}:`, error);
            await reply(`صار فيه مشكله يالغالي. ${error}`);
        }

    } catch (error) {
        console.error('فيه مشكله في معالجة الرسائل:', error);
    } finally {
        commandExecutionInProgress = false;
    }

    // TODO: نضيف نظام Cooldown عشان ماحد يزعج البوت. نستخدم Map عشان نخزن اخر وقت استخدام لكل شخص.
    // TODO: نضيف نظام Logging عشان نعرف وش قاعد يصير (مين استخدم ايش ومتى).
    // TODO: نضيف نظام middleware عشان نقدر نضيف اشياء قبل وبعد تنفيذ الاوامر.
    // TODO: نضيف نظام argument parsing عشان نقدر نفهم الاوامر بشكل افضل (مثلا flags و options). ممكن نستخدم library زي `yargs` او `commander`.
    // TODO: نضيف نظام subcommands (اوامر فرعية).
    // TODO: نضيف نظام localization (دعم للغات المختلفة).
    // TODO: نضيف دعم للاوامر المساعدة (مثلا !help يعرض قائمة بالاوامر المتاحة).
}


// ========== تنفيذ الاوامر =============

async function executeCommands(context, sock, m) {
    const reply = context.gintokireply;
    const usedPrefix = settings.prefix.find(p => context.rawText.startsWith(p));
      if (!usedPrefix) return;
      const command = commands.get(context.commandName.toLowerCase());
      if (!command) return;
      console.log(`command ${context.commandName} used in ${context.chatId}.`);
        if (context.isBanned && command.name !== 'انبان') {
            if (Math.random() < 0.1) {
              await reply('_*تخيل اكون محظور واااااااع هههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههه.*_') && reply('تخيل بس ههههههههههههههههههههههههههههههههههههههه ههههههههههههههههههههههههههههههههههههههه ههههههههههههههههههههههههههههههههههههههه ههههههههههههههههههههههههههههههههههههههه ههههههههههههههههههههههههههههههههههههههه ههههههههههههههههههههههههههههههههههههههه ههههههههههههههههههههههههههههههههههههههه ههههههههههههههههههههههههههههههههههههههه ههههههههههههههههههههههههههههههههههههههه ههههههههههههههههههههههههههههههههههههههه');
            }
            return;
          }
          if (command.creator) {
            try {
              const creator = isMainOwner(context.senderId);
              if (!creator) {
                return await reply('');
              }
            } catch {}
          }
          if (command.owner) {
            try {
              const owner = isOwner(context.senderId);
              if (!owner) {
                return reply('');
              }
            } catch {}
          }
          if (command.premium) {
            try {
              const premium = isPremium(context.senderId);
              if (!premium) {
                return reply('');
              }
            } catch {}
          }
          if (command.admins) {
            try {
              const admins = isAdmin(sock, context.chatId, context.senderId, m)
            }
          }
}

// ================== معالجة تحديثات القروبات ==================
async function handleGroupUpdate(sock, update) {
    try {
      const context = await createContext(sock, update);
        for (const command of commands.values()) {
            if (typeof command.onGroupUpdate === 'function') {
                try {
                    await command.onGroupUpdate(sock, update, context);
                } catch (error) {
                    console.error(`Error in onGroupUpdate for command ${command.name}:`, error);
                }
            }
        }
    } catch (error) {
        console.error('Error in handleGroupUpdate:', error);
    }
}

// ================== معالجة الرسائل المحذوفة ==================
async function handleMessageRevoke(sock, message) {
    try {
        const context = await createContext(sock, message);
        for (const command of commands.values()) {
            if (typeof command.onMessageRevoke === 'function') {
                try {
                    await command.onMessageRevoke(context);
                } catch (error) {
                    console.error(`Error in onMessageRevoke for command ${command.name}:`, error);
                }
            }
        }
    } catch (error) {
        console.error('Error in handleMessageRevoke:', error);
    }
}

// ========== معالجة تحديثات الحالة ===============
async function handleStatusUpdate(sock, status) {
    try {
      const context = await createContext(sock, status);
        for (const command of commands.values()) {
            if (typeof command.onStatusUpdate === 'function') {
                try {
                    await command.onStatusUpdate(sock, status, context);
                } catch (error) {
                    console.error(`Error in onStatusUpdate for command ${command.name}:`, error);
                }
            }
        }
    } catch (error) {
        console.error('Error in handleStatusUpdate:', error);
    }
}

module.exports = {
    loadCommands,
    handleMessage,
    handleGroupUpdate,
    handleMessageRevoke,
    handleStatusUpdate
};
