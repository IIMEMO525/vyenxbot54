const fs = require('fs');
const path = require('path');
const { downloadContentFromMessage } = require('baileys-pro');

module.exports = {
  name: 'بلوقن',
  category: 'المطور',
  owner: true,
  description: '🔧 إدارة البلوقنات: إضافة / عرض / حذف / لست',
  execute: async function({ gintoki, m, chatId, args, gintokireply, settings }) {
    const body = m.message?.extendedTextMessage?.text || m.message?.conversation || '';
    const action = args[0]?.toLowerCase();
    const owner = settings.ownerName || 'GINTOKI';
    const quotedMsg = m.message?.extendedTextMessage?.contextInfo;

    // 📂 المسارات
    const pluginsDir = path.join(__dirname);
    const commandsDir = path.join(__dirname, '../commands'); // مجلد الأوامر الرئيسي
    const plugins = fs.readdirSync(pluginsDir).filter(f => f !== path.basename(__filename));

    try {
      // ====== قائمة البلوقنات ======
      if (action === 'لست') {
        const list = plugins.length
          ? plugins.map(file => `📜 ${file.replace('.js', '')}`).join('\n')
          : '📂 لا يوجد أي بلوقنات حالياً';

        await gintoki.sendMessage(chatId, { react: { text: "📦", key: m.key } });
        return gintoki.sendMessage(
          chatId,
          { text: `📦 قائمة البلوقنات:\n\n${list}` },
          { quoted: m }
        );
      }

      // ====== عرض ملف ======
      if (action === 'عرض') {
        const nameArg = args.slice(1).join(' ').trim();

        // لم يحدد المستخدم اسم الملف
        if (!nameArg) {
          await gintoki.sendMessage(chatId, { react: { text: "❌", key: m.key } });
          return gintokireply('📄 استخدم الأمر بهذا الشكل:\n`.بلوقن عرض <اسم_الأمر>`\n\nمثلاً:\n`.بلوقن عرض حذف`');
        }

        // ابحث عن الملف داخل مجلد الأوامر
        const targetFile = nameArg.replace(/\.js$/i, '') + '.js';
        const commandPath = path.join(commandsDir, targetFile);

        // إذا وجد في مجلد الأوامر
        if (fs.existsSync(commandPath)) {
          await gintoki.sendMessage(chatId, { react: { text: "📄", key: m.key } });
          return gintoki.sendMessage(chatId, {
            document: { url: commandPath },
            fileName: targetFile,
            mimetype: 'application/javascript',
            caption: `📦 هذا هو ملف الأمر \`${targetFile}\` من مجلد الأوامر ✨`
          }, { quoted: m });
        }

        // إذا لم يوجد في مجلد الأوامر، جرّب مجلد البلوقن
        const pluginPath = path.join(pluginsDir, targetFile);
        if (fs.existsSync(pluginPath)) {
          await gintoki.sendMessage(chatId, { react: { text: "📄", key: m.key } });
          return gintoki.sendMessage(chatId, {
            document: { url: pluginPath },
            fileName: targetFile,
            mimetype: 'application/javascript',
            caption: `📦 هذا هو ملف البلوقن \`${targetFile}\` ✨`
          }, { quoted: m });
        }

        // إذا لم يوجد نهائياً
        await gintoki.sendMessage(chatId, { react: { text: "❌", key: m.key } });
        return gintokireply(`❌ الملف \`${targetFile}\` غير موجود لا في الأوامر ولا في البلوقن 💀`);
      }

      // ====== حذف البلوقن ======
      if (action === 'حذف') {
        const name = args.slice(1).join(' ').replace(/\.js$/i, '') + '.js';
        const filePath = path.join(pluginsDir, name);
        if (!fs.existsSync(filePath)) {
          await gintoki.sendMessage(chatId, { react: { text: "❌", key: m.key } });
          return gintokireply(`❌ الملف ${name} غير موجود 💀`);
        }
        fs.unlinkSync(filePath);
        await gintoki.sendMessage(chatId, { react: { text: "🗑️", key: m.key } });
        return gintokireply(`🗑️ تم حذف البلوقن ${name} بنجاح 🔥✨`);
      }

      // ====== إضافة البلوقن ======
      if (action === 'اضف') {
        let code = '';
        let fileName = '';

        if (quotedMsg?.quotedMessage?.conversation) {
          code = quotedMsg.quotedMessage.conversation;
          const match = code.match(/name\s*:\s*['"`]([^'"`\]]+)['"`]/i);
          fileName = match ? `${match[1].trim()}.js` : `plugin_${Math.random().toString(36).substring(2, 8)}.js`;
        } else if (quotedMsg?.quotedMessage?.documentMessage) {
          const doc = quotedMsg.quotedMessage.documentMessage;
          const stream = await downloadContentFromMessage(quotedMsg.quotedMessage, doc.mimetype.split('/')[0]);
          let buffer = Buffer.from([]);
          for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk]);
          const baseName = doc.fileName ? doc.fileName.replace(/\..+$/, '') : `plugin_${Math.random().toString(36).substring(2, 8)}`;
          fileName = `${baseName}.js`;
          fs.writeFileSync(path.join(pluginsDir, fileName), buffer);
          await gintoki.sendMessage(chatId, { react: { text: "✅", key: m.key } });
          return gintokireply(`✅ تم إضافة البلوقن \`${fileName}\` بنجاح من الملف 🔥`);
        } else {
          await gintoki.sendMessage(chatId, { react: { text: "❌", key: m.key } });
          return gintokireply('❌ رد على رسالة تحتوي على كود أو ملف البلوقن 💎');
        }

        const savePath = path.join(pluginsDir, fileName);
        const isEdit = fs.existsSync(savePath);
        fs.writeFileSync(savePath, code);

        await gintoki.sendMessage(chatId, { react: { text: "✅", key: m.key } });
        return gintokireply(isEdit
          ? `✅ تم تعديل البلوقن \`${fileName}\` بنجاح ⚡✨`
          : `✅ تم إضافة البلوقن \`${fileName}\` بنجاح 🔥💎`);
      }

      // ====== رد افتراضي ======
      await gintoki.sendMessage(chatId, { react: { text: "❓", key: m.key } });
      return gintokireply(`استخدم:\n\`.بلوقن عرض <اسم>\` لعرض ملف أمر معين ✨`);
    } catch (err) {
      console.error("حدث خطأ في أمر بلوقن:", err);
      await gintoki.sendMessage(chatId, { react: { text: "❌", key: m.key } });
      return gintokireply(`❌ حصل خطأ أثناء تنفيذ الأمر. ${err.message} 💀`);
    }
  }
};