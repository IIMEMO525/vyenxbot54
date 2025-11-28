// plugins/zakhrafa-local.js
// زخرفة محلية 100٪ بدون API خارجي
module.exports = {
  name: 'زخرفه',
  aliases: ['زغرفه', 'زخرفة'],
  category: 'fun',
  description: 'يزخرف النص بخطوط ورموز (محلي بالكامل).',

  async execute({ gintoki, m, args, chatId, gintokireply }) {
    const text = (args || []).join(' ').trim();
    if (!text) return gintokireply('✨ اكتب الكلمة أو الجملة اللي تبي تزخرفها\nمثال: .زخرفه محمد');

    const fonts = [
      (t) => `🄿🅁🄴🅅🄸🄴🅆 ${t.split('').map(c => String.fromCharCode(c.charCodeAt(0) + 0x1D3F)).join('')}`,
      (t) => `Ⓟⓡⓔⓥⓘⓔⓦ ${t.split('').map(c => c + '̷').join('')}`,
      (t) => `𝓟𝓻𝓮𝓿𝓲𝓮𝔀 ${t}`,
      (t) => `𝕻𝖗𝖊𝖛𝖎𝖊𝖜 ${t}`,
      (t) => `🅿🆁🅴🆅🅸🅴🆆 ${t}`,
      (t) => `ₚᵣₑᵥᵢₑw ₜₑₓₜ ${t}`,
      (t) => `ᴾʳᵉᵛⁱᵉʷ ᵗᵉˣᵗ ${t}`,
      (t) => `𝒫𝓇𝑒𝓋𝒾𝑒𝓌 𝓉𝑒𝓍𝓉 ${t}`,
      (t) => `𝔸𝕚𝕫𝕖𝕟 𝕓𝕣𝕠𝕥𝕙𝕖𝕣 ${t}`,
      (t) => `Ⓐⓘⓩⓔⓝ ⓑⓡⓞⓣⓗⓔⓡ ${t}`,
      (t) => `🅰🅸🆉🅴🅽 🅱🆁🅾🆃🅷🅴🆁 ${t}`,
      (t) => `Ａｉｚｅｎ ｂｒｏｔｈｅｒ ${t}`,
      (t) => `𝑨𝒊𝒛𝒆𝒏 𝒃𝒓𝒐𝒕𝒉𝒆𝒓 ${t}`,
      (t) => `𝕬𝖎𝖟𝖊𝖓 𝖇𝖗𝖔𝖙𝖍𝖊𝖗 ${t}`,
      (t) => `𝗔𝗶𝘇𝗲𝗻 𝗯𝗿𝗼𝘁𝗵𝗲𝗿 ${t}`,
      (t) => `𝙰𝚒𝚣𝚎𝚗 𝚋𝚛𝚘𝚝𝚑𝚎𝚛 ${t}`,
      (t) => `🇦🇮🇿🇪🇳 🇧🇷🇴🇹🇭🇪🇷 ${t}`,
      (t) => `꧁༺${t}༻꧂`,
      (t) => `★彡 ${t} 彡★`,
      (t) => `𓆩♡${t}♡𓆪`,
      (t) => `♛ ${t} ♛`,
      (t) => `❖ ${t} ❖`,
      (t) => `⚜️ ${t} ⚜️`,
      (t) => `꧁༒☬ ${t} ☬༒꧂`,
      (t) => `❦ ${t} ❦`,
      (t) => `✧ ${t} ✧`,
      (t) => `❀ ${t} ❀`,
      (t) => `✨ ${t} ✨`,
      (t) => `☬🔥 ${t} 🔥☬`,
      (t) => `🐼 ${t} 🐝`,
      (t) => `🌸 ${t} 🌸`,
      (t) => `💫 ${t} 💫`
    ];

    const header = `╭══•ೋ•✦•ೋ•══╮\n✨ *زخارف متنوعة للنص* ✨\n「 ${text} 」\n╰══•ೋ•✦•ೋ•══╯\n\n`;
    const result = fonts.map((fn, i) => `${(i + 1).toString().padStart(2, '0')}. ${fn(text)}`).join('\n');
    const footer = `\n🔁 استخدم: .زخرفه <النص>\nمثال: .زخرفه محمد`;

    await gintoki.sendMessage(chatId, { text: header + result + footer }, { quoted: m });
  }
};