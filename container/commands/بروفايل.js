module.exports = { name: 'بروفايل', aliases: ['profile', 'بروفايل-قروب', 'بروفايلقروب'], category: 'مجموعات', desc: 'يبحث عن أقرب قروب مطابق للاسم اللي تعطيه ويعرض بروفايل القروب (اسم، جِيد، عدد الأعضاء، الوصف، المدير، صورة).', async execute({ gintoki, chatId, m, args }) { try { const query = (args || []).join(' ').trim(); if (!query) return gintoki.sendMessage(chatId, { text: 'اكتب اسم القروب أو جزء منه. مثال: .بروفايل شباح' }, { quoted: m });

// الحصول على جميع القروبات عبر participants
  let allGroups = [];
  try {
    if (typeof gintoki.groupFetchAllParticipating === 'function') {
      const fetched = await gintoki.groupFetchAllParticipating();
      allGroups = Object.values(fetched);
    }
  } catch (e) { /* تجاهل */ }

  if (!allGroups.length) return gintoki.sendMessage(chatId, { text: 'ما قدرت أجيب قائمة القروبات — تأكد من صلاحيات البوت.' }, { quoted: m });

  // normalize
  const normalized = allGroups.map(c => ({ id: c.id, name: c.subject || c.name || 'غير معروف' }));

  // بحث
  const qLower = query.toLowerCase();
  const includesMatches = normalized.filter(c => (c.name || '').toLowerCase().includes(qLower));

  function levenshtein(a, b) {
    const an = a ? a.length : 0;
    const bn = b ? b.length : 0;
    if (an === 0) return bn;
    if (bn === 0) return an;
    const matrix = Array.from({ length: an + 1 }, () => Array(bn + 1).fill(0));
    for (let i = 0; i <= an; i++) matrix[i][0] = i;
    for (let j = 0; j <= bn; j++) matrix[0][j] = j;
    for (let i = 1; i <= an; i++) {
      for (let j = 1; j <= bn; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        matrix[i][j] = Math.min(
          matrix[i - 1][j] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j - 1] + cost
        );
      }
    }
    return matrix[an][bn];
  }

  let candidates = includesMatches.length ? includesMatches : normalized.map(c => ({ ...c, score: 1 - (levenshtein(c.name.toLowerCase(), qLower) / Math.max(c.name.length, qLower.length || 1)) }));

  if (!includesMatches.length) {
    candidates.sort((a, b) => b.score - a.score);
  }

  const top = (includesMatches.length ? includesMatches : candidates).slice(0, 5);
  const exact = top.find(t => t.name.toLowerCase() === qLower);
  const chosen = exact || top[0];
  if (!chosen) return gintoki.sendMessage(chatId, { text: 'ما حصلت على أي قروب مطابق.' }, { quoted: m });

  // جلب الميتاداتا
  let meta = null;
  try {
    if (typeof gintoki.groupMetadata === 'function') meta = await gintoki.groupMetadata(chosen.id);
  } catch (e) { /* تجاهل */ }

  const name = meta?.subject || chosen.name;
  const jid = chosen.id;
  const owner = meta?.owner || meta?.creator || 'غير معلوم';
  const membersCount = (meta?.participants && meta.participants.length) || 'غير معلوم';
  const desc = meta?.desc || meta?.description || 'لا يوجد وصف.';

  let pUrl = null;
  try {
    if (typeof gintoki.profilePictureUrl === 'function') pUrl = await gintoki.profilePictureUrl(jid, 'image');
  } catch (e) { }

  const text = [
    `اسم القروب: ${name}`,
    `JID: ${jid}`,
    `المدير/المالك: ${owner}`,
    `عدد الأعضاء: ${membersCount}`,
    `الوصف: ${desc}`,
    '',
    `مطابقة من البحث: "${query}"`,
    `أفضل نتائج مشابهة:`
  ].join('\n');

  const listText = top.map((t, i) => `${i + 1}. ${t.name} — ${t.id}${t.score !== undefined ? ` — تشابه ${(t.score * 100).toFixed(1)}%` : ''}`).join('\n');

  if (pUrl) {
    const caption = `${text}\n\n${listText}`;
    await gintoki.sendMessage(chatId, { image: { url: pUrl }, caption }, { quoted: m });
  } else {
    const full = `${text}\n\n${listText}`;
    await gintoki.sendMessage(chatId, { text: full }, { quoted: m });
  }

} catch (err) {
  console.error(err);
  try { await gintoki.sendMessage(chatId, { text: 'حصل خطأ وقت تنفيذ الأمر — شوف اللوق.' }, { quoted: m }); } catch (e) { }
}

} };