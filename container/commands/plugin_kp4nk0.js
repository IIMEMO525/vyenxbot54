const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');
const SETTINGS_FILE = path.join(DATA_DIR, 'adminmode.json');

// تأكد من وجود مجلد وملف البيانات
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR);
if (!fs.existsSync(SETTINGS_FILE)) fs.writeFileSync(SETTINGS_FILE, JSON.stringify({}, null, 2));

module.exports = {
  command: 'مشرف',
  description: '🔧 التحكم في وضع المشرف الفردي (المتحكم الوحيد)',
  category: 'الإدارة',

  async execute(m, { args }) {
    const chatId = m.chat;
    const sender = m.sender;
    let settings = JSON.parse(fs.readFileSync(SETTINGS_FILE));

    if (!settings[chatId]) settings[chatId] = { mode: false, controller: null };

    // تفعيل الوضع
    if (args[0] === 'تفعيل') {
      settings[chatId].mode = true;
      settings[chatId].controller = sender;

      fs.writeFileSync(SETTINGS_FILE, JSON.stringify(settings, null, 2));

      return m.reply(`🟢 تم تفعيل وضع المشرفين (الفردي)\n👤 المتحكم الوحيد: @${sender.split('@')[0]}`, { mentions: [sender] });
    }

    // إيقاف الوضع
    if (args[0] === 'ايقاف' || args[0] === 'إيقاف') {
      if (!settings[chatId].mode) return m.reply('🔴 وضع المشرفين متوقف بالفعل.');
      if (settings[chatId].controller !== sender)
        return m.reply(`❌ فقط الشخص الذي فعّل الوضع يمكنه إيقافه.`);

      settings[chatId].mode = false;
      settings[chatId].controller = null;

      fs.writeFileSync(SETTINGS_FILE, JSON.stringify(settings, null, 2));

      return m.reply('🔴 تم إيقاف وضع المشرف الفردي بنجاح.');
    }

    // عرض الحالة
    const state = settings[chatId].mode ? '🟢 مفعل' : '🔴 متوقف';
    const controller = settings[chatId].controller
      ? `👤 المتحكم الوحيد: @${settings[chatId].controller.split('@')[0]}`
      : '— لا يوجد متحكم حالياً —';

    return m.reply(`${state} وضع المشرف الفردي\n${controller}`, {
      mentions: settings[chatId].controller ? [settings[chatId].controller] : [],
    });
  },
};