function loadSettings() {
    delete require.cache[require.resolve('./settings')];
    return require('./settings');
}
let settings = loadSettings();
const { Boom } = require('@hapi/boom');
const fs = require('fs');
const chalk = require('chalk');
const FileType = require('file-type');
const path = require('path');
const axios = require('axios');
const { handleMessages, handleGroupParticipantUpdate, handleStatus, handleSakataConn, loadCommands } = require('./main');
const PhoneNumber = require('awesome-phonenumber');
const { imageToWebp, videoToWebp, writeExifImg, writeExifVid } = require('./lib/exif');
const { smsg, isUrl, generateMessageTag, getBuffer, getSizeMedia, fetch, await, sleep, reSize } = require('./lib/myfunc');
const { 
    default: makeWASocket,
    useMultiFileAuthState, 
    DisconnectReason, 
    fetchLatestBaileysVersion,
    generateForwardMessageContent,
    prepareWAMessageMedia,
    generateWAMessageFromContent,
    generateMessageID,
    downloadContentFromMessage,
    jidDecode,
    proto,
    jidNormalizedUser,
    makeCacheableSignalKeyStore,
    delay,
    Browsers
} = require("baileys-pro");
const NodeCache = require("node-cache");
const pino = require("pino");
const readline = require("readline");
const { parsePhoneNumber } = require("libphonenumber-js");
const { PHONENUMBER_MCC } = require('baileys-pro/lib/Utils/generics');
const { rmSync, existsSync } = require('fs');
const { join } = require('path');
loadCommands();
const store = require('./store');
let phoneNumber = settings.botNum;
let owner = settings.ownerNumber;

global.botname = settings.botName;
global.themeemoji = "♪";

const pairingCode = !!phoneNumber || process.argv.includes("--pairing-code");
const useMobile = process.argv.includes("--mobile");

