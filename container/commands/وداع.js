const { addGoodbye, delGoodBye, isGoodByeOn } = require('../lib/index');
const fs = require('fs');
const path = require('path');
const settings = require('../settings');

// دالة لمعالجة رسالة الوداع واستبدال المتغيرات
async function formatGoodbyeMessage(m, user, groupName) {
    return m
        .replace(/@منشن/g, `@${user}`)
        .replace(/@قروب/g, groupName);
}

module.exports = {
    name: 'وداع',
    ownerOnly: true,
    description: 'يدير رسايل الوداع للاعضاء اللي يطلعون من القروب.',
    category: 'الترحيب',
    execute: async function({ gintoki, chatId, m, args, gintokireply }) {
        const command = args[0]?.toLowerCase();
        const customMessage = args.slice(1).join(' ');

        if (!command) {
            return gintokireply(`📤 *إدارة رسائل الوداع!*\n\nاستخدم الأوامر اللي تحت:\n\n✅ *.وداع اون* — شغل الوداع\n🛠️ *.وداع ضبط [رسالتك]* — حط رسالة وداع من راسك\n🚫 *.وداع اوف* — طف الوداع\n\n*وش الاشياء اللي تقدر تستخدمها في الرسالة؟:*\n• @منشن - منشن العضو اللي خرج\n• @قروب - اسم القروب`);
        }

        if (command === 'اون') {
            if (await isGoodByeOn(chatId)) {
                return gintoki.sendMessage(chatId, { text: '⚠️ يا عمي الوداع *شغال* من قبل، وش تنتظر؟', quoted: m });
            }
            await addGoodbye(chatId, true, null);
            return gintoki.sendMessage(chatId, { text: '✅ تمام، *اشتغل* الوداع. الحين اكتب *.وداع ضبط [رسالتك]* عشان تضبطها على كيفك.', quoted: m });
        }

        if (command === 'اوف') {
            if (!(await isGoodByeOn(chatId))) {
                return gintokireply('⚠️ يا شيخ الوداع *مبند* أصلاً، وش تسوي؟');
            }
            await delGoodBye(chatId);
            return gintokireply('✅ خلاص *بندنا* الوداع في هالقروب.');
        }

        if (command === 'ضبط') {
            if (!customMessage) {
                return gintokireply('⚠️ عطنا رسالة وداع يا بعدي. مثال: *.وداع ضبط مع السلامة يا بعدي!*');
            }
            await addGoodbye(chatId, true, customMessage);
            return gintokireply('✅ *تم* ضبط رسالة الوداع بنجاح.');
        }

        return gintokireply(`❌ الأمر غلط. استخدم:\n*.وداع اون* - تشغيل\n*.وداع ضبط [رسالة]* - تخصيص الرسالة\n*.وداع اوف* - تعطيل`);
    },

    onGroupUpdate: async function(gintoki, update) {
        const { id, participants, action } = update;
        if (!id.endsWith('@g.us')) return;

        if (action === 'remove') {
            const isGoodbyeEnabled = await isGoodByeOn(id);
            if (!isGoodbyeEnabled) return;

            const data = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/userGroupData.json')));
            const goodbyeData = data.goodbye?.[id];
            const defaultGoodbyeMessage = goodbyeData?.message || settings.goodbyeMessage || 'مع السلامة @منشن 👋 نتمنى لك التوفيق!';

            try {
                const groupMetadata = await gintoki.groupMetadata(id);
                const groupName = groupMetadata.subject;

                if (participants && participants.length > 0) {
                    for (const participant of participants) {
                        const user = participant.split('@')[0];
                        const formattedMessage = await formatGoodbyeMessage(defaultGoodbyeMessage, user, groupName);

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
                console.error('فيه مشكلة في الوداع:', error);
                try {
                    await gintokireply('⚠️ صار خطأ في نظام الوداع، تواصل مع المطور.');
                } catch (sendError) {
                    console.error('فشل إرسال رسالة الخطأ:', sendError);
                }
            }
        }
    }
};