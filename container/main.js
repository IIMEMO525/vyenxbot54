const { loadCommands, handleMessage, handleGroupUpdate, handleStatusUpdate, handleSakataConn } = require('./lib/commandHandler');
console.log('hi');
module.exports = {
    handleMessages: handleMessage,
    handleGroupParticipantUpdate: handleGroupUpdate,
    handleStatus: handleStatusUpdate,
    handleSakataConn,
    loadCommands
};