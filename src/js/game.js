// Tetris Game - Step 1: Core Mechanics

const COLS = 10;
const ROWS = 20;
const BLOCK_SIZE = 30;

// Tetromino shapes and colors
const SHAPES = {
    I: [[1,1,1,1]],
    O: [[1,1],[1,1]],
    T: [[0,1,0],[1,1,1]],
    S: [[0,1,1],[1,1,0]],
    Z: [[1,1,0],[0,1,1]],
    J: [[1,0,0],[1,1,1]],
    L: [[0,0,1],[1,1,1]]
};

const COLORS = {
    I: '#00f0f0',
    O: '#f0f000',
    T: '#a000f0',
    S: '#00f000',
    Z: '#f00000',
    J: '#0000f0',
    L: '#f0a000'
};

class Tetris {
    constructor() {
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.nextCanvas = document.getElementById('next-canvas');
        this.nextCtx = this.nextCanvas.getContext('2d');
        this.holdCanvas = document.getElementById('hold-canvas');
        this.holdCtx = this.holdCanvas.getContext('2d');
        
        this.board = Array(ROWS).fill().map(() => Array(COLS).fill(0));
        this.score = 0;
        this.lines = 0;
        this.level = 1;
        this.gameOver = false;
        
        this.currentPiece = null;
        this.nextPiece = null;
        this.holdPiece = null;
        this.canHold = true;
        
        this.setupControls();
        this.spawnPiece();
        this.spawnNextPiece();
        this.lastTime = 0;
        this.dropInterval = 1000;
        
        this.gameLoop();
    }
    
    getRandomShape() {
        const shapes = Object.keys(SHAPES);
        return shapes[Math.floor(Math.random() * shapes.length)];
    }
    
    spawnPiece() {
        const shape = this.nextPiece || this.getRandomShape();
        this.currentPiece = {
            shape: shape,
            matrix: SHAPES[shape].map(row => [...row]),
            x: Math.floor(COLS / 2) - Math.floor(SHAPES[shape][0].length / 2),
            y: 0,
            color: COLORS[shape]
        };
        
        if (this.collision()) {
            this.gameOver = true;
            this.showGameOver();
        }
        
        this.spawnNextPiece();
    }
    
    spawnNextPiece() {
        this.nextPiece = this.getRandomShape();
        this.drawNextPiece();
    }
    
    drawNextPiece() {
        this.nextCtx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        this.nextCtx.fillRect(0, 0, this.nextCanvas.width, this.nextCanvas.height);
        
        const matrix = SHAPES[this.nextPiece];
        const color = COLORS[this.nextPiece];
        const blockSize = 25;
        const offsetX = (this.nextCanvas.width - matrix[0].length * blockSize) / 2;
        const offsetY = (this.nextCanvas.height - matrix.length * blockSize) / 2;
        
        matrix.forEach((row, y) => {
            row.forEach((value, x) => {
                if (value) {
                    this.nextCtx.fillStyle = color;
                    this.nextCtx.fillRect(
                        offsetX + x * blockSize,
                        offsetY + y * blockSize,
                        blockSize - 1,
                        blockSize - 1
                    );
                }
            });
        });
    }
    
    drawHoldPiece() {
        this.holdCtx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        this.holdCtx.fillRect(0, 0, this.holdCanvas.width, this.holdCanvas.height);
        
        if (this.holdPiece) {
            const matrix = SHAPES[this.holdPiece];
            const color = COLORS[this.holdPiece];
            const blockSize = 25;
            const offsetX = (this.holdCanvas.width - matrix[0].length * blockSize) / 2;
            const offsetY = (this.holdCanvas.height - matrix.length * blockSize) / 2;
            
            matrix.forEach((row, y) => {
                row.forEach((value, x) => {
                    if (value) {
                        this.holdCtx.fillStyle = color;
                        this.holdCtx.fillRect(
                            offsetX + x * blockSize,
                            offsetY + y * blockSize,
                            blockSize - 1,
                            blockSize - 1
                        );
                    }
                });
            });
        }
    }
    
    hold() {
        if (!this.canHold) return;
        
        if (this.holdPiece === null) {
            this.holdPiece = this.currentPiece.shape;
            this.spawnPiece();
        } else {
            const temp = this.holdPiece;
            this.holdPiece = this.currentPiece.shape;
            this.currentPiece = {
                shape: temp,
                matrix: SHAPES[temp].map(row => [...row]),
                x: Math.floor(COLS / 2) - Math.floor(SHAPES[temp][0].length / 2),
                y: 0,
                color: COLORS[temp]
            };
        }
        
        this.canHold = false;
        this.drawHoldPiece();
    }
    
    collision(piece = this.currentPiece) {
        for (let y = 0; y < piece.matrix.length; y++) {
            for (let x = 0; x < piece.matrix[y].length; x++) {
                if (piece.matrix[y][x]) {
                    const newX = piece.x + x;
                    const newY = piece.y + y;
                    
                    if (newX < 0 || newX >= COLS || newY >= ROWS) {
                        return true;
                    }
                    
                    if (newY >= 0 && this.board[newY][newX]) {
                        return true;
                    }
                }
            }
        }
        return false;
    }
    
