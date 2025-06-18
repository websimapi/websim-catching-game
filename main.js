// Code snippet to display a title screen for automated browsers.
(async () => {
  if (navigator.webdriver) {
    // Hide your main app content if desired
    // document.getElementById('root').style.display = 'none';

    const overlay = document.createElement('div');
    overlay.id = 'title-screen-overlay';
    Object.assign(overlay.style, {
      position: 'fixed', top: '0', left: '0', width: '100vw',
      height: '100vh', background: '#000', zIndex: '99999',
      overflow: 'hidden'
    });
    document.body.prepend(overlay);

    const imageHTML = `<img src="https://page-images.websim.com/A_beautiful_fantasy_castle_under_a_starry_night_sky__anime_art_style__game_title_screen_7617edbf1d0d48.jpg" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; object-fit: cover;" alt="Title Screen" />`;
    
    const textHTML = `<div style="position: absolute; top: 46%; left: 57%; transform: translate(-50%, -50%); color: #9fc889; font-size: 51px; font-family: 'MedievalSharp', sans-serif; text-shadow: 2px 2px 8px rgba(0,0,0,0.8); text-align: center; white-space: pre-wrap; width: 90%; line-height: 1.2;">Apple CATCHA</div>`;

    overlay.innerHTML = imageHTML + textHTML;
  }
})();


const gameContainer = document.getElementById('game-container');
const player = document.getElementById('player');
const scoreEl = document.getElementById('score');
const livesEl = document.getElementById('lives');
const startScreen = document.getElementById('start-screen');
const gameOverScreen = document.getElementById('game-over-screen');
const startButton = document.getElementById('start-button');
const restartButton = document.getElementById('restart-button');
const finalScoreEl = document.getElementById('final-score');

// --- Game State ---
let score = 0;
let lives = 3;
let gameLoopInterval = null;
let itemSpawnInterval = null;
let gameActive = false;

// --- Audio ---
let audioContext;
const audioBuffers = {};

async function setupAudio() {
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const soundFiles = ['catch.mp3', 'bad_catch.mp3', 'game_over.mp3', 'background_music.mp3'];
    for (const soundFile of soundFiles) {
        try {
            const response = await fetch(soundFile);
            const arrayBuffer = await response.arrayBuffer();
            const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
            audioBuffers[soundFile] = audioBuffer;
        } catch (error) {
            console.error(`Error loading sound ${soundFile}:`, error);
        }
    }
}

function playSound(name, loop = false) {
    if (!audioContext || !audioBuffers[name]) return;
    const source = audioContext.createBufferSource();
    source.buffer = audioBuffers[name];
    source.connect(audioContext.destination);
    source.loop = loop;
    source.start(0);
    return source;
}

let backgroundMusicSource = null;

// --- Game Logic ---

function updateUI() {
    scoreEl.textContent = `Score: ${score}`;
    livesEl.textContent = `Lives: ${lives}`;
}

function startGame() {
    score = 0;
    lives = 3;
    gameActive = true;
    updateUI();
    
    startScreen.style.display = 'none';
    gameOverScreen.style.display = 'none';
    
    if(audioContext.state === 'suspended') {
        audioContext.resume();
    }
    
    if (backgroundMusicSource) {
       backgroundMusicSource.stop();
    }
    backgroundMusicSource = playSound('background_music.mp3', true);


    gameLoopInterval = setInterval(gameLoop, 1000 / 60); // 60 FPS
    itemSpawnInterval = setInterval(spawnItem, 1000); // Spawn item every second
}

function gameOver() {
    gameActive = false;
    clearInterval(gameLoopInterval);
    clearInterval(itemSpawnInterval);

    if (backgroundMusicSource) {
       backgroundMusicSource.stop();
    }
    playSound('game_over.mp3');

    // Clean up remaining items
    document.querySelectorAll('.item').forEach(item => item.remove());

    finalScoreEl.textContent = score;
    gameOverScreen.style.display = 'flex';
}

function spawnItem() {
    if (!gameActive) return;

    const item = document.createElement('div');
    item.classList.add('item');

    const isGood = Math.random() > 0.3; // 70% chance of apple
    item.classList.add(isGood ? 'apple' : 'rock');
    item.dataset.type = isGood ? 'apple' : 'rock';
    item.style.left = `${Math.random() * (gameContainer.clientWidth - 50)}px`;
    item.style.top = '-50px';

    item.dataset.speed = (Math.random() * 3 + 2).toString(); // speed between 2 and 5

    gameContainer.appendChild(item);
}


function gameLoop() {
    if (!gameActive) return;

    const playerRect = player.getBoundingClientRect();
    
    document.querySelectorAll('.item').forEach(item => {
        const speed = parseFloat(item.dataset.speed);
        let top = parseFloat(item.style.top);
        top += speed;
        item.style.top = `${top}px`;

        if (top > gameContainer.clientHeight) {
            item.remove();
            if (item.dataset.type === 'apple') {
                lives--;
                updateUI();
                if(lives <= 0) gameOver();
            }
        } else {
            const itemRect = item.getBoundingClientRect();
            // Simple collision detection
            if (
                playerRect.left < itemRect.right &&
                playerRect.right > itemRect.left &&
                playerRect.top < itemRect.bottom &&
                playerRect.bottom > itemRect.top
            ) {
                handleCatch(item);
            }
        }
    });
}

function handleCatch(item) {
    if (item.dataset.type === 'apple') {
        score++;
        playSound('catch.mp3');
    } else {
        lives--;
        playSound('bad_catch.mp3');
    }
    item.remove();
    updateUI();
    if (lives <= 0) {
        gameOver();
    }
}

// --- Event Listeners ---

gameContainer.addEventListener('mousemove', (e) => {
    if (!gameActive) return;
    const rect = gameContainer.getBoundingClientRect();
    let x = e.clientX - rect.left;
    // contain player within the game container
    x = Math.max(player.clientWidth / 2, x);
    x = Math.min(gameContainer.clientWidth - player.clientWidth / 2, x);
    player.style.left = `${x}px`;
});


startButton.addEventListener('click', () => {
    if (!audioContext) {
        setupAudio().then(startGame);
    } else {
        startGame();
    }
});

restartButton.addEventListener('click', startGame);