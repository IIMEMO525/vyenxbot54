// commands/cleanup.js
const fs = require('fs');
const path = require('path');

module.exports = {
  name: 'تنظيف',
  aliases: ['كلين', 'حذف_معطل', 'تنظيف_الأوامر'],
  category: 'الإدارة',
  desc: 'يظهر الأوامر المعطلة (البايرة) ويحذفها بعد التأكيد. يتطلب صلاحيات المطور (Owner).',
  owner: true, // يجب أن يكون متاحاً فقط للمطورين/المشرفين

  execute: async function (ctx) {
    const { gintoki, gintokireply, args } = ctx;
    
    // ⚠️ تحديد مسار مجلد الأوامر
    // (يجب التأكد من صحة هذا المسار في بيئة البوت الخاصة بك)
    const commandsDir = path.join(__dirname, '..', 'commands'); 
    
    if (!fs.existsSync(commandsDir)) {
      return gintokireply('❌ خطأ: لم يتم العثور على مجلد الأوامر.');
    }

    const commandFiles = fs.readdirSync(commandsDir).filter(file => file.endsWith('.js'));
    const brokenCommands = [];

    // 1. 🔍 مرحلة اكتشاف الأوامر المعطلة
    for (const file of commandFiles) {
      const commandPath = path.join(commandsDir, file);
      
      try {
        // حذف الكاش لضمان تحميل أحدث نسخة من الأمر
        delete require.cache[require.resolve(commandPath)]; 
        
        const command = require(commandPath);
        
        // الشرط الأساسي لتعطيل الأمر: لا يحتوي على دالة execute صالحة
        if (!command.execute || typeof command.execute !== 'function') {
          brokenCommands.push({ name: command.name || file, file: file });
        }
      } catch (error) {
        // يعتبر أي أمر يسبب خطأ عند التحميل أمراً معطلاً
        brokenCommands.push({ name: file, file: file, error: error.message });
      }
    }

    // 2. 📋 عرض النتيجة والتحقق من العدد
    if (brokenCommands.length === 0) {
      return gintokireply('✅ لا توجد أوامر معطلة (بايرة) في الوقت الحالي.');
    }

    // 3. 🗑️ معالجة أمر الحذف (.تنظيف حذف)
    if (args[0] && args[0].toLowerCase() === 'حذف') {
        
      let deleteCount = 0;
      let replyMessage = '🗑️ *بدء عملية حذف الأوامر المعطلة:*\n';

      for (const cmd of brokenCommands) {
        const filePath = path.join(commandsDir, cmd.file);
        try {
          fs.unlinkSync(filePath);
          deleteCount++;
          replyMessage += `✅ تم حذف: ${cmd.name} (${cmd.file})\n`;
          
          // هنا يجب أن يتم حذف الأمر من مجموعة أوامر البوت في الملف الرئيسي (index.js) إذا كانت مجموعة الأوامر مُحملة بالفعل.
          // (هذا الجزء يعتمد على بنية البوت الخاص بك ولا يمكن تنفيذه هنا بشكل مباشر)

        } catch (err) {
          replyMessage += `❌ فشل حذف ${cmd.name}: ${err.message}\n`;
        }
      }

      replyMessage += `\n**✅ تمت العملية بنجاح. تم حذف ${deleteCount} أمر معطل.**`;
      return gintokireply(replyMessage);
    }
    
    // 4. 📝 عرض الأوامر المعطلة وطلب التأكيد
    let list = brokenCommands.map(cmd => {
        return `• ${cmd.name} (الملف: ${cmd.file})${cmd.error ? ` [خطأ: ${cmd.error.split('\n')[0]}]` : ''}`;
    }).join('\n');

    return gintokireply(`⚠️ *تم العثور على ${brokenCommands.length} أمر معطل (باير):*\n\n${list}\n\n**للحذف، أرسل الأمر التالي:**\n${ctx.usedPrefix}تنظيف حذف`);
  }
};