    rotate() {
        const rotated = this.currentPiece.matrix[0].map((_, i) =>
            this.currentPiece.matrix.map(row => row[i]).reverse()
        );
        
        const previous = this.currentPiece.matrix;
        this.currentPiece.matrix = rotated;
        
        // Wall kick attempts
        const kicks = [0, 1, -1, 2, -2];
        for (let kick of kicks) {
            this.currentPiece.x += kick;
            if (!this.collision()) {
                return;
            }
            this.currentPiece.x -= kick;
        }
        
        this.currentPiece.matrix = previous;
    }
    
    move(dir) {
        this.currentPiece.x += dir;
        if (this.collision()) {
            this.currentPiece.x -= dir;
        }
    }
    
    drop() {
        this.currentPiece.y++;
        if (this.collision()) {
            this.currentPiece.y--;
            this.merge();
            this.clearLines();
            this.canHold = true;
            this.spawnPiece();
        }
    }
    
    hardDrop() {
        while (!this.collision()) {
            this.currentPiece.y++;
        }
        this.currentPiece.y--;
        this.merge();
        this.clearLines();
        this.canHold = true;
        this.spawnPiece();
    }
    
    merge() {
        this.currentPiece.matrix.forEach((row, y) => {
            row.forEach((value, x) => {
                if (value) {
                    const boardY = this.currentPiece.y + y;
                    const boardX = this.currentPiece.x + x;
                    if (boardY >= 0) {
                        this.board[boardY][boardX] = this.currentPiece.color;
                    }
                }
            });
        });
    }
    
    clearLines() {
        let linesCleared = 0;
        
        for (let y = ROWS - 1; y >= 0; y--) {
            if (this.board[y].every(cell => cell !== 0)) {
                this.board.splice(y, 1);
                this.board.unshift(Array(COLS).fill(0));
                linesCleared++;
                y++;
            }
        }
        
        if (linesCleared > 0) {
            this.lines += linesCleared;
            this.score += [0, 100, 300, 500, 800][linesCleared] * this.level;
            this.level = Math.floor(this.lines / 10) + 1;
            this.dropInterval = Math.max(100, 1000 - (this.level - 1) * 50);
            this.updateScore();
        }
    }
    
    updateScore() {
        document.getElementById('score').textContent = this.score;
        document.getElementById('lines').textContent = this.lines;
        document.getElementById('level').textContent = this.level;
    }
    
    draw() {
        // Clear canvas
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw board
        this.board.forEach((row, y) => {
            row.forEach((color, x) => {
                if (color) {
                    this.ctx.fillStyle = color;
                    this.ctx.fillRect(
                        x * BLOCK_SIZE,
                        y * BLOCK_SIZE,
                        BLOCK_SIZE - 1,
                        BLOCK_SIZE - 1
                    );
                }
            });
        });
        
        // Draw ghost piece
        if (this.currentPiece) {
            const ghost = { ...this.currentPiece };
            while (!this.collision(ghost)) {
                ghost.y++;
            }
            ghost.y--;
            
            this.ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
            ghost.matrix.forEach((row, y) => {
                row.forEach((value, x) => {
                    if (value) {
                        this.ctx.fillRect(
                            (ghost.x + x) * BLOCK_SIZE,
                            (ghost.y + y) * BLOCK_SIZE,
                            BLOCK_SIZE - 1,
                            BLOCK_SIZE - 1
                        );
                    }
                });
            });
            
            // Draw current piece
            this.ctx.fillStyle = this.currentPiece.color;
            this.currentPiece.matrix.forEach((row, y) => {
                row.forEach((value, x) => {
                    if (value) {
                        this.ctx.fillRect(
                            (this.currentPiece.x + x) * BLOCK_SIZE,
                            (this.currentPiece.y + y) * BLOCK_SIZE,
                            BLOCK_SIZE - 1,
                            BLOCK_SIZE - 1
                        );
                    }
                });
            });
        }
    }
    
    setupControls() {
        document.addEventListener('keydown', (e) => {
            if (this.gameOver) return;
            
            switch(e.key) {
                case 'ArrowLeft':
                    this.move(-1);
                    break;
                case 'ArrowRight':
                    this.move(1);
                    break;
                case 'ArrowDown':
                    this.drop();
                    break;
                case 'ArrowUp':
                case ' ':
                    this.rotate();
                    break;
                case 'c':
                case 'C':
                    this.hold();
                    break;
                case 'Enter':
                    this.hardDrop();
                    break;
            }
        });
        
        // Mobile controls
        document.getElementById('btn-left').addEventListener('click', () => this.move(-1));
        document.getElementById('btn-right').addEventListener('click', () => this.move(1));
        document.getElementById('btn-down').addEventListener('click', () => this.drop());
        document.getElementById('btn-rotate').addEventListener('click', () => this.rotate());
        document.getElementById('btn-hold').addEventListener('click', () => this.hold());
        
        document.getElementById('restart-btn').addEventListener('click', () => {
            location.reload();
        });
    }
    
    showGameOver() {
        document.getElementById('game-over-screen').style.display = 'block';
        document.getElementById('final-score').textContent = this.score;
    }
    
    gameLoop(currentTime = 0) {
        if (this.gameOver) return;
        
        const deltaTime = currentTime - this.lastTime;
        
        if (deltaTime > this.dropInterval) {
            this.drop();
            this.lastTime = currentTime;
        }
        
        this.draw();
        requestAnimationFrame((time) => this.gameLoop(time));
    }
}

// Initialize game
new Tetris();
