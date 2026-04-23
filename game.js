/**
 * ===================================================
 *  GAME.JS - Matching Game Logic
 *  Unit 10: The Ecosystem - Grade 11 - NOUNS (Para A)
 * ===================================================
 *  THEME: Moonlit Lake — pink moonlight + silver starlight
 *
 *  Effects:
 *    - Twinkling stars (JS created in sky area)
 *    - Firefly particles drifting up
 *    - Burst particles on match (pink moonbeam)
 *    - SVG line connecting matched pair briefly
 *    - Screen shake on wrong
 *    - Streak banners with escalating intensity
 *    - Confetti explosion on win
 * ===================================================
 */

// ==================== STATE ====================
let selectedWord = null;       // { id, element }
let selectedMeaning = null;    // { id, element }
let matchedCount = 0;
let mistakes = 0;
let streak = 0;
let seconds = 0;
let timerInterval = null;
let timerStarted = false;
let isProcessing = false;

const totalPairs = vocabData.length;

// ==================== DOM REFS ====================
const wordColumnEl     = document.getElementById("word-column");
const meaningColumnEl  = document.getElementById("meaning-column");
const matchedEl        = document.getElementById("matched-count");
const mistakesEl       = document.getElementById("mistakes");
const streakEl         = document.getElementById("streak");
const timerEl          = document.getElementById("timer");
const modalEl          = document.getElementById("win-modal");
const modalStats       = document.getElementById("modal-stats");
const modalStars       = document.getElementById("modal-stars");
const streakBanner     = document.getElementById("streak-banner");
const particlesEl      = document.getElementById("particles");
const starsEl          = document.getElementById("stars");

// ==================== INIT ====================
function initGame() {
    // Reset state
    selectedWord = null;
    selectedMeaning = null;
    matchedCount = 0;
    mistakes = 0;
    streak = 0;
    seconds = 0;
    timerStarted = false;
    isProcessing = false;
    clearInterval(timerInterval);
    timerInterval = null;

    // Update UI
    updateScoreUI();
    modalEl.classList.remove("active");
    streakBanner.classList.remove("show");

    // Shuffle and render
    const wordOrder = shuffleArray([...vocabData]);
    const meaningOrder = shuffleArray([...vocabData]);

    renderCards(wordColumnEl, wordOrder, "word");
    renderCards(meaningColumnEl, meaningOrder, "meaning");

    // Create background particles (fireflies) + stars
    createBackgroundParticles();
    createStars();
}

