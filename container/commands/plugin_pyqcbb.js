function generateBoard() {
  return Array(5).fill().map(() => Array(5).fill('🌊'));
}

function placeShipsRandomly(board) {
  // وضع 3 سفن عشوائيتين (كل منهما خلية واحدة)
  let shipsPlaced = 0;
  while (shipsPlaced < 3) {
    const x = Math.floor(Math.random() * 5);
    const y = Math.floor(Math.random() * 5);
    if (board[y][x] === '🌊') {
      board[y][x] = '🚢';
      shipsPlaced++;
    }
  }
}

function displayBoard(board, showShips = false) {
  let boardStr = '⬛0️⃣1️⃣2️⃣3️⃣4️⃣\n';
  for (let i = 0; i < 5; i++) {
    boardStr += `${i}️⃣`;
    for (let j = 0; j < 5; j++) {
      boardStr += showShips ? board[i][j] : (board[i][j] === '🚢' ? '🌊' : board[i][j]);
    }
    boardStr += '\n';
  }
  return boardStr;
}

function isBoardDestroyed(board) {
  return !board.some(row => row.includes('🚢'));
}

module.exports = {
  generateBoard,
  placeShipsRandomly,
  displayBoard,
  isBoardDestroyed
};