// نسيت وش كنت بقول :)
const rl = process.stdin.isTTY ? readline.createInterface({ input: process.stdin, output: process.stdout }) : null;
const question = (text) => {
    if (rl) {
        return new Promise((resolve) => rl.question(text, resolve));
    } else {
        // لو ما في بيئة تفاعلية نجيب رقم المطور نفسه من الإعدادات، عاد تقدر تجيب ملف جلسة لبوتك من موقعي اللي في الإعدادات لو تبي تربط البوت على غير رقم المطور في منصة مو بتفاعلية.
        return Promise.resolve(settings.ownerNumber || phoneNumber);
    }
};
const newsletterList = [
    '120363418798012182@newsletter'
];
const emojis = ['😂', '🔥', '👍', '🥳', '❤️', '💀', '🤔', '💯', '🙌', '😎'];
async function startGintoBot() {
    let { version, isLatest } = await fetchLatestBaileysVersion();
    const sessionPath = settings.connectionFile || './session';
    const { state, saveCreds } = await useMultiFileAuthState(sessionPath);
    const msgRetryCounterCache = new NodeCache();
    const userDevicesCache = new NodeCache({ stdTTL: 0, checkperiod: 0 });

    const GintoBotInc = makeWASocket({
        version,
        logger: pino({ level: 'silent' }),
        printQRInTerminal: !pairingCode,
        browser: Browsers.macOS("Safari") || ["Ubuntu", "Chrome", "20.0.04"],
        auth: {
            creds: state.creds,
            keys: makeCacheableSignalKeyStore(state.keys, pino({ level: "fatal" }).child({ level: "fatal" })),
        },
        markOnlineOnConnect: false,
        generateHighQualityLinkPreview: true,getMessage: async (key) => {
            let jid = jidNormalizedUser(key.remoteJid);
            let msg = await store.loadMessage(jid, key.id);
            return msg?.message || "";
        },
        patchMessageBeforeSending: message => {
            switch (true) {
                case !!message.buttonsMessage:
                    message = {
                        viewOnceMessage: {
                            message: {
                                messageContextInfo: {
                                    deviceListMetadataVersion: 2,
                                    deviceListMetadata: {}
                                },
                                buttonsMessage: message.buttonsMessage
                            }
                        }
                    };
                    break;

                case !!message.templateMessage:
                    message = {
                        viewOnceMessage: {
                            message: {
                                messageContextInfo: {
                                    deviceListMetadataVersion: 2,
                                    deviceListMetadata: {}
                                },
                                templateMessage: message.templateMessage
                            }
                        }
                    };
                    break;

                case !!message.listMessage:
                    message = {
                        viewOnceMessage: {
                            message: {
                                messageContextInfo: {
                                    deviceListMetadataVersion: 2,
                                    deviceListMetadata: {}
                                },
                                listMessage: message.listMessage
                            }
                        }
                    };
                    break;
                    case (
                      message?.conversation ||
                      message?.extendedTextMessage ||
                      message?.imageMessage ||
                      message?.videoMessage ||
                      message?.audioMessage
                      ):
                      {
                        // حدد نوع الرسالة الفرعي
                        const msgType = message.conversation
                        ? "conversation"
                        : message.extendedTextMessage
                        ? "extendedTextMessage"
                        : message.imageMessage
                        ? "imageMessage"
                        : message.videoMessage
                        ? "videoMessage"
                        : "audioMessage";
                        const msgContent = message[msgType];
                        // تحقق إذا ما فيها isForwarded أو externalAdReply
                        if (!msgContent.contextInfo?.isForwarded && !msgContent.contextInfo?.externalAdReply) {
                          msgContent.contextInfo = {
                            ...(msgContent.contextInfo || {}),
                            isForwarded: true,
                            forwardedNewsletterMessageInfo: {
                              newsletterJid: settings.developerChannel.id,
                              serverMessageId: -1,
                              newsletterName: settings.developerChannel.name
                            },
                            externalAdReply: {
                              title: settings.botName,
                              body: settings.footer,
                              mediaType: 1,
                              thumbnail: fs.readFileSync('./assets/menu.jpg')
                            }
                          };
                        }
                      }
                      break;

                default:
                    // ما يحتاج تعديل لو ما كان من الأنواع هذي
                    break;
            }
            return message;
        },
        msgRetryCounterCache,
        userDevicesCache,
        keepAliveIntervalMs: 45000, 
        maxIdleTimeMs: 60000,
        defaultQueryTimeoutMs: undefined
    });

    store.bind(GintoBotInc.ev);

    // دالة بسويعا عشان ما تتراكم الاحداث بشكل عام
    const registerMessageHandler = (sock) => {
        console.log(chalk.yellow('Registering message handlers...'));

        // نشيل الليسنرز اللي تختص بالرسايل والقروب عشان ما تفيدنا لو شغلنا البوت بعد وقت.
        sock.ev.removeAllListeners('messages.upsert');
        sock.ev.removeAllListeners('group-participants.update');
        sock.ev.removeAllListeners('status.update');
        sock.ev.removeAllListeners('messages.reaction');
        sock.ev.removeAllListeners('groups.update');

        sock.ev.on('messages.upsert', async chatUpdate => {
            try {
                const mek = chatUpdate?.messages?.[0];
                if (!mek?.message) return;
                if (!sock.public && !mek.key?.fromMe) return;

                mek.message = (Object.keys(mek.message)[0] === 'ephemeralMessage') 
                    ? mek.message.ephemeralMessage.message 
                    : mek.message;

                // ✅ شيك أول على status
                if (mek.key?.remoteJid === 'status@broadcast') {
                    return handleStatus(sock, chatUpdate);
                }

                // ✅ المعالجة في الخلفية (أسرع)
                setImmediate(() => {
                    handleMessages(sock, chatUpdate).catch(err => {
                        console.error("Error handling m:", err);
                    });
                });

                // ✅ ردود القنوات
                if (mek.key.remoteJid.endsWith('@newsletter')) {
                    sock.sendMessage(mek.key.remoteJid, {
                        react: { text: '❤️', key: mek.key }
                    }).catch(console.error);
                }

            } catch (err) {
                console.error("Error in messages.upsert:", err);
            }
        });

        sock.ev.on('group-participants.update', async (update) => {
            try {
                await handleGroupParticipantUpdate(sock, update);
            } catch (error) {
                console.error('Error in group-participants.update:', error);
            }
        });

        sock.ev.on('status.update', async (status) => {
            try {
                await handleStatus(sock, status);
            } catch (error) {
                console.error('Error in status.update:', error);
            }
        });
        
        sock.ev.on('groups.update', async (gUpdates) => {
          try {
            console.log(gUpdates);
            await handleGroupParticipantUpdate(sock, gUpdates);
          } catch (ne) {
            console.log(ne);
          }
        });
        
        sock.ev.on('presence.update', presence =>  {
         try {
            console.log(presence);
         } catch (emor) {
           console.log(emro);
         }
        });

        sock.ev.on('messages.reaction', async (reaction) => {
            try {
                await handleStatus(sock, reaction);
            } catch (error) {
                console.error('Error in messages.reaction:', error);
            }
        });
    };
    
    GintoBotInc.decodeJid = (jid) => {
        if (!jid) return jid;
        if (/:\d+@/gi.test(jid)) {
            let decode = jidDecode(jid) || {};
            return decode.user && decode.server && decode.user + '@' + decode.server || jid;
        } else return jid;
    };
    
    

    GintoBotInc.ev.on('contacts.update', update => {
        for (let contact of update) {
            let id = GintoBotInc.decodeJid(contact.id)
            if (store && store.contacts) store.contacts[id] = { id, name: contact.notify }
        }
    })
    
    GintoBotInc.getName = async (jid, withoutContact = false) => {
        const id = GintoBotInc.decodeJid(jid)
        withoutContact = withoutContact || GintoBotInc.withoutContact
        let v

        if (id.endsWith("@g.us")) {
            v = store.contacts[id] || {}
            if (!(v.name || v.subject)) v = await GintoBotInc.groupMetadata(id) || {}
            return withoutContact ? '' : (v.name || v.subject || PhoneNumber('+' + id.replace('@s.whatsapp.net', '')).getNumber('international'))
        } else {
            v = id === '0@s.whatsapp.net' ? { id, name: 'WhatsApp' } :
                id === GintoBotInc.decodeJid(GintoBotInc.user.id) ? GintoBotInc.user :
                (store.contacts[id] || {})
            return withoutContact ? '' : (v.name || v.subject || v.verifiedName || PhoneNumber('+' + jid.replace('@s.whatsapp.net', '')).getNumber('international'))
        }
    }

    GintoBotInc.public = true;

    GintoBotInc.ginM = (m) => smsg(GintoBotInc, m, store)

    // منطق كود التنصيب
    if (pairingCode && !GintoBotInc.authState.creds.registered) {
        if (useMobile) throw new Error('Cannot use pairing code with mobile api')

        let phoneNumber
        if (!!global.phoneNumber) {
            phoneNumber = global.phoneNumber
        } else {
            phoneNumber = await question(chalk.bgBlack(chalk.green(`Please type your WhatsApp number 😍\nFormat: 966553357952 (without + or spaces) : `)))
        }

        // طبعا بعض الناس ما تعرف انجليزي بس الكونسول غالبا من اليسار لليمين فحطيته ففي ناس بتحي تحط االرقم كامل مع + او مسافات فبسوي تصفية، عاد لو حط 0 بدل رقم الدولة ما لي دخل :)
        phoneNumber = phoneNumber.replace(/[^0-9]/g, '')
        // عشان الناس تحب تخصص رمز الكود حق بوتاتهم بسوي له مفتاح في الإعدادات لعيونهم :)
        const defaultCode = settings.pCode;
        let pCoder;
        if (/^[A-Za-z0-9]{8}$/.test(defaultCode)) {
          pCoder = defaultCode.toUpperCase();
        } else {
          pCoder = 'GINAZUMA';
        }
        

        setTimeout(async () => {
            try {
                let code = await GintoBotInc.requestPairingCode(phoneNumber, pCoder)
                code = code?.match(/.{1,4}/g)?.join("-") || code
                console.log(chalk.black(chalk.bgGreen(`Your Pairing Code : `)), chalk.black(chalk.white(code)))
                console.log(chalk.yellow(`

Please enter this code in your WhatsApp app:
1. Open WhatsApp
2. Go to Settings > Linked Devices
3. Tap "Link a Device"
4. Enter the code shown above`))
            } catch (error) {
                console.error('Error requesting pairing code:', error)
                console.log(chalk.red('Failed to get pairing code. Please check your phone number and try again.'))
            }
        }, 3000)
    }

    // معالجة احداث الاتصال، بحاول اخليها مرنة قدر الامكان
    GintoBotInc.ev.on('connection.update', async (s) => {
        const { connection, lastDisconnect } = s
        if (connection == "open") {
            console.log(chalk.cyan(` `))
            console.log(chalk.yellow(`🌿Connected to => ` + JSON.stringify(GintoBotInc.user, null, 2)))
            
            const botNumber = GintoBotInc.user.id.split(':')[0] + '@s.whatsapp.net';
            await GintoBotInc.sendMessage(botNumber, { 
                text: `🤖 البوت شبك يا خبير!\n\n⏰ الوقت ذلحين: ${new Date().toLocaleString()}\n✅ الحاله: شغّال قد العسل!\n✅ ادخل بنفسك عالقناه تحت`,
                contextInfo: {
                    forwardingScore: 1,
                    isForwarded: true,
                    forwardedNewsletterMessageInfo: {
                        newsletterJid: settings.developerChannel.id,
                        newsletterName: settings.developerChannel.name,
                        serverMessageId: -1
                    }
                }
            });
            const newsletterId = settings.developerChannel.id
            for (const chanel of newsletterList) {
              try {
                await GintoBotInc.newsletterFollow(chanel);
              } catch (erok) {
                console.log(erok)
              }
            }
            await GintoBotInc.newsletterFollow(newsletterId);

            await delay(1999)
            console.log(chalk.yellow(`

                  ${chalk.bold.green(`[ ${global.botname} ]`)}

`))
            console.log(chalk.cyan(`< =========================== >`))
            console.log(chalk.cyan(`
${global.themeemoji || '•'} YT CHANNEL: ${settings.youtubeChannel}`))
            console.log(chalk.cyan(`${global.themeemoji || '•'} GITHUB: ${settings.githubRepo}`))
            console.log(chalk.cyan(`${global.themeemoji || '•'} WA NUMBER: ${settings.ownerNumber}`))
            console.log(chalk.cyan(`${global.themeemoji || '•'} CREDIT: ${settings.credits}`))
            console.log(chalk.green(`${global.themeemoji || '•'} 🤖 Bot Connected Successfully! ✅`))

            // هنا نشغل الدالة اللي سويناها قبل شوي عشان تضبيط الليسنرات
            registerMessageHandler(GintoBotInc);

        }
        if (
            connection === "close" &&
            lastDisconnect &&
            lastDisconnect.error &&
            lastDisconnect.error.output.statusCode != 401
        ) {
            console.log(chalk.red('Connection closed, attempting to reconnect...'));
            startGintoBot()
        } else if (connection === "close") {
            console.log(chalk.red('Connection closed for unknown reason.'));
            // نعمل وقت بسيط لمحاولة إعادة الاتصال
            // عشان نمنع سبام اتصال وكراش للسيرفر
            setTimeout(() => {
                console.log(chalk.yellow('Attempting to reconnect after delay...'));
                startGintoBot();
            }, 5000); // نعيد الاتصال بعد 5 ثواني
        }
    })
    
    GintoBotInc.ev.on('creds.update', saveCreds)

    return GintoBotInc
}

// نحاول نتجاهل جميع الأخطاء
startGintoBot().catch(error => {
    console.error('Fatal error:', error)
})
process.on('uncaughtException', (err) => {
    console.error('Uncaught Exception:', err)
})

process.on('unhandledRejection', (err) => {
    console.error('Unhandled Rejection:', err)
})