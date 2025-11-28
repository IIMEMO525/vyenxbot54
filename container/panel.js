const axios = require('axios');

const { proto, generateWAMessageFromContent, prepareWAMessageMedia } = require('baileys-pro');

let botInstance = null;

const pollSessions = new Map();

module.exports = {

  name: 'لوحة_التحكم',

  aliases: ['panel', 'control', 'تحكم'],

  category: 'إدارة',

  adminOnly: true,

  // تشغيل مرة واحدة عند بدء البوت

  init: function (gintoki) {

    if (botInstance !== null) return;

    botInstance = gintoki;

    gintoki.ev.on('messages.update', async (updates) => {

      for (const update of updates) {

        if (update.update?.pollUpdates) {

          const pollUpdates = update.update.pollUpdates;

          for (const pollUpdate of pollUpdates) {

            await handlePollUpdate(gintoki, update.key, pollUpdate);

          }

        }

      }

    });

  },

  // لما المستخدم يكتب الأمر "لوحة_التحكم"

  execute: async function ({ gintoki, chatId, m }) {

    const message = `

╭───⌬ *لوحة التحكم* ⌬───╮

│ 🟢 تشغيل البوت

│ 🔴 إيقاف البوت

│ 📊 حالة الجروبات

│ 🧩 إعدادات

╰────────────────────╯

    `;

    await gintoki.sendMessage(chatId, { text: message });

  },

};

// دالة التعامل مع تحديثات الاستفتاء (poll)

async function handlePollUpdate(gintoki, key, pollUpdate) {

  try {

    const pollName = key?.id || 'unknown_poll';

    const votes = pollUpdate?.vote?.selectedOption || [];

    console.log(`📊 Poll update received: ${pollName}, Votes: ${votes.join(', ')}`);

    // مثال: ممكن تضيف هنا أوامر للتحكم بالبروبوت بناء على التصويت

  } catch (err) {

    console.error('❌ خطأ في handlePollUpdate:', err);

  }

}