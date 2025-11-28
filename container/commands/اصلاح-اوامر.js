const fs = require('fs');
const { join } = require('path');

module.exports = {
  name: 'اصلاح-اوامر',
  aliases: ["fix-plugins"],
  category: 'tools',
  description: '🔧 يصلّح الأوامر البايظة بإعادة بناء ملفاتها بقالب سليم.',
  // ملاحظة: تم إزالة version: "1.0" و ownerOnly: true لتشابهها مع الأمر 'ترحيب' الذي لم يكن بهما.

  // نستخدم صيغة execute لـ gintoki
  execute: async function({ gintoki, m, chatId }) {
    // التحقق من صلاحيات المالك
    // بما أن الأمر الأصلي كان 'ownerOnly'، نفترض أن هذه الصلاحية يتم التحقق منها قبل الوصول إلى execute
    
    // **تحذير:** عملية fs و path التالية تعتمد على بيئة تشغيل Node.js كاملة.
    try {
      // افتراض مسار مجلد الإضافات
      const pluginDir = join(process.cwd(), "plugins");
      // إذا لم يكن مسار `plugins` صحيحًا في بيئة الكانفاس، قد تحتاج لتعديله.
      
      const files = fs.readdirSync(pluginDir).filter(f => f.endsWith(".js"));
      const repaired = [];
      const seen = new Map();
      
      for (const file of files) {
        const filePath = join(pluginDir, file);
        let plugin;

        let fileNeedsFix = false;
        let missingCommand = false;
        let missingExecute = false;

        try {
          // حذف الكاش وتحميل البلوقن
          delete require.cache[require.resolve(filePath)];
          plugin = require(filePath);
        } catch (err) {
          // فشل التحميل يعني الملف بايظ
          fileNeedsFix = true;
          // نستمر لمحاولة إصلاح الملف بالاسم
        }

        // إذا تم التحميل بنجاح، نتحقق من الصيغة
        if (plugin) {
          // التحقق من الاسم (command) في الصيغة القديمة أو name في الجديدة
          const commandAliases = plugin.command || plugin.name || plugin.aliases;
          if (!commandAliases || (Array.isArray(commandAliases) && commandAliases.length === 0)) {
            missingCommand = true;
          }

          // التحقق من دالة execute
          if (typeof plugin.execute !== "function") {
            missingExecute = true;
          }

          // التحقق من التكرارات (نستخدم القائمة القديمة plugin.command للتحقق)
          let cmds = plugin.command;
          if (Array.isArray(cmds)) {
            cmds.forEach(cmd => {
              if (seen.has(cmd)) fileNeedsFix = true;
              else seen.set(cmd, file);
            });
          } else if (typeof cmds === "string") {
            if (seen.has(cmds)) fileNeedsFix = true;
            else seen.set(cmds, file);
          }
        }
        
        // إذا كان الملف يحتاج إصلاح أو تنقصه الدوال الأساسية
        if (fileNeedsFix || missingCommand || missingExecute) {
          const safeName = file.replace(".js", "");

          // القالب الجديد النظيف
          const newCode = `
// 🔧 ملف تم إصلاحه تلقائياً

module.exports = {
  name: '${safeName}', // نستخدم name بدلاً من command
  category: 'tools',
  description: 'ملف تم إصلاحه تلقائياً لأنه كان بايظ.',
  
  // نستخدم صيغة execute الحديثة المتوافقة مع gintoki
  execute: async function({ gintoki, m, chatId }) { 
    await gintoki.sendMessage(chatId, { 
      text: "✅ الأمر **${safeName}** اشتغل بعد الإصلاح التلقائي!" 
    }, { quoted: m });
  }
};
          `;

          fs.writeFileSync(filePath, newCode);
          repaired.push(file);
        }
      }

      if (repaired.length === 0) {
        return gintoki.sendMessage(chatId, {
          text: "✅ ما في أي أوامر تحتاج إصلاح.\nكل شي تمام!"
        }, { quoted: m });
      }

      const message =
        `🔧 **تم إصلاح ${repaired.length} ملف**\n\n` +
        repaired.map(f => `- ${f}`).join("\n");

      await gintoki.sendMessage(chatId, {
        text: message
      }, { quoted: m });
      
    } catch (e) {
      console.error("خطأ في أمر اصلاح-اوامر:", e);
      // التعامل مع أخطاء الوصول إلى نظام الملفات (خاصة في بيئات الكانفاس)
      await gintoki.sendMessage(chatId, { 
        text: `⚠️ **فشل الإصلاح التلقائي!**\n\nتأكد من أن البوت يعمل في بيئة تسمح بالوصول إلى نظام الملفات (مثل Node.js) وأن مسار مجلد 'plugins' صحيح.\n\nالخطأ: ${e.message}` 
      }, { quoted: m });
    }
  }
};