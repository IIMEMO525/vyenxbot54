const { exec } = require('child_process');
const { parseMention } = require('../lib/myfunc');
module.exports = {
  name: 'evalbot',
  category: 'المطور',
  owner: true,
  execute: async function(ctx) {
    console.log(ctx);
  },
  
  onMessage: async (ctx) => {
    const { m, rawText: budy, isMainOwner: isCreator, gintokireply, chatId, gintoki, med, addMoney, sendImage, react } = ctx;
    if (!budy) return;
    if (!isCreator) return;
    if (!ctx.isMainOwner) return;

    // ==== eval (async) ====
    if (budy.startsWith('=>')) {
      try {
        const result = await eval(`(async () => { return ${budy.slice(3)} })()`);
        await gintoki.sendMessage(chatId, { text: require('util').format(result) });
      } catch (e) {
        await gintokireply(String(e));
      }
    }

    // ==== eval sync ====
    else if (budy.startsWith('>')) {
      try {
        const code = budy.slice(2);
        const result = /await/i.test(code) ? await eval(`(async() => { ${code} })()`) : eval(code);
        await gintoki.sendMessage(chatId, { text: require('util').format(result) });
      } catch (e) {
        await gintokireply(String(e));
      }
    }

    // ==== exec shell ====
    else if (budy.startsWith('$')) {
      exec(budy.slice(2), (err, stdout) => {
        if (err) return gintokireply(`${err}`);
        if (stdout) return gintoki.sendMessage(chatId, { text: stdout });
      });
    }
  }
};