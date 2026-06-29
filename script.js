// Tic-Tac-Toe Game Logic and Minimax AI Agent

// Game State
let board = ['', '', '', '', '', '', '', '']; // 9-cell board state
let humanPlayer = 'X';
let aiPlayer = 'O';
let activePlayer = 'X'; // Who starts
let difficulty = 'unbeatable'; // 'easy' | 'medium' | 'unbeatable'
let playerScore = 0;
let aiScore = 0;
let tieScore = 0;
let isGameActive = true;
let isAiThinking = false;

// Winning Combinations & Coordinates for drawing the strike-through line
// Cell indexes:
// 0 1 2
// 3 4 5
// 6 7 8
const WIN_COMBINATIONS = [
    { combo: [0, 1, 2], start: 0, end: 2 }, // Top row
    { combo: [3, 4, 5], start: 3, end: 5 }, // Middle row
    { combo: [6, 7, 8], start: 6, end: 8 }, // Bottom row
    { combo: [0, 3, 6], start: 0, end: 6 }, // Left column
    { combo: [1, 4, 7], start: 1, end: 7 }, // Middle column
    { combo: [2, 5, 8], start: 2, end: 8 }, // Right column
    { combo: [0, 4, 8], start: 0, end: 8 }, // Diagonal top-left to bottom-right
    { combo: [2, 4, 6], start: 2, end: 6 }  // Diagonal top-right to bottom-left
];

// DOM Elements
const cells = document.querySelectorAll('.cell');
const boardElement = document.getElementById('board');
const difficultySelect = document.getElementById('difficulty');
const chooseXBtn = document.getElementById('choose-x');
const chooseOBtn = document.getElementById('choose-o');
const playerScoreDisplay = document.getElementById('player-score');
const aiScoreDisplay = document.getElementById('ai-score');
const tieScoreDisplay = document.getElementById('tie-score');
const turnDisplay = document.getElementById('turn-display');
const turnBar = document.getElementById('turn-bar');
const resetScoresBtn = document.getElementById('reset-scores-btn');
const quickRestartBtn = document.getElementById('quick-restart-btn');

// Modal Elements
const gameOverModal = document.getElementById('game-over-modal');
const modalIconContainer = document.getElementById('modal-icon');
const resultTitle = document.getElementById('result-title');
const resultSubtitle = document.getElementById('result-subtitle');
const modalRestartBtn = document.getElementById('modal-restart-btn');

// Win line SVG element
const winningLine = document.getElementById('winning-line');

// SVG Templates for symbols
const X_SVG = `
    <svg viewBox="0 0 24 24" fill="none" stroke="var(--color-x)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" style="filter: drop-shadow(0 0 5px var(--color-x-glow));">
        <line class="draw-path" x1="18" y1="6" x2="6" y2="18"></line>
        <line class="draw-path" x1="6" y1="6" x2="18" y2="18" style="animation-delay: 0.15s;"></line>
    </svg>
`;

const O_SVG = `
    <svg viewBox="0 0 24 24" fill="none" stroke="var(--color-o)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" style="filter: drop-shadow(0 0 5px var(--color-o-glow));">
        <circle class="draw-path" cx="12" cy="12" r="10"></circle>
    </svg>
`;

// Initialize the game
function init() {
    loadScores();
    setupEventListeners();
    resetGame();
}

// Load scores from localStorage
function loadScores() {
    const cachedPlayer = localStorage.getItem('ttt_playerScore');
    const cachedAi = localStorage.getItem('ttt_aiScore');
    const cachedTie = localStorage.getItem('ttt_tieScore');

    if (cachedPlayer !== null) playerScore = parseInt(cachedPlayer);
    if (cachedAi !== null) aiScore = parseInt(cachedAi);
    if (cachedTie !== null) tieScore = parseInt(cachedTie);

    updateScoreboardUI();
}

// Save scores to localStorage
function saveScores() {
    localStorage.setItem('ttt_playerScore', playerScore);
    localStorage.setItem('ttt_aiScore', aiScore);
    localStorage.setItem('ttt_tieScore', tieScore);
}

// Update Scoreboard UI
function updateScoreboardUI() {
    playerScoreDisplay.textContent = playerScore;
    aiScoreDisplay.textContent = aiScore;
    tieScoreDisplay.textContent = tieScore;
}

