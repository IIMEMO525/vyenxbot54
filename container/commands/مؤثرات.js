const fs = require('fs');
const axios = require('axios');
const { downloadContentFromMessage } = require('baileys-pro');
const { uploadImage } = require('../lib/uploadImage');

async function احصل_على_صورة(sock, message) {
  // صورة مقتبسة
  const quoted = message.message?.extendedTextMessage?.contextInfo?.quotedMessage;
  if (quoted?.imageMessage) {
    const stream = await downloadContentFromMessage(quoted.imageMessage, 'image');
    const chunks = [];
    for await (const chunk of stream) chunks.push(chunk);
    const buffer = Buffer.concat(chunks);
    return await uploadImage(buffer);
  }

  // صورة مباشرة من الرسالة
  if (message.message?.imageMessage) {
    const stream = await downloadContentFromMessage(message.message.imageMessage, 'image');
    const chunks = [];
    for await (const chunk of stream) chunks.push(chunk);
    const buffer = Buffer.concat(chunks);
    return await uploadImage(buffer);
  }

  // صورة البروفايل (المذكور أو المرسل)
  let targetJid;
  const ctx = message.message?.extendedTextMessage?.contextInfo;
  if (ctx?.mentionedJid?.length > 0) {
    targetJid = ctx.mentionedJid[0];
  } else if (ctx?.participant) {
    targetJid = ctx.participant;
  } else {
    targetJid = message.key.participant || message.key.remoteJid;
  }

  try {
    const url = await sock.profilePictureUrl(targetJid, 'image');
    return url;
  } catch {
    return 'https://i.imgur.com/2wzGhpF.png';
  }
}

module.exports = {
  name: 'مؤثرات',
  aliases: ['تأثير', 'افكت'],
  category: 'صور',
  desc: 'تأثيرات متنوعة على الصور (قلب، تويت، كومنت..)',
  owner: false,

  execute: async function (ctx) {
    const { gintoki, m, chatId, gintokireply, args } = ctx;

    const sub = (args[0] || '').toLowerCase();
    const rest = args.slice(1);

    async function صورة_بسيطة(endpoint) {
      const avatarUrl = await احصل_على_صورة(gintoki, m);
      const url = `https://api.some-random-api.com/canvas/misc/${endpoint}?avatar=${encodeURIComponent(avatarUrl)}`;
      const response = await axios.get(url, { responseType: 'arraybuffer' });
      await gintoki.sendMessage(chatId, { image: Buffer.from(response.data) }, { quoted: m });
    }

    try {
      switch (sub) {
        case 'قلب':
          await صورة_بسيطة('heart');
          break;

        case 'سجن':
          await صورة_بسيطة('jail');
          break;

        case 'كومنتيوتيوب': {
          const joined = rest.join(' ');
          const [username, comment] = joined.split('|').map(s => (s || '').trim());
          if (!username || !comment) {
            await gintokireply('⚠️ الاستعمال: مؤثرات كومنتيوتيوب الاسم|التعليق');
            return;
          }
          const avatarUrl = await احصل_على_صورة(gintoki, m);
          const params = new URLSearchParams({ username, comment, avatar: avatarUrl });
          const url = `https://api.some-random-api.com/canvas/misc/youtube-comment?${params.toString()}`;
          const response = await axios.get(url, { responseType: 'arraybuffer' });
          await gintoki.sendMessage(chatId, { image: Buffer.from(response.data) }, { quoted: m });
          break;
        }

        case 'تويت': {
          const joined = rest.join(' ');
          const [displayname, username, comment, theme] = joined.split('|').map(s => (s || '').trim());
          if (!displayname || !username || !comment) {
            await gintokireply('⚠️ الاستعمال: مؤثرات تويت الاسم|المعرف|التعليق|الوضع(اختياري dark/light)');
            return;
          }
          const avatarUrl = await احصل_على_صورة(gintoki, m);
          const params = new URLSearchParams({ displayname, username, comment, avatar: avatarUrl });
          if (theme) params.append('theme', theme);
          const url = `https://api.some-random-api.com/canvas/misc/tweet?${params.toString()}`;
          const response = await axios.get(url, { responseType: 'arraybuffer' });
          await gintoki.sendMessage(chatId, { image: Buffer.from(response.data) }, { quoted: m });
          break;
        }

        default:
          await gintokireply(`⚙️ الاستعمال: 

${ctx.usedPrefix + ctx.commandName} قلب
${ctx.usedPrefix + ctx.commandName} سجن
${ctx.usedPrefix + ctx.commandName} كومنتيوتيوب اسم|تعليق
${ctx.usedPrefix + ctx.commandName} تويت اسم|معرف|تعليق|الوضع`);
          break;
      }
    } catch (e) {
      console.error('خطأ في أمر مؤثرات:', e);
      await gintokireply(`❌ حصل خطأ أثناء إنشاء الصورة. حاول مرة أخرى. ${String(e)}`);
    }
  }
};