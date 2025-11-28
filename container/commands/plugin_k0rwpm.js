// install-deps.js - لتثبيت التبعيات تلقائياً
const { execSync } = require('child_process');

console.log('📦 جاري تثبيت المكتبات المطلوبة...');

try {
  execSync('npm install node-fetch@^2.6.7 file-type@^18.0.0 form-data@^4.0.0', { 
    stdio: 'inherit' 
  });
  console.log('✅ تم تثبيت المكتبات بنجاح!');
} catch (error) {
  console.error('❌ فشل في تثبيت المكتبات:', error);
}