// Setup Event Listeners
function setupEventListeners() {
    cells.forEach(cell => {
        cell.addEventListener('click', handleCellClick);
        cell.addEventListener('mouseenter', handleCellMouseEnter);
        cell.addEventListener('mouseleave', handleCellMouseLeave);
    });

    difficultySelect.addEventListener('change', (e) => {
        difficulty = e.target.value;
        resetGame();
    });

    chooseXBtn.addEventListener('click', () => setPlayerSymbol('X'));
    chooseOBtn.addEventListener('click', () => setPlayerSymbol('O'));

    resetScoresBtn.addEventListener('click', () => {
        playerScore = 0;
        aiScore = 0;
        tieScore = 0;
        saveScores();
        updateScoreboardUI();
        resetGame();
    });

    quickRestartBtn.addEventListener('click', resetGame);
    modalRestartBtn.addEventListener('click', () => {
        closeModal();
        resetGame();
    });
}

// Set Player Symbol (X or O)
function setPlayerSymbol(symbol) {
    if (symbol === 'X') {
        humanPlayer = 'X';
        aiPlayer = 'O';
        chooseXBtn.classList.add('active');
        chooseOBtn.classList.remove('active');
    } else {
        humanPlayer = 'O';
        aiPlayer = 'X';
        chooseOBtn.classList.add('active');
        chooseXBtn.classList.remove('active');
    }
    
    // Clear styles
    document.getElementById('player-score-card').querySelector('.score-label').textContent = `YOU (${humanPlayer})`;
    document.getElementById('ai-score-card').querySelector('.score-label').textContent = `AI (${aiPlayer})`;

    resetGame();
}

// Reset Game State for a new round
function resetGame() {
    board = ['', '', '', '', '', '', '', '', ''];
    isGameActive = true;
    isAiThinking = false;
    
    // X always starts
    activePlayer = 'X';

    // Reset cell DOMs
    cells.forEach(cell => {
        cell.innerHTML = '';
        cell.disabled = false;
        cell.className = 'cell'; // removes win-cells and ghosts
    });

    // Reset Win line SVG
    winningLine.classList.remove('x-win', 'o-win', 'tie-win');
    winningLine.setAttribute('x1', '0');
    winningLine.setAttribute('y1', '0');
    winningLine.setAttribute('x2', '0');
    winningLine.setAttribute('y2', '0');

    // Update Turn Indicator
    updateTurnIndicator();

    // Highlights score cards according to active player
    highlightActiveScoreCard();

    // If AI starts first (i.e. AI is 'X'), trigger AI move
    if (aiPlayer === 'X') {
        triggerAiMove();
    }
}

// Handle Cell Hover Effects
function handleCellMouseEnter(e) {
    if (!isGameActive || isAiThinking) return;
    const cell = e.target;
    const index = parseInt(cell.getAttribute('data-index'));

    if (board[index] === '' && activePlayer === humanPlayer) {
        cell.classList.add(humanPlayer === 'X' ? 'ghost-x' : 'ghost-o');
    }
}

function handleCellMouseLeave(e) {
    const cell = e.target;
    cell.classList.remove('ghost-x', 'ghost-y', 'ghost-o');
}

// Handle Human Player Moves
function handleCellClick(e) {
    if (!isGameActive || isAiThinking) return;
    const cell = e.target;
    const index = parseInt(cell.getAttribute('data-index'));

    if (board[index] !== '' || activePlayer !== humanPlayer) return;

    makeMove(index, humanPlayer);
    cell.classList.remove('ghost-x', 'ghost-o');

    if (checkGameEnd()) return;

    // Transition to AI
    activePlayer = aiPlayer;
    updateTurnIndicator();
    highlightActiveScoreCard();
    triggerAiMove();
}

// Make a move physically & virtually
function makeMove(index, symbol) {
    board[index] = symbol;
    
    const cell = cells[index];
    cell.disabled = true;

    // Inject SVG matching symbols
    if (symbol === 'X') {
        cell.innerHTML = X_SVG;
    } else {
        cell.innerHTML = O_SVG;
    }
}

// AI trigger with simulated thinking latency
function triggerAiMove() {
    isAiThinking = true;
    turnDisplay.textContent = 'AI IS THINKING...';

    // Adaptive delay to make it feel natural
    const thinkingDelay = Math.random() * 300 + 400; // 400ms - 700ms

    setTimeout(() => {
        if (!isGameActive) return;

        let bestMove;
        if (difficulty === 'easy') {
            bestMove = getEasyMove();
        } else if (difficulty === 'medium') {
            bestMove = getMediumMove();
        } else {
            bestMove = getUnbeatableMove();
        }

        if (bestMove !== undefined && bestMove !== -1) {
            makeMove(bestMove, aiPlayer);
        }

        isAiThinking = false;

        if (checkGameEnd()) return;

        activePlayer = humanPlayer;
        updateTurnIndicator();
        highlightActiveScoreCard();
    }, thinkingDelay);
}

