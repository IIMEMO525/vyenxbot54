const { addWelcome, delWelcome, isWelcomeOn } = require('../lib/index');
const fs = require('fs');
const path = require('path');
const settings = require('../settings');

// دالة لمعالجة رسالة الترحيب واستبدال المتغيرات
async function formatWelcomeMessage(m, user, groupName, groupDesc) {
    return m
        .replace(/@منشن/g, `@${user}`)
        .replace(/@قروب/g, groupName)
        .replace(/@وصف/g, groupDesc);
}

module.exports = {
    name: 'ترحيب',
    ownerOnly: true,
    description: 'يدير رسايل الترحيب بالاعضاء الجدد في القروب.',
    category: 'الترحيب',
    execute: async function({ gintoki, chatId, m, args, gintokireply }) {
        const command = args[0]?.toLowerCase();
        const customMessage = args.slice(1).join(' ');

        if (!command) {
            return gintokireply(`📥 *يا هلا بالترحيبات!*\n\nاستخدم الاوامر اللي تحت:\n\n✅ *.ترحيب اون* — شغل الترحيب\n🛠️ *.ترحيب ضبط رسالتك اللي تبيها* — حط رسالة ترحيب من راسك\n🚫 *.ترحيب اوف* — طف الترحيب\n\n*وش الاشياء اللي تقدر تستخدمها في الرسالة؟:*
• @منشن - منشن العضو الجديد\n• @قروب - اسم القروب\n• @وصف - وصف القروب`);
        }

        if (command === 'اون') {
            if (await isWelcomeOn(chatId)) {
                return gintoki.sendMessage(chatId, { text: '⚠️ يا عمي الترحيب *شغال* من زمان، وش تحرى؟', quoted: m });
            }
            await addWelcome(chatId, true, null);
            return gintoki.sendMessage(chatId, { text: '✅ خلاص *اشتغل* الترحيب. الحين اكتب *.ترحيب ضبط [رسالتك]* عشان تضبطها على كيفك.', quoted: m });
        }

        if (command === 'اوف') {
            if (!(await isWelcomeOn(chatId))) {
                return gintokireply('⚠️ يا شيخ الترحيب *مبند* اصلا، وش قاعد تسوي؟');
            }
            await delWelcome(chatId);
            return gintokireply('✅ خلاص *بندنا* الترحيب في هالقروب.');
        }

        if (command === 'ضبط') {
            if (!customMessage) {
                return gintokireply('⚠️ عطنا رسالة ترحيب يا بعدي. مثال: *.ترحيب ضبط هلا والله نور القروب!*');
            }
            await addWelcome(chatId, true, customMessage);
            return gintokireply('✅ *تم* ضبط رسالة الترحيب بنجاح.');
        }

        return gintokireply(`❌ يا حبيبي الامر غلط. استخدم:\n*.ترحيب اون* - تشغيل\n*.ترحيب ضبط [رسالة]* - حط رسالة من عندك\n*.ترحيب اوف* - تعطيل`);
    },

    onGroupUpdate: async function(gintoki, update) {
        // ✅ فحص الأمان أول شيء
        if (!update || !update.id || typeof update.id !== 'string') return;
        const chatId = update.id;
        if (!chatId.endsWith('@g.us')) return;

        // 👇 بعدين كودك الأصلي كامل بدون حذف
        const { id, participants, action } = update;

        if (action === 'add') {
          const isWelcomeEnabled = await isWelcomeOn(id);
          if (!isWelcomeEnabled) return;

          const data = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/userGroupData.json')));
          const welcomeData = data.welcome[id];
          const defaultWelcomeMessage = welcomeData?.message || settings.welcomeMessage || 'يا هلا @منشن نورت القروب! 🎉';

          try {
            const groupMetadata = await gintoki.groupMetadata(id);
            const groupName = groupMetadata.subject;
            const groupDesc = groupMetadata.description || groupMetadata.desc || 'ما فيه وصف للقروب';

            if (participants && participants.length > 0) {
              for (const participant of participants) {
                const user = participant.split('@')[0];
                const formattedMessage = await formatWelcomeMessage(defaultWelcomeMessage, user, groupName, groupDesc);
                
                let ppUrl;
                try {
                  ppUrl = await gintoki.profilePictureUrl(participant, 'image');
                } catch {
                  ppUrl = 'https://files.catbox.moe/r9hjna.jpg';
                }

                await gintoki.sendMessage(id, {
                  image: { url: ppUrl },
                  caption: formattedMessage,
                  mentions: [participant]
                });
              }
            }
          } catch (error) {
            console.error('فيه مشكلة في الترحيب:', error);
            try {
              await gintokireply('⚠️ فيه مشكلة في الترحيب. الرجاء التواصل مع المطور.');
            } catch (sendError) {
              console.error('فشل إرسال رسالة الخطأ:', sendError);
            }
          }
        }
    }
};