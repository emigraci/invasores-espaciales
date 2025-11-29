const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Set canvas size
canvas.width = 800;
canvas.height = 600;

// Game State
let score = 0;
let gameActive = false;
let animationId;

// UI Elements
const scoreEl = document.getElementById('score');
const startScreen = document.getElementById('start-screen');
const gameOverScreen = document.getElementById('game-over-screen');
const finalScoreEl = document.getElementById('final-score');
const restartBtn = document.getElementById('restart-btn');

// Input Handling
const keys = {
    ArrowLeft: false,
    ArrowRight: false,
    Space: false
};

document.addEventListener('keydown', (e) => {
    if (e.code === 'ArrowLeft') keys.ArrowLeft = true;
    if (e.code === 'ArrowRight') keys.ArrowRight = true;
    if (e.code === 'Space') {
        keys.Space = true;
        if (gameActive && player) player.shoot();
        if (!gameActive && startScreen.classList.contains('active')) startGame();
    }
});

document.addEventListener('keyup', (e) => {
    if (e.code === 'ArrowLeft') keys.ArrowLeft = false;
    if (e.code === 'ArrowRight') keys.ArrowRight = false;
    if (e.code === 'Space') keys.Space = false;
});

restartBtn.addEventListener('click', startGame);

// Classes defined before usage to avoid ReferenceErrors

class Projectile {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.radius = 3;
        this.speed = 7;
        this.color = '#ff00ff';
    }

    draw() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = this.color;
        ctx.fill();
        ctx.shadowBlur = 10;
        ctx.shadowColor = this.color;
    }

    update() {
        this.y -= this.speed;
        this.draw();
        ctx.shadowBlur = 0;
    }
}

class PowerUp {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 20;
        this.height = 20;
        this.speed = 3;
        this.color = '#ffff00'; // Yellow
    }

    draw() {
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.moveTo(this.x + this.width / 2, this.y);
        ctx.lineTo(this.x + this.width, this.y + this.height / 2);
        ctx.lineTo(this.x + this.width / 2, this.y + this.height);
        ctx.lineTo(this.x, this.y + this.height / 2);
        ctx.closePath();
        ctx.fill();
        ctx.shadowBlur = 10;
        ctx.shadowColor = this.color;
    }

    update() {
        this.y += this.speed;
        this.draw();
        ctx.shadowBlur = 0;
    }
}

class Particle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.radius = Math.random() * 3;
        this.velocity = {
            x: (Math.random() - 0.5) * 4,
            y: (Math.random() - 0.5) * 4
        };
        this.alpha = 1;
        this.color = color;
    }

    draw() {
        ctx.save();
        ctx.globalAlpha = this.alpha;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = this.color;
        ctx.fill();
        ctx.restore();
    }

    update() {
        this.x += this.velocity.x;
        this.y += this.velocity.y;
        this.alpha -= 0.02;
        this.draw();
    }
}

class Enemy {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 30;
        this.height = 25;
        this.color = '#00ff41';
    }

    draw() {
        ctx.fillStyle = this.color;
        // Alien shape
        ctx.fillRect(this.x, this.y, this.width, this.height);
        // Eyes
        ctx.fillStyle = '#000';
        ctx.fillRect(this.x + 5, this.y + 5, 5, 5);
        ctx.fillRect(this.x + 20, this.y + 5, 5, 5);

        ctx.shadowBlur = 10;
        ctx.shadowColor = this.color;
    }

    update(velocity) {
        this.x += velocity.x;
        this.y += velocity.y;
        this.draw();
        ctx.shadowBlur = 0;
    }
}

class Player {
    constructor() {
        this.width = 40;
        this.height = 30;
        this.x = canvas.width / 2 - this.width / 2;
        this.y = canvas.height - this.height - 20;
        this.speed = 5;
        this.color = '#00f3ff';
        this.powerUpEndTime = 0;
    }

    draw() {
        ctx.fillStyle = this.color;
        // Simple ship shape
        ctx.beginPath();
        ctx.moveTo(this.x + this.width / 2, this.y);
        ctx.lineTo(this.x + this.width, this.y + this.height);
        ctx.lineTo(this.x + this.width / 2, this.y + this.height - 10);
        ctx.lineTo(this.x, this.y + this.height);
        ctx.closePath();
        ctx.fill();

        // Glow effect
        ctx.shadowBlur = 15;
        ctx.shadowColor = this.color;

        // Power-up indicator
        if (Date.now() < this.powerUpEndTime) {
            ctx.strokeStyle = '#ffff00';
            ctx.lineWidth = 2;
            ctx.stroke();
        }
    }

