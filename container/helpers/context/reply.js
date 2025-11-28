// ابي اسوي تعديل هنا
const { fileCache } = require('../cache');

module.exports = function makeReply(gintoki, m, chatId, pushname, ppthmp, settings, senderId, ppBot) {
const channelName = settings.developerChannel?.name || 'GintokiCh';
const channelId = settings.developerChannel?.id || '120363418798012182@newsletter';
const ownerName = settings.ownerName || 'GINTOKI';

return async (message, mentions = [senderId]) => {  
    try {  

        await gintoki.sendMessage(  
            chatId,  
            {
                text: `‎╭────▣༺❖༻▣────╮\n${message}\n‎╰────▣༺❖༻▣────╯`,
                contextInfo: {  
                    mentionedJid: mentions,  
                    isForwarded: true,  
                    forwardedNewsletterMessageInfo: {  
                        newsletterName: channelName,  
                        newsletterJid: channelId,  
                        serverMessageId: -1  
                    },
                    externalAdReply: {  
                      title: `يا هلا ${pushname}`,  
                      body: settings.botName || 'GINTOKI BOT',  
                      mediaType: 4,  
                      thumbnail: ppthmp  
                    }
                }  
            },  
            { quoted: m }  
        );  
    } catch (error) {  
        console.error("reply() error:", error);  
    }  
};

};