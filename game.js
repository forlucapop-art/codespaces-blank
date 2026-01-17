const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const GRID_SIZE = 5;
const CELL_SIZE = 70;
const PADDING = 15;

const COLORS = [
    '#FF6B6B', // red
    '#4ECDC4', // teal
    '#45B7D1', // blue
    '#FFA07A', // salmon
    '#98D8C8'  // mint
];

class Block {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.color = color;
        this.falling = false;
    }

    draw() {
        const px = PADDING + this.x * CELL_SIZE;
        const py = PADDING + this.y * CELL_SIZE;
        
        ctx.fillStyle = this.color;
        ctx.fillRect(px + 2, py + 2, CELL_SIZE - 4, CELL_SIZE - 4);
        
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.2)';
        ctx.lineWidth = 2;
        ctx.strokeRect(px + 2, py + 2, CELL_SIZE - 4, CELL_SIZE - 4);
    }
}

class Game {
    constructor() {
        this.grid = Array(GRID_SIZE).fill(null).map(() => Array(GRID_SIZE).fill(null));
        this.score = 0;
        this.moves = 0;
        this.selectedCell = null;
        this.gameOver = false;
        
        this.populate();
        this.draw();
        
        canvas.addEventListener('click', (e) => this.handleClick(e));
    }

    populate() {
        // Fill grid with random blocks
        for (let i = 0; i < GRID_SIZE; i++) {
            for (let j = 0; j < GRID_SIZE; j++) {
                if (Math.random() > 0.4) {
                    this.grid[i][j] = new Block(j, i, COLORS[Math.floor(Math.random() * COLORS.length)]);
                }
            }
        }
    }

    handleClick(e) {
        if (this.gameOver) return;

        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left - PADDING;
        const y = e.clientY - rect.top - PADDING;

        const col = Math.floor(x / CELL_SIZE);
        const row = Math.floor(y / CELL_SIZE);

        if (row >= 0 && row < GRID_SIZE && col >= 0 && col < GRID_SIZE) {
            if (this.grid[row][col]) {
                this.selectBlock(row, col);
            }
        }
    }

    selectBlock(row, col) {
        const block = this.grid[row][col];
        const connectedBlocks = this.findConnectedBlocks(row, col, block.color, new Set());
        
        if (connectedBlocks.size > 1) {
            // Remove connected blocks
            connectedBlocks.forEach(key => {
                const [r, c] = key.split(',').map(Number);
                this.grid[r][c] = null;
            });
            
            this.score += connectedBlocks.size * 10;
            this.moves++;
            
            this.applyGravity();
            this.checkForMatch3();
            this.draw();
            this.updateUI();
            
            if (this.isGameOver()) {
                this.gameOver = true;
                document.getElementById('gameOverMessage').innerHTML = 
                    '<div class="game-over">Game Over! No more moves.</div>';
            }
        }
    }

    findConnectedBlocks(row, col, color, visited) {
        const key = `${row},${col}`;
        if (visited.has(key) || row < 0 || row >= GRID_SIZE || col < 0 || col >= GRID_SIZE) {
            return visited;
        }
        
        const block = this.grid[row][col];
        if (!block || block.color !== color) {
            return visited;
        }
        
        visited.add(key);
        
        // Check all 4 directions
        this.findConnectedBlocks(row - 1, col, color, visited);
        this.findConnectedBlocks(row + 1, col, color, visited);
        this.findConnectedBlocks(row, col - 1, color, visited);
        this.findConnectedBlocks(row, col + 1, color, visited);
        
        return visited;
    }

    applyGravity() {
        for (let col = 0; col < GRID_SIZE; col++) {
            let writePos = GRID_SIZE - 1;
            
            for (let row = GRID_SIZE - 1; row >= 0; row--) {
                if (this.grid[row][col] !== null) {
                    this.grid[writePos][col] = this.grid[row][col];
                    this.grid[writePos][col].y = writePos;
                    this.grid[writePos][col].x = col;
                    
                    if (row !== writePos) {
                        this.grid[row][col] = null;
                    }
                    writePos--;
                }
            }
        }
    }

    checkForMatch3() {
        let removed = true;
        while (removed) {
            removed = false;
            
            // Check horizontal
            for (let row = 0; row < GRID_SIZE; row++) {
                for (let col = 0; col < GRID_SIZE - 2; col++) {
                    if (this.grid[row][col] && 
                        this.grid[row][col + 1] && 
                        this.grid[row][col + 2] &&
                        this.grid[row][col].color === this.grid[row][col + 1].color &&
                        this.grid[row][col].color === this.grid[row][col + 2].color) {
                        
                        this.grid[row][col] = null;
                        this.grid[row][col + 1] = null;
                        this.grid[row][col + 2] = null;
                        this.score += 30;
                        removed = true;
                    }
                }
            }
            
            // Check vertical
            for (let col = 0; col < GRID_SIZE; col++) {
                for (let row = 0; row < GRID_SIZE - 2; row++) {
                    if (this.grid[row][col] && 
                        this.grid[row + 1][col] && 
                        this.grid[row + 2][col] &&
                        this.grid[row][col].color === this.grid[row + 1][col].color &&
                        this.grid[row][col].color === this.grid[row + 2][col].color) {
                        
                        this.grid[row][col] = null;
                        this.grid[row + 1][col] = null;
                        this.grid[row + 2][col] = null;
                        this.score += 30;
                        removed = true;
                    }
                }
            }
            
            if (removed) {
                this.applyGravity();
            }
        }
    }

    isGameOver() {
        // Check if there are any valid moves (2+ connected blocks of same color)
        for (let row = 0; row < GRID_SIZE; row++) {
            for (let col = 0; col < GRID_SIZE; col++) {
                if (this.grid[row][col]) {
                    const connected = this.findConnectedBlocks(row, col, this.grid[row][col].color, new Set());
                    if (connected.size > 1) {
                        return false;
                    }
                }
            }
        }
        return true;
    }

    draw() {
        ctx.fillStyle = '#e0e0e0';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // Draw grid
        ctx.strokeStyle = '#ccc';
        ctx.lineWidth = 1;
        for (let i = 0; i <= GRID_SIZE; i++) {
            ctx.beginPath();
            ctx.moveTo(PADDING, PADDING + i * CELL_SIZE);
            ctx.lineTo(PADDING + GRID_SIZE * CELL_SIZE, PADDING + i * CELL_SIZE);
            ctx.stroke();
            
            ctx.beginPath();
            ctx.moveTo(PADDING + i * CELL_SIZE, PADDING);
            ctx.lineTo(PADDING + i * CELL_SIZE, PADDING + GRID_SIZE * CELL_SIZE);
            ctx.stroke();
        }
        
        // Draw blocks
        for (let row = 0; row < GRID_SIZE; row++) {
            for (let col = 0; col < GRID_SIZE; col++) {
                if (this.grid[row][col]) {
                    this.grid[row][col].draw();
                }
            }
        }
    }

    updateUI() {
        document.getElementById('score').textContent = this.score;
        document.getElementById('moves').textContent = this.moves;
    }

    reset() {
        this.grid = Array(GRID_SIZE).fill(null).map(() => Array(GRID_SIZE).fill(null));
        this.score = 0;
        this.moves = 0;
        this.gameOver = false;
        document.getElementById('gameOverMessage').innerHTML = '';
        this.populate();
        this.draw();
        this.updateUI();
    }
}

// Start game
let game = new Game();
