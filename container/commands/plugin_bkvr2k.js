const { getDevice } = require('baileys-pro');

module.exports = {
  command: 'جهاز',
  category: 'معلومات',
  description: 'يعرف نوع الجهاز (أندرويد أو غيره)',

  async execute({ gintoki: sock, msg, args}) {
    try {
      // لو تم الرد على رسالة، نفحصها، غير ذلك نفحص المرسل الحالي
      const targetMsg = msg.quoted ? msg.quoted : msg;
      const deviceInfo = await getDevice(targetMsg.id);

      const text =
        deviceInfo === 'android'
          ? '📱 جهازك أندرويد'
          : '💻 جهازك ليس أندرويد';

      await sock.sendMessage(msg.chat, { text }, { quoted: msg });
    } catch (e) {
      console.error(e);
      await sock.sendMessage(msg.chat, { text: 'حدث خطأ أثناء فحص الجهاز ❌' }, { quoted: msg });
    }
  },
};