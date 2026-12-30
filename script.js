const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const scoreDisplay = document.getElementById("score");
const bestScoreDisplay = document.getElementById("best-score");
const levelDisplay = document.getElementById("level");
const overlay = document.getElementById("overlay");
const overlayLabel = document.getElementById("overlay-label");
const overlayTitle = document.getElementById("overlay-title");
const startButton = document.getElementById("start-button");
const pauseButton = document.getElementById("pause-button");

const gridSize = 20;
const tileCount = canvas.width / gridSize;
const levelTargets = [5, 5];
const levelTickRates = [85, 65];

let snake;
let food;
let direction;
let queuedDirection;
let score;
let level = 1;
let foodsEaten = 0;
let pendingLevel = false;
let bestScore = Number(localStorage.getItem("neonSnakeBest")) || 0;
let timer;
let isRunning = false;
let isPaused = false;

bestScoreDisplay.textContent = formatScore(bestScore);

function formatScore(value) {
  return String(value).padStart(3, "0");
}

function randomCell() {
  return Math.floor(Math.random() * tileCount);
}

function placeFood() {
  do {
    food = { x: randomCell(), y: randomCell() };
  } while (snake.some((segment) => segment.x === food.x && segment.y === food.y));
}

function resetGame(preserveScore = false) {
  snake = [
    { x: 10, y: 10 },
    { x: 9, y: 10 },
    { x: 8, y: 10 },
  ];
  direction = { x: 1, y: 0 };
  queuedDirection = direction;
  if (!preserveScore) {
    score = 0;
  }
  foodsEaten = 0;
  placeFood();
  updateScore();
  levelDisplay.textContent = String(level);
  draw();
}

function updateScore() {
  scoreDisplay.textContent = formatScore(score);
  if (score > bestScore) {
    bestScore = score;
    localStorage.setItem("neonSnakeBest", String(bestScore));
    bestScoreDisplay.textContent = formatScore(bestScore);
  }
}

function startGame() {
  clearInterval(timer);
  level = 1;
  pendingLevel = false;
  resetGame();
  isRunning = true;
  isPaused = false;
  overlay.classList.add("hidden");
  pauseButton.disabled = false;
  pauseButton.textContent = "Pause";
  timer = setInterval(tick, levelTickRates[level - 1]);
}

function advanceLevel() {
  clearInterval(timer);
  level = 2;
  pendingLevel = false;
  resetGame(true);
  isRunning = true;
  isPaused = false;
  overlay.classList.add("hidden");
  pauseButton.disabled = false;
  pauseButton.textContent = "Pause";
  timer = setInterval(tick, levelTickRates[level - 1]);
}

function completeLevel() {
  clearInterval(timer);
  isRunning = false;
  pauseButton.disabled = true;

  if (level === 1) {
    pendingLevel = true;
    overlayLabel.textContent = "Level 1 complete";
    overlayTitle.textContent = "Level 2";
    startButton.textContent = "Start level 2";
  } else {
    pendingLevel = false;
    overlayLabel.textContent = `Final score // ${formatScore(score)}`;
    overlayTitle.textContent = "You win!";
    startButton.textContent = "Play again";
  }

  overlay.classList.remove("hidden");
}

function togglePause() {
  if (!isRunning) return;

  isPaused = !isPaused;
  pauseButton.textContent = isPaused ? "Resume" : "Pause";

  if (isPaused) {
    overlayLabel.textContent = "Game paused";
    overlayTitle.textContent = "Take a break";
    startButton.textContent = "Resume";
    overlay.classList.remove("hidden");
  } else {
    overlay.classList.add("hidden");
  }
}

function endGame() {
  clearInterval(timer);
  isRunning = false;
  isPaused = false;
  pauseButton.disabled = true;
  overlayLabel.textContent = `Final score // ${formatScore(score)}`;
  overlayTitle.textContent = "Game over";
  startButton.textContent = "Play again";
  overlay.classList.remove("hidden");
}

function tick() {
  if (isPaused) return;

  direction = queuedDirection;
  const head = snake[0];
  const next = { x: head.x + direction.x, y: head.y + direction.y };

  if (
    next.x < 0 ||
    next.x >= tileCount ||
    next.y < 0 ||
    next.y >= tileCount ||
    snake.some((segment) => segment.x === next.x && segment.y === next.y)
  ) {
    endGame();
    return;
  }

  snake.unshift(next);

  if (next.x === food.x && next.y === food.y) {
    score += 10;
    foodsEaten += 1;
    updateScore();
    if (foodsEaten >= levelTargets[level - 1]) {
      completeLevel();
    } else {
      placeFood();
    }
  } else {
    snake.pop();
  }

  draw();
}

function draw() {
  ctx.fillStyle = "#0d1324";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "rgba(38, 50, 75, 0.42)";
  ctx.lineWidth = 1;
  for (let i = 1; i < tileCount; i += 1) {
    const position = i * gridSize + 0.5;
    ctx.beginPath();
    ctx.moveTo(position, 0);
    ctx.lineTo(position, canvas.height);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, position);
    ctx.lineTo(canvas.width, position);
    ctx.stroke();
  }

  ctx.fillStyle = "#ff4fa3";
  ctx.shadowColor = "#ff4fa3";
  ctx.shadowBlur = 18;
  ctx.beginPath();
  ctx.arc(
    food.x * gridSize + gridSize / 2,
    food.y * gridSize + gridSize / 2,
    gridSize * 0.34,
    0,
    Math.PI * 2
  );
  ctx.fill();
  ctx.shadowBlur = 0;

  snake.forEach((segment, index) => {
    const inset = index === 0 ? 2 : 3;
    ctx.fillStyle = index === 0 ? "#42d9ff" : "#a7ff3f";
    ctx.shadowColor = index === 0 ? "#42d9ff" : "#a7ff3f";
    ctx.shadowBlur = index === 0 ? 14 : 7;
    ctx.fillRect(
      segment.x * gridSize + inset,
      segment.y * gridSize + inset,
      gridSize - inset * 2,
      gridSize - inset * 2
    );
  });
  ctx.shadowBlur = 0;
}

function setDirection(nextDirection) {
  if (
    nextDirection.x === -direction.x &&
    nextDirection.y === -direction.y
  ) {
    return;
  }
  queuedDirection = nextDirection;
}

document.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  const directions = {
    arrowup: { x: 0, y: -1 },
    w: { x: 0, y: -1 },
    arrowdown: { x: 0, y: 1 },
    s: { x: 0, y: 1 },
    arrowleft: { x: -1, y: 0 },
    a: { x: -1, y: 0 },
    arrowright: { x: 1, y: 0 },
    d: { x: 1, y: 0 },
  };

  if (directions[key]) {
    event.preventDefault();
    setDirection(directions[key]);
  }

  if (key === " " || key === "p") {
    event.preventDefault();
    togglePause();
  }
});

startButton.addEventListener("click", () => {
  if (isPaused) {
    togglePause();
  } else if (pendingLevel) {
    advanceLevel();
  } else {
    startGame();
  }
});

pauseButton.addEventListener("click", togglePause);

resetGame();
