const fs = require('fs');
const path = require('path');
const { downloadMediaMessage } = require('baileys-pro');

const nicknamesFile = path.join(__dirname, '../data/nicknames.json');
const tmpDir = path.join(__dirname, '../tmmp');
if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, { recursive: true });

// تحميل الألقاب من الملف
function loadNicknames() {
    try {
        return JSON.parse(fs.readFileSync(nicknamesFile, 'utf8'));
    } catch {
        return {};
    }
}

// حفظ الألقاب
function saveNicknames(data) {
    fs.writeFileSync(nicknamesFile, JSON.stringify(data, null, 2));
}

// حفظ صورة مؤقتة
async function saveTempImage(gintoki, m, chatId, userId) {
    try {
        const quotedMessage = m.message?.extendedTextMessage?.contextInfo?.quotedMessage;
        if (!quotedMessage || !quotedMessage.imageMessage) {
            throw new Error('❌ لازم ترد على صورة');
        }

        const quoted = { message: { imageMessage: quotedMessage.imageMessage } };
        const buffer = await downloadMediaMessage(quoted, 'buffer', {}, {});
        const fileName = `${chatId}_${userId}.jpg`;
        const filePath = path.join(tmpDir, fileName);

        fs.writeFileSync(filePath, buffer);
        return filePath;
    } catch (err) {
        throw err;
    }
}

// تنسيق رسالة الترحيب
async function formatNicknameWelcome(m, nickname, userId, gender) {
    let genderText = '';
    if (gender === 'ولد') {
        genderText = 'يا هلا بك يا ';
    } else if (gender === 'بنت') {
        genderText = 'يا هلا بك يا ';
    }

    return m
        .replace(/@منشن/g, `@${userId}`)
        .replace(/@لقب/g, nickname)
        .replace(/@جنس/g, genderText);
}

module.exports = {
    name: 'تسجيل',
    description: 'تسجيل لقب وصورة وجنس مستخدم للترحيب بالألقاب.',
    category: 'الترحيب',
    adminOnly: true,

    // أمر التسجيل
    execute: async function({ gintoki, chatId, m, args, gintokireply }) {
        if (!m.message.extendedTextMessage?.contextInfo?.quotedMessage) {
            return gintokireply('❌ لازم ترد على صورة مع أمر .تسجيل');
        }

        const quoted = m.message.extendedTextMessage.contextInfo.quotedMessage;
        if (!quoted.imageMessage) {
            return gintokireply('❌ لازم الرد يكون على صورة');
        }

        const targetMention = args[0];
        const nickname = args.slice(1, -1).join(' ');
        const gender = args.slice(-1)[0];

        if (!targetMention || !nickname || !gender) {
            return gintokireply('❌ الصيغة: .تسجيل @username لقب جنس (ولد/بنت)');
        }

        if (gender !== 'ولد' && gender !== 'بنت') {
            return gintokireply('❌ الجنس يجب أن يكون "ولد" أو "بنت"');
        }

        const userId = targetMention.replace(/[@!]/g, '').split('@')[0];

        try {
            const filePath = await saveTempImage(gintoki, m, chatId, userId);
            const nicknames = loadNicknames();

            if (!nicknames[chatId]) {
                nicknames[chatId] = {
                    users: {},
                    welcomeEnabled: false,
                    welcomeMessage: null
                };
            }

            nicknames[chatId].users[userId] = {
                nickname,
                imagePath: filePath,
                gender: gender
            };

            saveNicknames(nicknames);
            return gintokireply(`✅ تم تسجيل اللقب والصورة والجنس لهذا المستخدم.`);
        } catch (err) {
            console.error(err);
            return gintokireply('❌ حدث خطأ أثناء حفظ الصورة.');
        }
    },

    // رسائل التفعيل
    onMessage: async function({ gintoki, chatId, m, rawText, gintokireply }) {
        const nicknames = loadNicknames();
        if (!nicknames[chatId]) return;

        const text = rawText.trim();
        if (text === 'ترحيب هنا جينتوكي' || text === 'ترحيب مو هنا جينتوكي') {
            if (!m.message.extendedTextMessage?.contextInfo?.quotedMessage) return;

            const botUser = gintoki.user.id.split(':')[0] + '@s.whatsapp.net';
            const quotedId = m.message.extendedTextMessage.contextInfo.participant;
            const quotedMsg = m.message.extendedTextMessage.contextInfo.quotedMessage;

            if (quotedId !== botUser) return;

            if (text === 'ترحيب هنا جينتوكي') {
                nicknames[chatId].welcomeEnabled = true;
                const welcomeText = quotedMsg.conversation || quotedMsg.extendedTextMessage?.text || '';
                nicknames[chatId].welcomeMessage = welcomeText;
                saveNicknames(nicknames);
                await gintokireply('✅ تم تفعيل ترحيب الألقاب في هذا الجروب.');
            } else {
                nicknames[chatId].welcomeEnabled = false;
                nicknames[chatId].welcomeMessage = null;
                saveNicknames(nicknames);
                await gintokireply('✅ تم إيقاف ترحيب الألقاب في هذا الجروب.');
            }
        }
    },

    // ترحيب عند دخول عضو جديد
    onGroupUpdate: async function(gintoki, update) {
        try {
            if (!update || !update.id || typeof update.id !== 'string') return;
            const { id, participants, action } = update;
            if (!id.endsWith('@g.us')) return;

            const nicknames = loadNicknames();
            if (!nicknames[id] || !nicknames[id].welcomeEnabled) return;

            if (action === 'add') {
                if (!participants || participants.length === 0) return;
                const welcomeText = nicknames[id].welcomeMessage || 'يا هلا @منشن، لقبك: @لقب!';

                for (const participant of participants) {
                    const userId = participant.split('@')[0];
                    if (!nicknames[id].users[userId]) continue;

                    const { nickname, imagePath, gender } = nicknames[id].users[userId];
                    const formattedText = await formatNicknameWelcome(welcomeText, nickname, userId, gender);

                    try {
                        await gintoki.sendMessage(id, {
                            image: { url: imagePath },
                            caption: formattedText,
                            mentions: [participant]
                        });

                        delete nicknames[id].users[userId];
                        saveNicknames(nicknames);

                        if (fs.existsSync(imagePath)) fs.unlinkSync(imagePath);
                    } catch (error) {
                        console.error('خطأ في إرسال ترحيب الألقاب:', error);
                    }
                }
            }
        } catch (err) {
            console.error('خطأ في onGroupUpdate:', err);
        }
    }
};