// Update active turn text and bar slide
function updateTurnIndicator() {
    if (activePlayer === humanPlayer) {
        turnDisplay.textContent = 'YOUR TURN';
        if (humanPlayer === 'X') {
            turnBar.className = 'turn-bar';
        } else {
            turnBar.className = 'turn-bar o-turn';
        }
    } else {
        turnDisplay.textContent = 'AI TURN';
        if (aiPlayer === 'X') {
            turnBar.className = 'turn-bar';
        } else {
            turnBar.className = 'turn-bar o-turn';
        }
    }
}

// Highlights score card representing active player
function highlightActiveScoreCard() {
    const playerCard = document.getElementById('player-score-card');
    const aiCard = document.getElementById('ai-score-card');

    if (activePlayer === humanPlayer) {
        playerCard.classList.add('active-card');
        aiCard.classList.remove('active-card');
    } else {
        aiCard.classList.add('active-card');
        playerCard.classList.remove('active-card');
    }
}

// Check if game has ended
function checkGameEnd() {
    const winDetails = checkWinningState(board);

    if (winDetails) {
        isGameActive = false;
        handleWin(winDetails);
        return true;
    }

    if (isBoardFull(board)) {
        isGameActive = false;
        handleTie();
        return true;
    }

    return false;
}

// Checks if board has a winner and returns win detail object
function checkWinningState(b) {
    for (let item of WIN_COMBINATIONS) {
        const [a, c, d] = item.combo;
        if (b[a] && b[a] === b[c] && b[a] === b[d]) {
            return {
                winner: b[a],
                combo: item.combo,
                start: item.start,
                end: item.end
            };
        }
    }
    return null;
}

// Checks if board is full
function isBoardFull(b) {
    return b.every(cell => cell !== '');
}

// Handle Winning End Scenario
function handleWin(winDetails) {
    const { winner, combo, start, end } = winDetails;
    
    // Draw strike line
    drawWinningLine(start, end, winner);

    // Apply win color highlights to matching cells
    combo.forEach(idx => {
        cells[idx].classList.add(winner === 'X' ? 'win-cell-x' : 'win-cell-o');
    });

    // Update Scores
    if (winner === humanPlayer) {
        playerScore++;
        setTimeout(() => showGameOverModal('win'), 800);
    } else {
        aiScore++;
        setTimeout(() => showGameOverModal('loss'), 800);
    }

    saveScores();
    updateScoreboardUI();
}

// Handle Tie End Scenario
function handleTie() {
    tieScore++;
    saveScores();
    updateScoreboardUI();

    // Visual indicators on board for tie (optional style adjustment)
    cells.forEach(cell => {
        cell.classList.add('win-cell-tie');
    });

    setTimeout(() => showGameOverModal('tie'), 800);
}

// Calculate SVG Coordinates for the winning overlay line
function drawWinningLine(startIdx, endIdx, winnerSymbol) {
    // Math to map index 0-8 to row & col centers in a 300x300 viewBox
    const getCoords = (idx) => {
        const row = Math.floor(idx / 3);
        const col = idx % 3;
        return {
            x: 50 + col * 100,
            y: 50 + row * 100
        };
    };

    const startCoords = getCoords(startIdx);
    const endCoords = getCoords(endIdx);

    winningLine.setAttribute('x1', startCoords.x);
    winningLine.setAttribute('y1', startCoords.y);
    winningLine.setAttribute('x2', endCoords.x);
    winningLine.setAttribute('y2', endCoords.y);

    winningLine.className = ''; // Reset
    if (winnerSymbol === 'X') {
        winningLine.classList.add('x-win');
    } else {
        winningLine.classList.add('o-win');
    }
}