// ==================== SHUFFLE (Fisher-Yates) ====================
function shuffleArray(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

// ==================== RENDER CARDS ====================
function renderCards(container, items, type) {
    container.innerHTML = "";

    items.forEach(item => {
        const card = document.createElement("div");
        card.className = `card ${type}-card`;
        card.dataset.id = item.id;
        card.dataset.type = type;

        const textSpan = document.createElement("span");
        textSpan.className = "card-text";
        textSpan.textContent = type === "word" ? item.word : item.meaning;
        card.appendChild(textSpan);

        // Checkmark icon (hidden until matched)
        const check = document.createElement("span");
        check.className = "check-icon";
        check.textContent = "\u2713";
        card.appendChild(check);

        card.addEventListener("click", () => handleCardClick(card, item.id, type));

        container.appendChild(card);
    });
}

// ==================== HANDLE CARD CLICK ====================
function handleCardClick(cardEl, id, type) {
    if (isProcessing) return;
    if (cardEl.classList.contains("matched")) return;

    // Start timer on first click
    if (!timerStarted) {
        startTimer();
        timerStarted = true;
    }

    if (type === "word") {
        // Deselect previous word if any
        if (selectedWord && selectedWord.element !== cardEl) {
            selectedWord.element.classList.remove("selected");
        }
        // Toggle selection
        if (selectedWord && selectedWord.element === cardEl) {
            cardEl.classList.remove("selected");
            selectedWord = null;
            return;
        }
        cardEl.classList.add("selected");
        selectedWord = { id, element: cardEl };

        // Play audio
        playAudio(id);

    } else {
        // Deselect previous meaning if any
        if (selectedMeaning && selectedMeaning.element !== cardEl) {
            selectedMeaning.element.classList.remove("selected");
        }
        // Toggle selection
        if (selectedMeaning && selectedMeaning.element === cardEl) {
            cardEl.classList.remove("selected");
            selectedMeaning = null;
            return;
        }
        cardEl.classList.add("selected");
        selectedMeaning = { id, element: cardEl };
    }

    // Check if both selected
    if (selectedWord && selectedMeaning) {
        isProcessing = true;
        setTimeout(() => checkMatch(), 200);
    }
}

// ==================== CHECK MATCH ====================
function checkMatch() {
    const wordEl = selectedWord.element;
    const meaningEl = selectedMeaning.element;
    const isCorrect = selectedWord.id === selectedMeaning.id;

    if (isCorrect) {
        // ===== CORRECT MATCH =====
        streak++;
        matchedCount++;

        // Mark as matched
        wordEl.classList.remove("selected");
        meaningEl.classList.remove("selected");
        wordEl.classList.add("matched");
        meaningEl.classList.add("matched");

        // Burst particles from both cards
        burstFromElement(wordEl, "--moon");
        burstFromElement(meaningEl, "--silver");

        // Draw connecting line briefly
        drawMatchLine(wordEl, meaningEl);

        // Show streak banner
        if (streak >= 2) showStreakBanner(streak);

        updateScoreUI();

        // Check win
        if (matchedCount >= totalPairs) {
            setTimeout(() => showWinModal(), 800);
        }

        // Reset selections
        selectedWord = null;
        selectedMeaning = null;
        isProcessing = false;

    } else {
        // ===== WRONG =====
        streak = 0;
        mistakes++;

        wordEl.classList.add("wrong");
        meaningEl.classList.add("wrong");

        // Screen shake
        document.body.classList.add("screen-shake");

        updateScoreUI();

        setTimeout(() => {
            wordEl.classList.remove("selected", "wrong");
            meaningEl.classList.remove("selected", "wrong");
            document.body.classList.remove("screen-shake");
            selectedWord = null;
            selectedMeaning = null;
            isProcessing = false;
        }, 600);
    }
}

// ==================== AUDIO ====================
let currentAudio = null;

function playAudio(vocabId) {
    const item = vocabData.find(v => v.id === vocabId);
    if (!item || !item.audio) return;

    if (currentAudio) {
        currentAudio.pause();
        currentAudio.currentTime = 0;
    }

    currentAudio = new Audio(item.audio);
    currentAudio.play().catch(() => {});
}

// ==================== BURST PARTICLES ====================
function burstFromElement(el, colorVar) {
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    const colors = colorVar === "--moon"
        ? ["#ff9ed8", "#ffc2e5", "#f7d6ff", "#ffffff"]
        : ["#c9b6f5", "#e0d1ff", "#f7d6ff", "#ffffff"];

    for (let i = 0; i < 14; i++) {
        const p = document.createElement("div");
        p.className = "burst-particle";
        const angle = (Math.PI * 2 * i) / 14 + (Math.random() - 0.5) * 0.5;
        const dist = 60 + Math.random() * 80;
        const bx = Math.cos(angle) * dist;
        const by = Math.sin(angle) * dist;

        p.style.left = cx + "px";
        p.style.top = cy + "px";
        p.style.setProperty("--bx", bx + "px");
        p.style.setProperty("--by", by + "px");
        p.style.background = colors[Math.floor(Math.random() * colors.length)];
        p.style.width = (5 + Math.random() * 6) + "px";
        p.style.height = p.style.width;
        p.style.boxShadow = `0 0 8px ${colors[0]}`;

        document.body.appendChild(p);
        setTimeout(() => p.remove(), 800);
    }
}

// ==================== MATCH LINE (SVG) ====================
function drawMatchLine(el1, el2) {
    const r1 = el1.getBoundingClientRect();
    const r2 = el2.getBoundingClientRect();
    const x1 = r1.right;
    const y1 = r1.top + r1.height / 2;
    const x2 = r2.left;
    const y2 = r2.top + r2.height / 2;

    const svgContainer = document.createElement("div");
    svgContainer.className = "match-line-container";
    svgContainer.innerHTML = `
        <svg>
            <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"
                  stroke="url(#match-grad)" stroke-width="3"
                  stroke-linecap="round" opacity="0.7">
                <animate attributeName="opacity" from="0.8" to="0" dur="0.8s" fill="freeze"/>
            </line>
            <defs>
                <linearGradient id="match-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stop-color="#ff9ed8"/>
                    <stop offset="50%" stop-color="#f7d6ff"/>
                    <stop offset="100%" stop-color="#c9b6f5"/>
                </linearGradient>
            </defs>
        </svg>
    `;
    document.body.appendChild(svgContainer);
    setTimeout(() => svgContainer.remove(), 900);
}

// ==================== STREAK BANNER ====================
function showStreakBanner(count) {
    streakBanner.classList.remove("show", "streak-2", "streak-3", "streak-4");

    let text, cls;
    if (count === 2) {
        text = "Moonbeam x2!";
        cls = "streak-2";
    } else if (count === 3) {
        text = "Starlight Combo!";
        cls = "streak-3";
    } else {
        text = `${count}x LUNAR BLAZE!`;
        cls = "streak-4";
    }

    streakBanner.textContent = text;
    streakBanner.classList.add(cls);

    // Force reflow for re-animation
    void streakBanner.offsetWidth;
    streakBanner.classList.add("show");

    setTimeout(() => {
        streakBanner.classList.remove("show");
    }, 1500);
}

// ==================== FIREFLIES (drifting particles) ====================
function createBackgroundParticles() {
    particlesEl.innerHTML = "";
    const colors = [
        "rgba(255, 158, 216, 0.75)",  // moon pink
        "rgba(247, 214, 255, 0.70)",  // pearl
        "rgba(201, 182, 245, 0.65)",  // lavender silver
        "rgba(255, 255, 255, 0.60)"   // white sparkle
    ];

    for (let i = 0; i < 26; i++) {
        const p = document.createElement("div");
        p.className = "particle";
        const size = 2 + Math.random() * 4;
        p.style.width = size + "px";
        p.style.height = size + "px";
        p.style.left = Math.random() * 100 + "%";
        const color = colors[Math.floor(Math.random() * colors.length)];
        p.style.background = color;
        p.style.animationDuration = (12 + Math.random() * 20) + "s";
        p.style.animationDelay = (Math.random() * 15) + "s";
        p.style.boxShadow = `0 0 ${size * 3}px ${color}`;
        particlesEl.appendChild(p);
    }
}

// ==================== STARS (fixed twinkle in the sky) ====================
function createStars() {
    if (!starsEl) return;
    starsEl.innerHTML = "";
    // Place 70 stars in the upper ~48% of the viewport
    for (let i = 0; i < 70; i++) {
        const s = document.createElement("div");
        s.className = "star";
        const size = 1 + Math.random() * 2.2;
        s.style.width = size + "px";
        s.style.height = size + "px";
        s.style.left = Math.random() * 100 + "%";
        s.style.top = Math.random() * 100 + "%";
        s.style.animationDuration = (1.6 + Math.random() * 3.5) + "s";
        s.style.animationDelay = (Math.random() * 3) + "s";
        if (Math.random() > 0.85) {
            // A few brighter stars with a tiny halo
            s.style.boxShadow = `0 0 ${4 + size * 2}px #fff, 0 0 ${10 + size * 2}px rgba(255,158,216,0.6)`;
        }
        starsEl.appendChild(s);
    }
}

// ==================== TIMER ====================
function startTimer() {
    seconds = 0;
    timerInterval = setInterval(() => {
        seconds++;
        timerEl.textContent = formatTime(seconds);
    }, 1000);
}

function formatTime(s) {
    const m = Math.floor(s / 60).toString().padStart(2, "0");
    const sec = (s % 60).toString().padStart(2, "0");
    return `${m}:${sec}`;
}

// ==================== SCORE UI ====================
function updateScoreUI() {
    matchedEl.textContent = `${matchedCount} / ${totalPairs}`;
    mistakesEl.textContent = mistakes;
    streakEl.textContent = streak;
    timerEl.textContent = formatTime(seconds);
}

// ==================== CONFETTI ====================
function launchConfetti() {
    const colors = ["#ff9ed8", "#ffc2e5", "#f7d6ff", "#c9b6f5", "#e0d1ff", "#ffffff", "#e066b6", "#9d82d9"];

    for (let i = 0; i < 80; i++) {
        const c = document.createElement("div");
        c.className = "confetti-piece";
        c.style.left = (10 + Math.random() * 80) + "vw";
        c.style.top = "-10px";
        c.style.background = colors[Math.floor(Math.random() * colors.length)];
        c.style.width = (6 + Math.random() * 8) + "px";
        c.style.height = (6 + Math.random() * 8) + "px";
        c.style.borderRadius = Math.random() > 0.5 ? "50%" : "2px";
        c.style.animationDuration = (2 + Math.random() * 3) + "s";
        c.style.animationDelay = (Math.random() * 1.5) + "s";
        c.style.boxShadow = `0 0 6px ${c.style.background}`;

        document.body.appendChild(c);
        setTimeout(() => c.remove(), 5500);
    }
}

// ==================== WIN MODAL ====================
function showWinModal() {
    clearInterval(timerInterval);
    timerInterval = null;

    // Star rating
    let starCount = 3;
    if (mistakes > 3) starCount = 2;
    if (mistakes > 7) starCount = 1;

    let starsHTML = "";
    for (let i = 0; i < 3; i++) {
        if (i < starCount) {
            starsHTML += `<span class="star-on">\u2B50</span>`;
        } else {
            starsHTML += `<span class="star-off">\u2B50</span>`;
        }
    }
    modalStars.innerHTML = starsHTML;

    modalStats.innerHTML = `
        Matched: <span>${matchedCount} / ${totalPairs}</span><br>
        Mistakes: <span>${mistakes}</span><br>
        Time: <span>${formatTime(seconds)}</span><br>
        Best Streak: <span>${streak}</span>
    `;

    modalEl.classList.add("active");
    launchConfetti();
}

// ==================== START ====================
document.addEventListener("DOMContentLoaded", initGame);
