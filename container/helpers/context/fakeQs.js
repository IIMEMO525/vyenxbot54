const st = require('../../settings');
const ownerName = st.ownerName;
const bot = st.botName;
const qchanel = (senderId) => ({
    key: {
        participants: "0@s.whatsapp.net",
        remoteJid: "status@broadcast",
        fromMe: false,
        id: "ctx-reply"
    },
    message: {
        contactMessage: {
            vcard: `BEGIN:VCARD\nVERSION:3.0\nN:Sy;Bot;;;\nFN:${ownerName}\nitem1.TEL;waid=${senderId?.split('@')[0]}:${senderId?.split('@')[0]}\nitem1.X-ABLabel:Mobile\nEND:VCARD`
        }
    },
    participant: "0@s.whatsapp.net"
});

const fakegif = (caption) => ({
    key: {
        participant: "0@s.whatsapp.net",
        remoteJid: 'status@broadcast',
        fromMe: false,
        id: 'gin-fun'
    },
    message: {
        videoMessage: {
            title: bot || 'ᏆﬡꓮƵՍᗰꓮ ꞖᗝƬ 💀',
            h: "Hmm",
            seconds: 99999,
            gifPlayback: true,
            caption: caption || '𝐺𝑖𝑛𝑡𝑜𝑘𝑖 𝐷𝑒𝑣 🫆',
        }
    }
});

module.exports = { 
  qchanel,
  fakegif
};