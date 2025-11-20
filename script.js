// === DAILY WORD SYSTEM ===
const words = [
  "javascript", "hangman", "developer", "computer", "programming",
  "netlify", "browser", "mobile", "keyboard", "touch", "vibrate",
  "confetti", "challenge", "victory", "puzzle", "winner", "donate"
];

function getDailyWord() {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 0);
  const diff = now - start;
  const oneDay = 86400000;
  const dayOfYear = Math.floor(diff / oneDay);
  return words[dayOfYear % words.length];
}

// === GAME STATE ===
let selectedWord = "";
let displayWord = [];
let wrongLetters = [];
let guessedLetters = [];  // Track all guessed letters
let guessesLeft = 10;
let hintsLeft = 2;
let score = 0;
let highScore = localStorage.getItem("highScore") || 0;

// === DOM ELEMENTS ===
const wordDisplay = document.getElementById("word-display");
const guessesLeftSpan = document.getElementById("guesses-left");
const wrongLettersSpan = document.getElementById("wrong-letters");
const message = document.getElementById("message");
const letterInput = document.getElementById("letter-input");
const guessBtn = document.getElementById("guess-btn");
const hintBtn = document.getElementById("hint-btn");
const hintsLeftSpan = document.getElementById("hints-left");
const restartBtn = document.getElementById("restart-btn");
const scoreSpan = document.getElementById("score");
const highScoreSpan = document.getElementById("high-score");

// === THEME SYSTEM ===
const themeToggle = document.getElementById("theme-toggle");
let isDarkMode = localStorage.getItem("darkMode") === "true";
const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;

if (localStorage.getItem("darkMode") === null) {
  isDarkMode = prefersDark;
}

function applyTheme() {
  document.body.classList.toggle("dark-mode", isDarkMode);
  themeToggle.textContent = isDarkMode ? "Light Mode" : "Dark Mode";
  themeToggle.classList.toggle("dark-on", isDarkMode);
}
applyTheme();

window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (e) => {
  if (localStorage.getItem("darkMode") === null) {
    isDarkMode = e.matches;
    applyTheme();
  }
});

themeToggle.addEventListener("click", () => {
  isDarkMode = !isDarkMode;
  localStorage.setItem("darkMode", isDarkMode);
  applyTheme();
});

// === CONFETTI ===
let confettiCanvas, ctx, confettiParticles = [];

function initConfetti() {
  confettiCanvas = document.getElementById('confetti-canvas');
  ctx = confettiCanvas.getContext('2d');
  resizeConfetti();
  window.addEventListener('resize', resizeConfetti);
}

function resizeConfetti() {
  confettiCanvas.width = window.innerWidth;
  confettiCanvas.height = window.innerHeight;
}

function createConfetti() {
  const colors = ['#f56565', '#f6ad55', '#48bb78', '#5a67d8', '#ed64a6', '#ecc94b'];
  const particles = [];

  for (let i = 0; i < 300; i++) {
    particles.push({
      x: Math.random() * confettiCanvas.width,
      y: Math.random() * confettiCanvas.height - confettiCanvas.height,
      r: Math.random() * 4 + 1,
      d: Math.random() * 300,
      color: colors[Math.floor(Math.random() * colors.length)],
      tilt: Math.random() * 10 - 5,
      tiltAngleIncrement: Math.random() * 0.07 + 0.05,
      tiltAngle: 0
    });
  }

  confettiParticles = particles;
  animateConfetti();
}

function animateConfetti() {
  ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
  confettiParticles.forEach((p, i) => {
    p.tiltAngle += p.tiltAngleIncrement;
    p.tilt = Math.sin(p.tiltAngle) * 15;
    p.y += (Math.cos(p.d) + 3 + p.r / 2) / 2;
    p.x += Math.sin(p.d) * 0.5;

    if (p.y > confettiCanvas.height) {
      confettiParticles.splice(i, 1);
    } else {
      ctx.beginPath();
      ctx.lineWidth = p.r;
      ctx.strokeStyle = p.color;
      ctx.moveTo(p.x + p.tilt + p.r / 2, p.y);
      ctx.lineTo(p.x + p.tilt - p.r / 2, p.y + p.r);
      ctx.stroke();
    }
  });

  if (confettiParticles.length > 0) {
    requestAnimationFrame(animateConfetti);
  }
}

// === HAPTIC ===
function vibrate(pattern) {
  if ('vibrate' in navigator) navigator.vibrate(pattern);
}

// === AUDIO ===
let soundEnabled = localStorage.getItem("soundEnabled") === "true";
let firstInteraction = true;

const sounds = {
  correct: new Audio('sounds/correct.mp3'),
  wrong: new Audio('sounds/wrong.mp3'),
  win: new Audio('sounds/win.mp3'),
  lose: new Audio('sounds/lose.mp3')
};

Object.values(sounds).forEach(s => { s.preload = 'auto'; s.volume = 0.6; });

function unlockAudio() {
  if (firstInteraction) {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const buffer = ctx.createBuffer(1, 1, 22050);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.start(0);
    firstInteraction = false;
    document.removeEventListener('touchstart', unlockAudio);
    document.removeEventListener('click', unlockAudio);
  }
}
document.addEventListener('touchstart', unlockAudio, { once: true });
document.addEventListener('click', unlockAudio, { once: true });

