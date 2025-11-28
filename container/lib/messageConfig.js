const settings = require('../settings');

const channelInfo = {
  contextInfo: {
    forwardingScore: 999,
    isForwarded: true,
    forwardedNewsletterMessageInfo: {
      newsletterJid: settings.whatsappChannelId,
      newsletterName: settings.botName,
      serverMessageId: 1,
    },
  },
};

module.exports = { channelInfo };