// Show GameOver Popups/Modals
function showGameOverModal(outcome) {
    let iconHtml = '';
    
    if (outcome === 'win') {
        resultTitle.textContent = 'YOU WIN!';
        resultTitle.style.color = 'var(--color-x)';
        resultTitle.style.textShadow = '0 0 15px var(--color-x-glow)';
        resultSubtitle.textContent = 'Incredible strategy! You defeated the AI.';
        modalIconContainer.className = 'modal-icon-container win';
        iconHtml = `
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"></path>
                <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"></path>
                <path d="M4 22h16"></path>
                <path d="M10 14.66V17c0 .55-.45 1-1 1H4v2h16v-2h-5c-.55 0-1-.45-1-1v-2.34"></path>
                <path d="M12 2a5 5 0 0 0-5 5v3c0 2.5 2 4.5 4.5 4.5h1A4.5 4.5 0 0 0 17 10V7a5 5 0 0 0-5-5z"></path>
            </svg>
        `;
    } else if (outcome === 'loss') {
        resultTitle.textContent = 'AI WINS!';
        resultTitle.style.color = 'var(--color-o)';
        resultTitle.style.textShadow = '0 0 15px var(--color-o-glow)';
        resultSubtitle.textContent = 'The Minimax agent is unbeatable. Try again!';
        modalIconContainer.className = 'modal-icon-container loss';
        iconHtml = `
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                <path d="M12 2a15.3 15.3 0 0 1 4 10H8a15.3 15.3 0 0 1 4-10z"></path>
                <path d="M12 14v4"></path>
            </svg>
        `;
    } else {
        resultTitle.textContent = 'DRAW!';
        resultTitle.style.color = 'var(--color-tie)';
        resultTitle.style.textShadow = '0 0 15px var(--color-tie-glow)';
        resultSubtitle.textContent = 'Two perfect intellects met their match.';
        modalIconContainer.className = 'modal-icon-container tie';
        iconHtml = `
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                <circle cx="9" cy="7" r="4"></circle>
                <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
            </svg>
        `;
    }

    modalIconContainer.innerHTML = iconHtml;
    gameOverModal.classList.add('active');
}

// Close GameOver Popups/Modals
function closeModal() {
    gameOverModal.classList.remove('active');
}


// --- DIFFICULTY MOVING ALGORITHMS ---

// 1. Easy: Completely Random
function getEasyMove() {
    const available = [];
    board.forEach((val, idx) => {
        if (val === '') available.push(idx);
    });
    
    if (available.length === 0) return -1;
    const randomIdx = Math.floor(Math.random() * available.length);
    return available[randomIdx];
}

// 2. Medium: 60% optimal move, 40% random move
function getMediumMove() {
    // Generate a random float. If < 0.40, do easy move, else do unbeatable move
    if (Math.random() < 0.40) {
        return getEasyMove();
    } else {
        return getUnbeatableMove();
    }
}

// 3. Unbeatable: Minimax with Alpha-Beta Pruning
function getUnbeatableMove() {
    let bestScore = -Infinity;
    let bestMove = -1;

    // Loop through all legal cells
    for (let i = 0; i < 9; i++) {
        if (board[i] === '') {
            // Make move
            board[i] = aiPlayer;
            // Get move evaluation via Minimax
            let score = minimax(board, 0, false, -Infinity, Infinity);
            // Undo move
            board[i] = '';

            if (score > bestScore) {
                bestScore = score;
                bestMove = i;
            }
        }
    }
    return bestMove;
}

// Minimax algorithm with Alpha-Beta Pruning
function minimax(tempBoard, depth, isMaximizing, alpha, beta) {
    const winDetails = checkWinningState(tempBoard);
    
    // Base cases (terminal evaluation)
    if (winDetails) {
        if (winDetails.winner === aiPlayer) {
            return 10 - depth; // Win sooner
        } else {
            return depth - 10; // Lose later
        }
    }
    
    if (isBoardFull(tempBoard)) {
        return 0; // Draw
    }

    if (isMaximizing) {
        let maxEval = -Infinity;
        for (let i = 0; i < 9; i++) {
            if (tempBoard[i] === '') {
                tempBoard[i] = aiPlayer;
                let evaluation = minimax(tempBoard, depth + 1, false, alpha, beta);
                tempBoard[i] = '';
                maxEval = Math.max(maxEval, evaluation);
                alpha = Math.max(alpha, evaluation);
                if (beta <= alpha) {
                    break; // Pruning
                }
            }
        }
        return maxEval;
    } else {
        let minEval = Infinity;
        for (let i = 0; i < 9; i++) {
            if (tempBoard[i] === '') {
                tempBoard[i] = humanPlayer;
                let evaluation = minimax(tempBoard, depth + 1, true, alpha, beta);
                tempBoard[i] = '';
                minEval = Math.min(minEval, evaluation);
                beta = Math.min(beta, evaluation);
                if (beta <= alpha) {
                    break; // Pruning
                }
            }
        }
        return minEval;
    }
}

// Run Initialization on script load
window.onload = init;
