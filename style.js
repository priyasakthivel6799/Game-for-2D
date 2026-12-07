const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

let phase = 1;
let score = 0;
let lives = 3;
let pressure = 50;
let activations = 0;
let conveyorDirection = 1;
let frame = 0;
let gameOver = false;
let completed = false;

let player = {
    x: 70,
    y: 400,
    w: 32,
    h: 42,
    speed: 5,
    vy: 0,
    jumping: false
};

let tanks = [];
let obstacles = [];
let particles = [];

const gravity = 0.6;

function setupPhase() {

    tanks = [];
    obstacles = [];
    particles = [];

    player.x = 70;
    player.y = 400;
    player.vy = 0;

    pressure = 50;
    activations = 0;
    conveyorDirection = 1;

    let tankCount = Math.min(2 + Math.floor((phase - 1) / 5), 5);

    for (let i = 0; i < tankCount; i++) {
        tanks.push({
            x: 220 + i * (600 / tankCount),
            y: 260,
            w: 65,
            h: 130,
            level: 40 + Math.random() * 20
        });
    }

    for (let i = 0; i < phase; i++) {
        obstacles.push({
            x: 300 + Math.random() * 500,
            y: 435,
            w: 28,
            h: 15,
            speed: 1 + phase * 0.08
        });
    }

    document.getElementById("message").textContent =
        "PHASE " + phase + ": Balance the foundry tanks!";
    updateHUD();
}

function drawBackground() {

    ctx.fillStyle = "#292c31";
    ctx.fillRect(0, 0, 950, 520);

    // Furnace
    ctx.fillStyle = "#71351e";
    ctx.fillRect(15, 120, 120, 300);

    ctx.fillStyle = "#ff5c16";
    ctx.fillRect(35, 280, 80, 120);

    // Pipes
    ctx.strokeStyle = "#9da3a9";
    ctx.lineWidth = 12;

    ctx.beginPath();
    ctx.moveTo(150, 160);
    ctx.lineTo(800, 160);
    ctx.stroke();

    // Floor
    ctx.fillStyle = "#55595f";
    ctx.fillRect(0, 465, 950, 55);
}

function drawTanks() {

    tanks.forEach((tank, index) => {

        ctx.fillStyle = "#a5adb3";
        ctx.fillRect(tank.x, tank.y, tank.w, tank.h);

        ctx.fillStyle = "#333";
        ctx.fillRect(
            tank.x + 6,
            tank.y + 6,
            tank.w - 12,
            tank.h - 12
        );

        let height = tank.level;

        ctx.fillStyle = "#ff6b1b";
        ctx.fillRect(
            tank.x + 7,
            tank.y + tank.h - height - 7,
            tank.w - 14,
            height
        );

        ctx.fillStyle = "white";
        ctx.font = "12px Arial";
        ctx.fillText("TANK " + (index + 1),
                     tank.x, tank.y - 12);
    });
}

function drawManometer() {

    ctx.strokeStyle = "#dce2e7";
    ctx.lineWidth = 7;

    ctx.beginPath();
    ctx.moveTo(450, 180);
    ctx.lineTo(450, 240);
    ctx.quadraticCurveTo(450, 270, 475, 270);
    ctx.lineTo(490, 270);
    ctx.quadraticCurveTo(515, 270, 515, 240);
    ctx.lineTo(515, 180);
    ctx.stroke();

    ctx.fillStyle = "#ff7c20";
    ctx.fillRect(455, 230, 10, 35);

    ctx.fillStyle = "white";
    ctx.font = "14px Arial";
    ctx.fillText("U-TUBE MANOMETER", 390, 140);
}

function drawConveyor() {

    ctx.fillStyle = "#777";
    ctx.fillRect(160, 450, 650, 15);

    ctx.fillStyle = "#ffac38";

    for (let i = 0; i < 12; i++) {

        let x = 170 + i * 55 +
                (frame * conveyorDirection * 2 % 55);

        if (x > 810) x -= 660;
        if (x < 160) x += 660;

        ctx.beginPath();
        ctx.moveTo(x, 450);
        ctx.lineTo(x + 14, 457);
        ctx.lineTo(x, 464);
        ctx.fill();
    }
}

function drawPlayer() {

    ctx.fillStyle = "#32bce5";
    ctx.fillRect(player.x, player.y, player.w, player.h);

    ctx.fillStyle = "#f5c69b";
    ctx.fillRect(player.x + 5, player.y - 14, 23, 17);

    ctx.fillStyle = "#222";
    ctx.fillRect(player.x + 20, player.y - 8, 4, 4);
}

function drawObstacles() {

    obstacles.forEach(o => {

        ctx.fillStyle = "#887a59";
        ctx.fillRect(o.x, o.y, o.w, o.h);

        ctx.fillStyle = "#d0b67b";
        ctx.fillRect(o.x, o.y, o.w, 4);
    });
}

function collision(a, b) {

    return (
        a.x < b.x + b.w &&
        a.x + a.w > b.x &&
        a.y < b.y + b.h &&
        a.y + a.h > b.y
    );
}

function moveLeft() {
    if (!gameOver && !completed)
        player.x = Math.max(0, player.x - 25);
}

function moveRight() {
    if (!gameOver && !completed)
        player.x = Math.min(915, player.x + 25);
}