    update() {
        if (keys.ArrowLeft && this.x > 0) {
            this.x -= this.speed;
        }
        if (keys.ArrowRight && this.x + this.width < canvas.width) {
            this.x += this.speed;
        }
        this.draw();
        ctx.shadowBlur = 0; // Reset shadow
    }

    shoot() {
        if (Date.now() < this.powerUpEndTime) {
            // Triple shot
            projectiles.push(new Projectile(this.x + this.width / 2, this.y));
            projectiles.push(new Projectile(this.x, this.y + 10));
            projectiles.push(new Projectile(this.x + this.width, this.y + 10));
        } else {
            // Normal shot
            projectiles.push(new Projectile(this.x + this.width / 2, this.y));
        }
    }
}

// Game Variables
let player;
let projectiles = [];
let enemies = [];
let particles = [];
let powerUps = [];
let enemyVelocity = { x: 2, y: 0 };
let spawnTimer = 0;

function init() {
    player = new Player();
    projectiles = [];
    enemies = [];
    particles = [];
    powerUps = [];
    score = 0;
    scoreEl.innerText = score;
    enemyVelocity = { x: 2, y: 0 };

    // Create initial enemies
    createEnemies();
}

function createEnemies() {
    for (let i = 0; i < 5; i++) { // Rows
        for (let j = 0; j < 10; j++) { // Columns
            enemies.push(new Enemy(j * 50 + 50, i * 40 + 50));
        }
    }
}

function startGame() {
    init();
    gameActive = true;
    startScreen.classList.remove('active');
    gameOverScreen.classList.remove('active');
    animate();
}

function gameOver() {
    gameActive = false;
    cancelAnimationFrame(animationId);
    finalScoreEl.innerText = score;
    gameOverScreen.classList.add('active');
}

function animate() {
    if (!gameActive) return;

    animationId = requestAnimationFrame(animate);
    ctx.fillStyle = 'rgba(5, 5, 16, 0.3)'; // Trail effect
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    player.update();

    // Particles
    particles.forEach((particle, index) => {
        if (particle.alpha <= 0) {
            particles.splice(index, 1);
        } else {
            particle.update();
        }
    });

    // Projectiles
    projectiles.forEach((projectile, index) => {
        if (projectile.y + projectile.radius < 0) {
            projectiles.splice(index, 1);
        } else {
            projectile.update();
        }
    });

    // Enemies
    let hitEdge = false;
    enemies.forEach((enemy) => {
        if (enemy.x + enemy.width > canvas.width || enemy.x < 0) {
            hitEdge = true;
        }
    });

    if (hitEdge) {
        enemyVelocity.x *= -1;
        enemies.forEach(enemy => enemy.y += 10); // Move down
    }

    enemies.forEach((enemy, eIndex) => {
        enemy.update(enemyVelocity);

        // Collision with Player
        // Simple AABB collision
        if (
            player.x < enemy.x + enemy.width &&
            player.x + player.width > enemy.x &&
            player.y < enemy.y + enemy.height &&
            player.y + player.height > enemy.y
        ) {
            gameOver();
        }

        // Projectile Collision
        projectiles.forEach((projectile, pIndex) => {
            const dist = Math.hypot(projectile.x - (enemy.x + enemy.width / 2), projectile.y - (enemy.y + enemy.height / 2));
            if (dist < enemy.width / 2 + projectile.radius) {
                // Hit!

                // Create particles
                for (let i = 0; i < 10; i++) {
                    particles.push(new Particle(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, enemy.color));
                }

                // Spawn PowerUp (30% chance)
                if (Math.random() < 0.3) {
                    powerUps.push(new PowerUp(enemy.x, enemy.y));
                }

                setTimeout(() => {
                    enemies.splice(eIndex, 1);
                    projectiles.splice(pIndex, 1);
                }, 0);

                score += 100;
                scoreEl.innerText = score;
            }
        });
    });

    // PowerUps
    powerUps.forEach((powerUp, index) => {
        powerUp.update();

        // Collision with Player
        if (
            player.x < powerUp.x + powerUp.width &&
            player.x + player.width > powerUp.x &&
            player.y < powerUp.y + powerUp.height &&
            player.y + player.height > powerUp.y
        ) {
            // Activate PowerUp
            player.powerUpEndTime = Date.now() + 5000;
            powerUps.splice(index, 1);
        } else if (powerUp.y > canvas.height) {
            powerUps.splice(index, 1);
        }
    });

    // Win condition (respawn enemies)
    if (enemies.length === 0) {
        createEnemies();
        enemyVelocity.x *= 1.2; // Speed up
    }
}
