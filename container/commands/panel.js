const { generateWAMessageFromContent, proto } = require("baileys-pro");

let botInstance = null;

let gameOwner = null; // الشخص اللي يبلّش أول

module.exports = {

  name: "اكس_ايوه",

  aliases: ["x", "اكس", "ايوه"],

  category: "العاب",

  init: function (gintoki) {

    if (botInstance) return;

    botInstance = gintoki;

    gintoki.ev.on("messages.update", async (updates) => {

      for (const update of updates) {

        if (update.update?.pollUpdates) {

          const pollUpdates = update.update.pollUpdates;

          for (const pollUpdate of pollUpdates) {

            const option = pollUpdate.vote?.selectedOption?.[0];

            if (!option) continue;

            const user = update.key.participant || update.key.remoteJid;

            // أول شخص يصوّت يصبح المالك

            if (!gameOwner) {

              gameOwner = user;

              await gintoki.sendMessage(update.key.remoteJid, {

                text: `👑 ${user.split("@")[0]} أصبح مالك اللعبة!`,

              });

            }

            // إذا شخص آخر حاول يبدأ

            if (user !== gameOwner && option === "مالك يبدأ") {

              await gintoki.sendMessage(update.key.remoteJid, {

                text: `❌ فقط المالك ${gameOwner.split("@")[0]} يستطيع البدء!`,

              });

              continue;

            }

            switch (option) {

              case "استسلام":

                await gintoki.sendMessage(update.key.remoteJid, {

                  text: `☠️ ${user.split("@")[0]} استسلم!`,

                });

                break;

              case "مالك يبدأ":

                if (user === gameOwner) {

                  await gintoki.sendMessage(update.key.remoteJid, {

                    text: `🔥 ${user.split("@")[0]} بدأ الجولة!`,

                  });

                }

                break;

              default:

                await gintoki.sendMessage(update.key.remoteJid, {

                  text: `❓ خيار غير معروف: ${option}`,

                });

            }

          }

        }

      }

    });

  },

  execute: async function ({ gintoki, chatId }) {

    gameOwner = null; // إعادة التهيئة لكل جولة

    const pollMessage = generateWAMessageFromContent(

      chatId,

      {

        pollCreationMessage: proto.Message.PollCreationMessage.create({

          name: "🎮 تحدي إكس إيوه",

          options: [

            { optionName: "مالك يبدأ" },

            { optionName: "استسلام" },

          ],

          selectableCount: 1,

        }),

      },

      {}

    );

    await gintoki.relayMessage(chatId, pollMessage.message, {

      messageId: pollMessage.key.id,

    });

  },

};