const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');
const SETTINGS_FILE = path.join(DATA_DIR, 'adminmode.json');

// تأكد من وجود مجلد وملف البيانات
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR);
if (!fs.existsSync(SETTINGS_FILE)) fs.writeFileSync(SETTINGS_FILE, JSON.stringify({}, null, 2));

module.exports = {
  command: 'مشرف',
  description: '🔧 التحكم في وضع المشرفين',
  category: 'الإدارة',

  async execute(m, { isAdmins, args }) {
    const chatId = m.chat;
    const sender = m.sender;
    let settings = JSON.parse(fs.readFileSync(SETTINGS_FILE));

    if (!settings[chatId]) settings[chatId] = { mode: false, controller: null };

    // التفعيل
    if (args[0] === 'تفعيل') {
      if (!isAdmins) return m.reply('❌ فقط المشرفون يمكنهم تفعيل هذا الوضع.');

      settings[chatId].mode = true;
      settings[chatId].controller = sender;

      fs.writeFileSync(SETTINGS_FILE, JSON.stringify(settings, null, 2));

      return m.reply(`🟢 تم تفعيل وضع المشرفين بنجاح.\n👤 المتحكم: @${sender.split('@')[0]}`, { mentions: [sender] });
    }

    // الإيقاف
    if (args[0] === 'ايقاف' || args[0] === 'إيقاف') {
      if (!settings[chatId].mode) return m.reply('🔴 وضع المشرفين متوقف بالفعل.');
      if (settings[chatId].controller !== sender)
        return m.reply(`❌ فقط المشرف الذي فعّل الوضع يمكنه إيقافه.`);

      settings[chatId].mode = false;
      settings[chatId].controller = null;

      fs.writeFileSync(SETTINGS_FILE, JSON.stringify(settings, null, 2));

      return m.reply('🔴 تم إيقاف وضع المشرفين.');
    }

    // عرض الحالة
    const state = settings[chatId].mode ? '🟢 مفعل' : '🔴 متوقف';
    const controller = settings[chatId].controller
      ? `👤 المتحكم: @${settings[chatId].controller.split('@')[0]}`
      : '— لا يوجد متحكم حالياً —';

    return m.reply(`${state} وضع المشرفين\n${controller}`, {
      mentions: [settings[chatId].controller],
    });
  },
};