// name: '../helpers/context/sendImage',

module.exports = function makeSendImage(
  gintoki,
  m,
  chatId,
  senderId,
  ppthmp,
  qchanel,
  pushname,
  settings
) {
  const channelName = settings.developerChannel?.name || "William";
  const channelId =
    settings.developerChannel?.id || "120363421676642756@newsletter";
  const url = settings.githubRepo;
  const ownerName = settings.ownerName || "William";
  const botName = settings.botName || `EDO BOT`;

  return async (buffer, caption, mode = "send") => {
    try {
      return await gintoki.sendMessage(
        chatId,
        {
          image: buffer,
          caption: `‎╭────▣༺❖༻▣────╮\n${
            caption || `_*${botName}*_`
          }\n‎╰────▣༺❖༻▣────╯`,
          contextInfo: {
            mentionedJid: senderId ? [senderId] : [],
            isForwarded: true,
            forwardedNewsletterMessageInfo: {
              newsletterName: channelName,
              newsletterJid: channelId,
              serverMessageId: -1,
            },
            externalAdReply: {
              title: `يا هلا ${pushname}`,
              body: settings.botName || "𝑾𝑰𝑳𝑳𝑰𝑨𝑴 | 𝑩𝑶𝑻",
              thumbnail: ppthmp,
              mediaType: 1,
            },
          },
        },
        mode === "reply" ? { quoted: m } : {}
      );
    } catch (err) {
      console.error("sendImage error:", err);
    }
  };
};