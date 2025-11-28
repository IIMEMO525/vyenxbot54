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
const createContext = require('../helpers/context');

const chokidar = require('chokidar');

const commands = new Map();
const aliasesMap = new Map();
const handlers = {
    onMessage: [],
    onMessageRevoke: [],
    onGroupUpdate: [],
    onConnectionUpdate: [],
    onStatusUpdate: []
};



function loadSingleCommand(file) {
    try {
        delete require.cache[require.resolve(file)];
        const cmd = require(file);

        if (!cmd.name) return;

        cmd.__filePath = file;
        const name = cmd.name.toLowerCase();

        // حفظ الأمر بالاسم
        commands.set(name, cmd);

        // حفظ الـ aliases
        if (cmd.aliases && Array.isArray(cmd.aliases)) {
            cmd.aliases.forEach(alias => {
                aliasesMap.set(alias.toLowerCase(), name);
            });
        }

        // جمع دوال الأحداث
        if (cmd.onMessage && !handlers.onMessage.includes(cmd.onMessage)) handlers.onMessage.push(cmd.onMessage);
        if (cmd.onMessageRevoke && !handlers.onMessageRevoke.includes(cmd.onMessageRevoke)) handlers.onMessageRevoke.push(cmd.onMessageRevoke);
        if (cmd.onGroupUpdate && !handlers.onGroupUpdate.includes(cmd.onGroupUpdate)) handlers.onGroupUpdate.push(cmd.onGroupUpdate);
        if (cmd.onConnectionUpdate && !handlers.onConnectionUpdate.includes(cmd.onConnectionUpdate)) handlers.onConnectionUpdate.push(cmd.onConnectionUpdate);
        if (cmd.onStatusUpdate && !handlers.onStatusUpdate.includes(cmd.onStatusUpdate)) handlers.onStatusUpdate.push(cmd.onStatusUpdate);

        console.log(`✅ Loaded command: ${name}`);
    } catch (err) {
        console.error(`Error loading command ${file}:`, err);
    }
}


function removeCommand(file) {
    try {
        delete require.cache[require.resolve(file)];

        for (const [name, cmd] of commands.entries()) {
            if (cmd.__filePath === file) {
                commands.delete(name);

                // إزالة أي aliases مرتبطة
                if (cmd.aliases && Array.isArray(cmd.aliases)) {
                    cmd.aliases.forEach(alias => aliasesMap.delete(alias.toLowerCase()));
                }

                // إزالة من handlers
                if (cmd.onMessage) handlers.onMessage = handlers.onMessage.filter(fn => fn !== cmd.onMessage);
                if (cmd.onMessageRevoke) handlers.onMessageRevoke = handlers.onMessageRevoke.filter(fn => fn !== cmd.onMessageRevoke);
                if (cmd.onGroupUpdate) handlers.onGroupUpdate = handlers.onGroupUpdate.filter(fn => fn !== cmd.onGroupUpdate);
                if (cmd.onConnectionUpdate) handlers.onConnectionUpdate = handlers.onConnectionUpdate.filter(fn => fn !== cmd.onConnectionUpdate);

                console.log(`🗑️ Removed command: ${name}`);
            }
        }
    } catch (err) {
        console.error(`Error removing command ${file}:`, err);
    }
}


function loadCommands() {
    const commandFolderPath = path.join(__dirname, '../commands');

    fs.readdirSync(commandFolderPath)
        .filter(f => f.endsWith('.js'))
        .forEach(f => loadSingleCommand(path.join(commandFolderPath, f)));

    const watcher = chokidar.watch(commandFolderPath, {
        persistent: true,
        ignoreInitial: true,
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
        removeCommand(file);
        loadSingleCommand(file);
    });

    watcher.on('unlink', file => {
        if (!file.endsWith('.js')) return;
        console.log(`➖ Command removed: ${file}`);
        removeCommand(file);
    });

    return { commands, aliasesMap, handlers };
}
/**
 * تقوم الدالة بمسح جميع ملفات مجلد session الذي يكون خارج المجلد الحالي ما عدا ملف creds.json
 * وتعمل كل 10 دقائق.
 */