function playSound(key) {
  if (soundEnabled && !firstInteraction && sounds[key]) {
    sounds[key].currentTime = 0;
    sounds[key].play().catch(() => {});
  }
}

const soundToggle = document.getElementById("sound-toggle");
soundToggle.textContent = soundEnabled ? "Sound Off" : "Sound On";
soundToggle.classList.toggle("sound-on", soundEnabled);

soundToggle.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  soundToggle.textContent = soundEnabled ? "Sound Off" : "Sound On";
  soundToggle.classList.toggle("sound-on", soundEnabled);
  localStorage.setItem("soundEnabled", soundEnabled);
  
  // Unlock audio on toggle
  unlockAudio();
});

// === GAME INIT ===
highScoreSpan.textContent = highScore;
initConfetti();
initGame();  // ← THIS WAS MISSING!

function initGame() {
  selectedWord = getDailyWord();
  displayWord = selectedWord.split("").map(() => "_");
  wrongLetters = [];
  guessedLetters = [];  // Reset
  guessesLeft = 10;
  hintsLeft = 2;

  updateDisplay();
  updateScore(0);
  message.textContent = "";
  letterInput.value = "";
  letterInput.focus();
  guessBtn.disabled = false;
  letterInput.disabled = false;
  hintBtn.disabled = false;
  restartBtn.style.display = "none";
  updateHints();
}

function updateDisplay() {
  wordDisplay.textContent = displayWord.join(" ");
  guessesLeftSpan.textContent = guessesLeft;
  wrongLettersSpan.textContent = wrongLetters.join(", ") || "—";
}

function updateScore(points) {
  score += points;
  scoreSpan.textContent = score;
}

function updateHints() {
  hintsLeftSpan.textContent = hintsLeft;
  hintBtn.disabled = hintsLeft === 0;
}

// === GUESS LETTER ===
guessBtn.addEventListener("click", guessLetter);
letterInput.addEventListener("keyup", (e) => {
  if (e.key === "Enter") guessLetter();
});

function guessLetter() {
  const input = letterInput.value.trim().toLowerCase();
  if (!input || input.length !== 1 || !/[a-z]/.test(input)) {
    showMessage("Enter a single letter!", "orange");
    return;
  }

  const letter = input[0];

  // Check if already guessed (by player OR hint)
  if (guessedLetters.includes(letter)) {
    showMessage("Already guessed!", "orange");
    letterInput.value = "";
    return;
  }

  guessedLetters.push(letter);  // Track it

  let correct = false;
  selectedWord.split("").forEach((char, i) => {
    if (char === letter) {
      displayWord[i] = letter;
      correct = true;
    }
  });

  if (correct) {
    const points = Math.max(10, selectedWord.length * 5 - wrongLetters.length * 3);
    updateScore(points);
    showMessage("Good guess!", "green");
    playSound('correct');
    vibrate(50);
  } else {
    wrongLetters.push(letter);
    guessesLeft--;
    updateScore(-5);
    showMessage("Wrong!", "red");
    playSound('wrong');
    vibrate([100, 50, 100]);
  }

  letterInput.value = "";
  updateDisplay();
  checkGameStatus();
}

// === HINT SYSTEM ===
hintBtn.addEventListener("click", giveHint);

function giveHint() {
  if (hintsLeft <= 0) return;

  const hiddenIndices = displayWord
    .map((char, i) => (char === "_" ? i : -1))
    .filter(i => i !== -1);

  if (hiddenIndices.length === 0) {
    showMessage("No letters left to reveal!", "orange");
    return;
  }

  const randomIndex = hiddenIndices[Math.floor(Math.random() * hiddenIndices.length)];
  const letter = selectedWord[randomIndex];
  displayWord[randomIndex] = letter;

  // Mark as "guessed" so player can't guess it again
  if (!guessedLetters.includes(letter)) {
    guessedLetters.push(letter);
  }

  hintsLeft--;
  updateHints();
  updateDisplay();
  showMessage(`Hint: "${letter}" is in the word!`, "#f6ad55");

  playSound('correct');
  vibrate(100);
}

// === CHECK WIN/LOSE ===
function checkGameStatus() {
  if (displayWord.join("") === selectedWord) {
    const bonus = guessesLeft * 15 + hintsLeft * 50;
    updateScore(bonus);
    showMessage(`You won! +${bonus} bonus`, "green");
    playSound('win');
    vibrate(500);
    createConfetti();
    endGame(true);
  } else if (guessesLeft === 0) {
    showMessage(`Game Over! Word: ${selectedWord}`, "red");
    playSound('lose');
    vibrate([200, 100, 200, 100, 200]);
    endGame(false);
  }
}

function endGame(won) {
  letterInput.disabled = true;
  guessBtn.disabled = true;
  hintBtn.disabled = true;
  restartBtn.style.display = "inline-block";

  if (won && score > highScore) {
    highScore = score;
    localStorage.setItem("highScore", highScore);
    highScoreSpan.textContent = highScore;
  }
}

function restartGame() {
  initGame();
}
restartBtn.addEventListener("click", restartGame);

// === INPUT FOCUS ===
letterInput.addEventListener("touchstart", (e) => {
  e.stopPropagation();
});

// === SHOW MESSAGE ===
function showMessage(text, color) {
  message.textContent = text;
  message.style.color = color;
  setTimeout(() => {
    if (message.textContent === text) message.textContent = "";
  }, 1500);
}