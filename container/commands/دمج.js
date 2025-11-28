module.exports = {
  name: 'دمج',
  aliases: [],
  category: 'كودات',
  desc: 'يولد كود مدموج مع صورة',
  execute: async function (ctx) {
    const { gintoki, chatId, args } = ctx;

    if (!args[0]) {
      return gintoki.sendMessage(chatId, { text: 'استخدم: .دمج [رابط الصورة]' });
    }

    const imageUrl = args[0];

    const code = `
const ginB = async (from, chatId) => {
  return {
    key: {
      fromMe: false,
      participant: \`0@s.whatsapp.net\`,
      ...(from ? { remoteJid: "0@s.whatsapp.net" } : {})
    },
    message: {
      documentMessage: {
        url: "${imageUrl}",
        mimetype: "application/vnd.openxmlformats-officedocument.presentationml.slideshow",
        fileSha256: "ld5gnmaib+1mBCWrcNmekjB4fHhyjAPOHJ+UMD3uy4k=",
        fileLength: "974197419741",
        mediaKey: "5c/W3BCWjPMFAUUxTSYtYPLWZGWuBV13mWOgQwNdFcg=",
        fileName: "⏤͟͟͞͞𝑫𝒂𝒑𝒛𝒚 𝐕𝟏⿻"
      },
      title: "⏤͟͟͞͞𝑮𝒊𝒏𝒕𝒐𝒌𝒊 𝐕𝟏⿻",
      body: {
        text: "⚔️ دمج ناجح مع الصورة 🔗"
      },
      contextInfo: {
        externalAdReply: {
          title: "⏤͟͟͞͞𝑮𝒊𝒏𝒕𝒐𝒌𝒊 𝐕𝟏⿻",
          body: "كود مدموج بالصورة",
          mediaType: 3,
          renderLargerThumbnail: true,
          thumbnailUrl: "${imageUrl}",
          sourceUrl: "https://t.me/apex"
        }
      }
    }
  };
};

module.exports = {
  name: 'اسمعني',
  aliases: [],
  category: 'ردود',
  desc: 'يرد على كلمة اسمعني',
  execute: async function (ctx) {
    const { gintoki, chatId } = ctx;
    const quo = await ginB(false, chatId);
    await gintoki.sendMessage(chatId, { 
      image: { url: "${imageUrl}" }, 
      caption: "شتبي خير؟"
    }, { quoted: quo });
  }
};
`;

    await gintoki.sendMessage(chatId, { text: code });
  }
};