function jump() {

    if (!gameOver && !completed &&
        !player.jumping) {

        player.vy = -12;
        player.jumping = true;
    }
}

function activate() {

    if (gameOver || completed) return;

    activations++;

    let average =
        tanks.reduce((sum, t) => sum + t.level, 0)
        / tanks.length;

    tanks.forEach(t => {
        t.level += (average - t.level) * 0.65;
    });

    pressure = Math.max(
        ...tanks.map(t => t.level)
    ) - Math.min(
        ...tanks.map(t => t.level)
    );

    score += 10;
    createParticles(480, 270);

    document.getElementById("message").textContent =
        "MANOMETER ACTIVATED!";

    // Every third activation reverses conveyors
    if (activations % 3 === 0) {

        conveyorDirection *= -1;

        document.getElementById("message").textContent =
            "CONVEYOR REVERSED!";
    }

    updateHUD();

    if (pressure < 10) {
        score += 10;
        document.getElementById("message").textContent =
            "PRESSURE SUCCESSFULLY EQUALIZED!";
    }
}

function createParticles(x, y) {

    for (let i = 0; i < 15; i++) {

        particles.push({
            x,
            y,
            vx: (Math.random() - 0.5) * 6,
            vy: (Math.random() - 0.5) * 6,
            life: 30
        });
    }
}

function updateParticles() {

    particles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.life--;
    });

    particles = particles.filter(p => p.life > 0);
}

function drawParticles() {

    particles.forEach(p => {

        ctx.fillStyle = "#ff9a25";
        ctx.globalAlpha = p.life / 30;

        ctx.beginPath();
        ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
        ctx.fill();
    });

    ctx.globalAlpha = 1;
}

function updateHUD() {

    document.getElementById("phase").textContent = phase;
    document.getElementById("score").textContent = score;
    document.getElementById("pressure").textContent =
        Math.round(pressure);

    document.getElementById("lives").textContent = lives;
}

function update() {

    if (gameOver || completed) return;

    frame++;

    player.vy += gravity;
    player.y += player.vy;

    if (player.y + player.h >= 450) {

        player.y = 450 - player.h;
        player.vy = 0;
        player.jumping = false;
    }

    // Pressure fluctuations
    tanks.forEach((t, i) => {

        t.level += Math.sin(frame / 35 + i) * 0.05;
    });

    pressure =
        Math.max(...tanks.map(t => t.level)) -
        Math.min(...tanks.map(t => t.level));

    // Cooling slag obstacles
    obstacles.forEach(o => {

        o.x -= o.speed;

        if (o.x + o.w < 0) {
            o.x = 950 + Math.random() * 300;
        }

        if (collision(player, o)) {

            lives--;
            player.x = 70;
            player.y = 400;

            o.x = 950;

            document.getElementById("message").textContent =
                "SLAG COLLISION! LIFE LOST.";

            if (lives <= 0) {
                gameOver = true;
            }
        }
    });

    updateParticles();

    // Critical pressure warning
    if (pressure > 55) {

        document.getElementById("message").textContent =
            "WARNING! CRITICAL PRESSURE!";
    }

    if (pressure > 75) {

        gameOver = true;

        document.getElementById("message").textContent =
            "PRESSURE BLOWOUT! GAME OVER.";
    }

    updateHUD();
}

function nextPhase() {

    if (pressure >= 10 || gameOver) return;

    if (phase < 20) {

        phase++;
        score += 50;

        setupPhase();

    } else {

        completed = true;

        document.getElementById("message").textContent =
            "🏆 ALL 20 PHASES COMPLETED!";
    }
}

function draw() {

    ctx.clearRect(0, 0, 950, 520);

    drawBackground();
    drawConveyor();
    drawTanks();
    drawManometer();
    drawObstacles();
    drawParticles();
    drawPlayer();

    if (gameOver || completed) {

        ctx.fillStyle = "rgba(0,0,0,0.8)";
        ctx.fillRect(0, 0, 950, 520);

        ctx.fillStyle = completed ? "#65ff9b" : "#ff5555";
        ctx.font = "bold 38px Arial";
        ctx.textAlign = "center";

        ctx.fillText(
            completed ? "FOUNDRY MASTER!" : "GAME OVER",
            475, 240
        );

        ctx.fillStyle = "white";
        ctx.font = "20px Arial";

        ctx.fillText("Score: " + score, 475, 285);

        ctx.textAlign = "left";
    }
}

function gameLoop() {

    update();
    draw();

    requestAnimationFrame(gameLoop);
}

function restartGame() {

    phase = 1;
    score = 0;
    lives = 3;
    gameOver = false;
    completed = false;

    setupPhase();
}

document.addEventListener("keydown", e => {

    if (e.code === "ArrowLeft" || e.code === "KeyA")
        player.x = Math.max(0, player.x - 8);

    if (e.code === "ArrowRight" || e.code === "KeyD")
        player.x = Math.min(915, player.x + 8);

    if (e.code === "Space" && !e.repeat)
        activate();

    if ((e.code === "ArrowUp" || e.code === "KeyW") &&
        !e.repeat)
        jump();

    if (e.code === "Enter" && pressure < 10)
        nextPhase();
});

setupPhase();
gameLoop();