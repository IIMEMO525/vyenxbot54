const { isJidGroup } = require('baileys-pro');
const { getAntilink, incrementWarningCount, resetWarningCount, isSudo } = require('../lib/index');
const config = require('../config');

const WARN_COUNT = config.WARN_COUNT || 3;

/**
 * يشيك اذا الكلام فيه رابط ولا لا.
 *
 * @param {string} str - الكلام اللي بنشوفه.
 * @returns {boolean} - صح اذا فيه رابط, غلط اذا ما فيه.
 */
function containsURL(str) {
	const urlRegex = /(https?:\/\/)?([a-z0-9-]+\.)+[a-z]{2,}(\/[^\s]*)?/i;
	return urlRegex.test(str);
}

/**
 * هذا اللي يسوي شغل مكافحة الروابط في القروبات.
 *
 * @param {object} msg - الرسالة اللي جت.
 * @param {object} sock - السوكت اللي بنرسل منه.
 */
async function Antilink(msg, sock) {
	const jid = msg.key.remoteJid;
	if (!isJidGroup(jid)) return; // اذا مهب قروب, فكنا.

	const SenderMessage = msg.message?.conversation || 
						 msg.message?.extendedTextMessage?.text || '';
	if (!SenderMessage || typeof SenderMessage !== 'string') return; // اذا ما فيه كلام, برضه فكنا.

	const sender = msg.key.participant;
	if (!sender) return; // اذا ما فيه مرسل, فكنا بعد.
	
	// اذا المرسل ادمن ولا سودو, طنش.
	const isAdmin = await isSudo(sender);
	if (isAdmin) return;

	if (!containsURL(SenderMessage.trim())) return; // اذا ما فيه رابط, خلاص.
	
	const antilinkConfig = await getAntilink(jid, 'on');
	if (!antilinkConfig) return; // اذا مكافحة الروابط مب شغالة, مع السلامة.

	const action = antilinkConfig.action; // وش بنسوي باللي يرسل رابط؟
	
	try {
		// اول شي احذف الرسالة.
		await sock.sendMessage(jid, { delete: msg.key });

		switch (action) {
			case 'delete': // نحذف الرسالة بس.
				await sock.sendMessage(jid, { 
					text: `\`\`\`@${sender.split('@')[0]} ممنوع الروابط هنا يا حبيبي\`\`\``,
					mentions: [sender] 
				});
				break;

			case 'kick': // نطرده من القروب.
				await sock.groupParticipantsUpdate(jid, [sender], 'remove');
				await sock.sendMessage(jid, {
					text: `\`\`\`@${sender.split('@')[0]} مع السلامة, انطرد عشان الروابط\`\`\``,
					mentions: [sender]
				});
				break;

			case 'warn': // نعطيه انذار.
				const warningCount = await incrementWarningCount(jid, sender);
				if (warningCount >= WARN_COUNT) { // اذا وصل عدد الانذارات للحد, اطرده.
					await sock.groupParticipantsUpdate(jid, [sender], 'remove');
					await resetWarningCount(jid, sender);
					await sock.sendMessage(jid, {
						text: `\`\`\`@${sender.split('@')[0]} خلاص, بعد ${WARN_COUNT} انذارات, برا القروب\`\`\``,
						mentions: [sender]
					});
				} else { // لسه ما وصل الحد, نعطيه انذار.
					await sock.sendMessage(jid, {
						text: `\`\`\`@${sender.split('@')[0]} انذار رقم ${warningCount}/${WARN_COUNT} عشان الروابط\`\`\``,
						mentions: [sender]
					});
				}
				break;
		}
	} catch (error) {
		console.error('Error in Antilink:', error); // اذا صار فيه مشكلة, علمنا.
	}
}

module.exports = { Antilink };
