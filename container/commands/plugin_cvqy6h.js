// استقبال البوتات المربوطة
app.post('/api/linked-device', (req, res) => {
  const { event, sessionId, creator, data } = req.body;
  
  if (event === 'connected') {
    console.log(`✅ جهاز مربوط: ${sessionId} من ${creator}`);
    // حفظ معلومات الجلسة
  }
  
  res.json({ status: 'ok' });
});

// معالجة الأوامر من البوتات المربوطة
app.post('/api/process-command', async (req, res) => {
  const { sessionId, command, userInfo, creator } = req.body;
  
  // معالجة الأمر بنفس طريقة البوت الرئيسي
  const result = await processCommand(command, userInfo, sessionId);
  
  res.json({ reply: result });
});