function cleanSession() {
  const sessionFolderPath = path.join(__dirname, '..', 'session');
  const credsFilePath = path.join(sessionFolderPath, 'creds.json');

  if (fs.existsSync(sessionFolderPath)) {
    fs.readdir(sessionFolderPath, (err, files) => {
      if (err) {
        console.error('خطأ في قراءة مجلد session:', err);
        return;
      }

      files.forEach(file => {
        const filePath = path.join(sessionFolderPath, file);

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


// ======== معالجة الرسائل الواردة =============
async function runHandlers(context, sock) {
    if (!context) return;
    for (const fn of handlers.onMessage) {
        try {
            await fn(context);
        } catch (err) {
            console.error('Error in handler onMessage:', err);
        }
    }
}

async function runCommand(context, sock) {
    if (!context) return;
    const reply = context.gintokireply;
    const usedPrefix = settings.prefix.find(p => context.rawText.startsWith(p));
    if (!usedPrefix) return;

    let commandName = context.commandName.toLowerCase();
    let command = commands.get(commandName);


    if (!command && aliasesMap?.has(commandName)) {
        commandName = aliasesMap.get(commandName);
        command = commands.get(aliasesMap.get(commandName));
    }

    if (!command) return;
    console.log(`Command ${commandName} used.`);

    // ===== دالة للتحقق من الصلاحيات =====
    async function checkPermissions() {
        switch (true) {
            case (context.isBanned && command.name !== 'انبان'):
                return 'banned';
            case (command.main && !context.isMainOwner):
                return 'mainOnly';
            case (command.owner && !context.isOwner):
                return 'ownerOnly';
            case (command.premium && !context.isPremium):
                return 'premiumOnly';
            case (command.adminOnly && context.isGroup && !context.isSenderAdmin):
                return 'adminOnly';
            case (command.botAdminOnly && context.isGroup && !context.isBotAdmin):
                return 'botAdminOnly';
            default:
                return null;
        }
    }

    // التحقق من الصلاحيات
    const permissionStatus = await checkPermissions();
    switch (permissionStatus) {
        case 'banned':
           if (Math.random() < 0.1) {
                return await reply(
                    'وااااااااع تخيل اكون محظور واااااع\n' +
                    'هههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههه'
                );
            }
        case 'mainOnly':
            return await reply('تمون يا ورع؟ 🦍');
        case 'ownerOnly':
            return await reply(
                'شتبي؟ ههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههه'
            );
        case 'premiumOnly':
            return await reply('تواصل مع المطور ويصير خير 😂😂😂😂😂😂');
        case 'adminOnly':
            return await reply(
                'تخيل ما اكون مشرف وااااع ههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههههه'
            );
        case 'botAdminOnly':
            if (Math.random() < 0.1) {
                return await reply('عطني اشراف ولا تقلع 🤡');
            }
            return;
    }


    try {
        if (typeof command.execute === 'function') {
            const start = Date.now();
            await command.execute(context);
            console.log(`Command ${commandName} done in ${Date.now() - start}ms`);
        }
    } catch (error) {
        console.error(`Error executing command ${command.name}:`, error);
        await reply('صار فيه مشكله يالغالي، راجع المسؤول.');
    }
}


async function handleMessage(sock, messageUpdate, printLog) {
    try {
        const { messages, type } = messageUpdate;
        if (type !== 'notify') return;
        
        const message = messages[0];
        if (!message?.message) return;
                try {
            if (message.message?.protocolMessage?.type === 0) {
                await handleMessageRevoke(sock, message);
                return;
            }
        } catch (ero) {
            console.log("فيه مشكله في مضاد الحذف:", ero);
        }
        commandExecutionInProgress = true;

        switch (true) {
          case !!message.message?.conversation:
            console.log("رسالة نصية:", message.message.conversation);
            break;

          case !!message.message?.imageMessage:
            console.log("رسالة صورة");
            break;

          case !!message.message?.stickerMessage:
            console.log("رسالة ملصق");
            break;

          default:
            console.log("نوع رسالة غير معروف");
        }

        const context = await createContext(sock, message);
        if (!context) return;

        await Promise.all([
          runHandlers(context, sock),
          runCommand(context, sock)
        ]);

    } catch (error) {
        console.error('فيه مشكله في معالجة الرسائل:', error);
    } finally {
        commandExecutionInProgress = false;
    }
}

// ================== معالجة تحديثات القروبات ==================
async function handleGroupUpdate(sock, update) {
    try {
        for (const fn of handlers.onGroupUpdate) {
                try {
                    await fn(sock, update);
                } catch (error) {
                    console.error(`Error in onGroupUpdate for command :`, error);
                }
        }
    } catch (error) {
        console.error('Error in handleGroupUpdate:', error);
    }
}

// <===========> معالجة حالة الاتصال <==============>
async function handleSakataConn(sock, onConn) {
    try {
      for (const fn of handlers.onConnectionUpdate) {
          try {
            await fn(sock, onConn);
          } catch (error) {
            console.error(`Error in onGroupUpdate for command :`, error);
          }
        }
    } catch (error) {
      console.log('Error in handleSakataConn: ', error);
    }
}
// ================== معالجة الرسائل المحذوفة ==================
async function handleMessageRevoke(sock, message) {
    try {
        for (const fn of handlers.onMessageRevoke) {
                try {
                    await fn(sock, message);
                } catch (error) {
                    console.error(`Error in onMessageRevoke for command:`, error);
                }
        }
    } catch (error) {
        console.error('Error in handleMessageRevoke:', error);
    }
}

// ========== معالجة تحديثات الحالة ===============// ========== معالجة تحديثات الحالة ===============
async function handleStatusUpdate(sock, status) {
    try {
        for (const fn of handlers.onStatusUpdate) {
            try {
                await fn(sock, status);
            } catch (error) {
                console.error(`Error in onStatusUpdate for handler ${fn.name}:`, error);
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
    handleStatusUpdate,
    handleSakataConn
};
