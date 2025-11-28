const fs = require('fs');
const { join } = require('path');

module.exports = {
  command: ["اصلاح-اوامر"],
  category: "tools",
  description: "🔧 يصلّح الأوامر البايظة بإعادة بناء ملفاتها بقالب سليم",
  version: "1.0",

  async execute(sock, msg) {
    const pluginDir = join(process.cwd(), "plugins");
    const files = fs.readdirSync(pluginDir).filter(f => f.endsWith(".js"));
    const repaired = [];
    const seen = new Map();

    for (const file of files) {
      const filePath = join(pluginDir, file);
      let plugin;

      let fileNeedsFix = false;
      let missingCommand = false;
      let missingExecute = false;

      try {
        delete require.cache[require.resolve(filePath)];
        plugin = require(filePath);
      } catch (err) {
        fileNeedsFix = true;
      }

      if (plugin) {
        // command check
        if (!plugin.command || (Array.isArray(plugin.command) && plugin.command.length === 0)) {
          missingCommand = true;
        }

        // execute check
        if (typeof plugin.execute !== "function") {
          missingExecute = true;
        }

        // check duplicates
        let cmds = plugin.command;
        if (Array.isArray(cmds)) {
          cmds.forEach(cmd => {
            if (seen.has(cmd)) fileNeedsFix = true;
            else seen.set(cmd, file);
          });
        } else if (typeof cmds === "string") {
          if (seen.has(cmds)) fileNeedsFix = true;
          else seen.set(cmds, file);
        }
      }

      if (fileNeedsFix || missingCommand || missingExecute) {
        const safeName = file.replace(".js", "");

        // NEW CLEAN FILE TEMPLATE
        const newCode = `
// 🔧 ملف تم إصلاحه تلقائياً

module.exports = {
  command: ["${safeName}"],
  category: "tools",
  description: "ملف تم إصلاحه تلقائياً لأنه كان بايظ.",
  
  async execute(sock, msg) {
    await sock.sendMessage(msg.key.remoteJid, { 
      text: "✅ الأمر **${safeName}** اشتغل بعد الإصلاح التلقائي!" 
    }, { quoted: msg });
  }
};
        `;

        fs.writeFileSync(filePath, newCode);
        repaired.push(file);
      }
    }

    if (repaired.length === 0) {
      return sock.sendMessage(msg.key.remoteJid, {
        text: "✅ ما في أي أوامر تحتاج إصلاح.\nكل شي تمام!"
      }, { quoted: msg });
    }

    const message =
      `🔧 **تم إصلاح ${repaired.length} ملف**\n\n` +
      repaired.map(f => `- ${f}`).join("\n");

    await sock.sendMessage(msg.key.remoteJid, {
      text: message
    }, { quoted: msg });
  }
};