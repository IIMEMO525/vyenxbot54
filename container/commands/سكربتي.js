const fs = require('fs');
const path = require('path');
const archiver = require('archiver');
module.exports = {
  name: 'سكربتي',
  aliases: ['سكربت'],
  description: '📦 ضغط جميع ملفات السكربت في ملف ZIP (بدون node_modules والملفات المخفية)',
  category: 'المطور',
  owner: true,
  main: true,
  async execute({ m, gintoki }) {
    const zipFilePath = path.join(__dirname, '../سكربتي.zip');
    const output = fs.createWriteStream(zipFilePath);
    const archive = archiver('zip', { zlib: { level: 9 } });

    output.on('close', async () => {
      await gintoki.sendMessage(m.chat, {
        document: fs.readFileSync(zipFilePath),
        fileName: 'سكربتي.zip',
        mimetype: 'application/zip'
      }, { quoted: m });

      fs.unlinkSync(zipFilePath); // حذف الملف بعد الإرسال
    });

    archive.on('error', err => {
      console.error('❌ Archive error:', err);
      m.reply('❌ حدث خطأ أثناء ضغط الملفات.');
    });

    archive.pipe(output);

    const rootDir = path.resolve(__dirname, '../../');

    const shouldExclude = (relPath) => {
      return relPath.includes('node_modules') || relPath.includes('session') || relPath.includes('ملف_الاتصال') || relPath.split(path.sep).some(part => part.startsWith('.')) || relPath.split(path.sep).some(part => part.endsWith('.zip'));
    };

    const addFilesRecursively = (dir) => {
      const files = fs.readdirSync(dir);
      for (const file of files) {
        const fullPath = path.join(dir, file);
        const relPath = path.relative(rootDir, fullPath);

        if (shouldExclude(relPath)) continue;

        const stat = fs.statSync(fullPath);
        if (stat.isDirectory()) {
          addFilesRecursively(fullPath);
        } else {
          archive.file(fullPath, { name: relPath });
        }
      }
    };

    addFilesRecursively(rootDir);
    archive.finalize();
  }
};