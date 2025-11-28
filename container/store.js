const fs = require('fs');
const path = require('path');

const STORE_FILE = path.join(__dirname, 'store.json');

// تحميل البيانات من الملف إذا موجود
function loadStore() {
    if (fs.existsSync(STORE_FILE)) {
        try {
            return JSON.parse(fs.readFileSync(STORE_FILE, 'utf8'));
        } catch (e) {
            console.error('خطأ بقراءة store.json:', e);
            return { messages: {}, contacts: {}, chats: {} };
        }
    }
    return { messages: {}, contacts: {}, chats: {} };
}

// حفظ البيانات في الملف
function saveStore(data) {
    fs.writeFileSync(STORE_FILE, JSON.stringify(data, null, 2));
}

const store = {
    data: loadStore(),

    bind: function (ev) {
        ev.on('messages.upsert', ({ messages }) => {
            messages.forEach(msg => {
                if (msg.key && msg.key.remoteJid) {
                    this.data.messages[msg.key.remoteJid] = this.data.messages[msg.key.remoteJid] || {};
                    this.data.messages[msg.key.remoteJid][msg.key.id] = msg;
                }
            });
            saveStore(this.data);
        });

        ev.on('contacts.update', (contacts) => {
            contacts.forEach(contact => {
                if (contact.id) {
                    this.data.contacts[contact.id] = contact;
                }
            });
            saveStore(this.data);
        });

        ev.on('chats.set', (chats) => {
            this.data.chats = chats;
            saveStore(this.data);
        });
    },

    loadMessage: async (jid, id) => {
        return store.data.messages[jid]?.[id] || null;
    }
};

module.exports = store;