"use strict";

/* =====================================================================
   BIRTHDAY SURPRISE WEBSITE - SCRIPT
   Everything you might want to change is in PART 1 (the settings).
   You normally do not need to touch anything below PART 1.

   Parts in this file:
     1. Settings you can edit (password, photos, lyrics)
     2. Small helper tools
     3. Moving between screens
     4. Background music
     5. Floating decorations, stars and confetti
     6. Opening messages and password
     7. Birthday greeting
     8. Scrapbook (page turning)
     9. Cake (candles, blowing, cutting)
    10. Letter
    11. Song introduction
    12. Lyric video + the lyric timing helper
    13. Start-up
   ===================================================================== */


/* =====================================================================
   PART 1 - SETTINGS YOU CAN EDIT
   ===================================================================== */

const CONFIG = {
  // The password (our anniversary). Anyone who opens script.js can read it.
  password: "20260602",

  // Volume of the background music (0 = silent, 1 = full)
  musicVolume: 0.55,

  // How quiet the music gets while the microphone is listening for blowing
  musicVolumeWhileListening: 0.05,

  // While this is true you can jump to a section by adding it to the address,
  // for example  index.html#cake  or  index.html#letter  (handy for testing).
  // Set it to false before you send the website to him.
  enableTestingShortcuts: true,
};

/* ---------------------------------------------------------------------
   SCRAPBOOK PHOTOS  (exactly 10)
   Easiest way to add a photo: put a picture in the "photos" folder and name it
   photo1.jpg, photo2.jpg ... photo10.jpg  (.jpeg .png .webp work too).
   It appears in the scrapbook by itself. Nothing to edit.
   If you want a different file name, change "file" (for example "photos/us-at-the-beach.jpg").
   Change "caption" to the little text under each photo.
   --------------------------------------------------------------------- */
const SCRAPBOOK_PHOTOS = [
  { file: "photos/photo1",  caption: "Our Day at the Rooftop" },
  { file: "photos/photo2",  caption: "Lumora'26" },
  { file: "photos/photo3",  caption: "One of the First Days We Make Love" },
  { file: "photos/photo4",  caption: "The Day You Gave Me the Ring" },
  { file: "photos/photo5",  caption: "Pandama'26" },
  { file: "photos/photo6",  caption: "One Day We Make Love at My Home" },
  { file: "photos/photo7",  caption: "Caption for photo 7" },
  { file: "photos/photo8",  caption: "Caption for photo 8" },
  { file: "photos/photo9",  caption: "Caption for photo 9" },
  { file: "photos/photo10", caption: "Caption for photo 10" },
];

// File endings the website tries, in this order, when you only write "photos/photo1"
const PHOTO_EXTENSIONS = ["jpg", "jpeg", "png", "webp", "JPG", "JPEG", "PNG", "WEBP"];

/* ---------------------------------------------------------------------
   LYRICS AND THEIR TIMES
   "time" is the second of the song when the line appears (0:38 = 38 seconds).
   These are the exact times you supplied (given as minutes.seconds).
   Lines are shown by reading the real playback position of the song, so they stay
   correct when the song is paused, resumed or skipped forward / back.
   Optional: add  end: 12.5  to a line to make it fade away at that second.
   --------------------------------------------------------------------- */
const LYRICS_ARE_SYNCED = true;
const LYRICS = [
  { time: 2, text: "Why did you make me free?" },
  { time: 4, text: "Why did you do such things in my heart?" },
  { time: 6, text: "Why did you grow so much love in my heart?" },
  { time: 9, text: "What have you done (to me)??" },

  { time: 11, text: "Now I keep roaming around" },
  { time: 14, text: "I'm like a star separated from the moon" },
  { time: 16, text: "Why have I lost myself to my heart?" },
  { time: 19, text: "What have you done (to me)??" },

  { time: 21, text: "After winning from the whole world I've come here" },
  { time: 26, text: "But in front of you, I lost." },
  { time: 29, text: "What effect do you have on me?" },

  { time: 31, text: "I'm telling you the secret of my heart" },
  { time: 33, text: "That whenever I breathe" },
  { time: 36, text: "I take your name" },
  { time: 38, text: "What have you done (to me)??" },
];

// In the timing helper, this many seconds are taken off each mark to cancel your reaction time.
const SYNC_REACTION_OFFSET = 0.25;


/* =====================================================================
   PART 2 - SMALL HELPER TOOLS
   ===================================================================== */

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const wait = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));
const randomBetween = (min, max) => min + Math.random() * (max - min);
const pickRandom = (list) => list[Math.floor(Math.random() * list.length)];
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const isSmallScreen = () => window.innerWidth < 600;

/* Splits a heading into letters so they can pop in one by one. */
function splitIntoLetters(element) {
  if (!element || element.dataset.split) return;
  const text = element.textContent.trim();
  element.textContent = "";
  element.setAttribute("aria-label", text);
  let index = 0;
  const words = text.split(" ");
  words.forEach((word, wordNumber) => {
    const wordSpan = document.createElement("span");
    wordSpan.className = "word";
    wordSpan.setAttribute("aria-hidden", "true");
    for (const letter of word) {
      const letterSpan = document.createElement("span");
      letterSpan.className = "ch";
      letterSpan.style.setProperty("--i", String(index));
      letterSpan.textContent = letter;
      wordSpan.appendChild(letterSpan);
      index += 1;
    }
    element.appendChild(wordSpan);
    if (wordNumber < words.length - 1) {
      element.appendChild(document.createTextNode(" "));
      index += 1;
    }
  });
  element.dataset.split = "1";
}

/* A small message that pops up at the bottom of the screen. */
let toastTimer = 0;
function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("show"), 4200);
}

/* Smoothly changes the volume of an audio or video element. */
const fadeTimers = new WeakMap();
function fadeAudio(mediaElement, targetVolume, milliseconds, whenDone) {
  window.clearInterval(fadeTimers.get(mediaElement));
  const startVolume = mediaElement.volume;
  const steps = Math.max(1, Math.round(milliseconds / 50));
  let step = 0;
  const timerId = window.setInterval(() => {
    step += 1;
    const volume = startVolume + (targetVolume - startVolume) * (step / steps);
    try { mediaElement.volume = clamp(volume, 0, 1); } catch (error) { /* some phones do not allow this */ }
    if (step >= steps) {
      window.clearInterval(timerId);
      if (whenDone) whenDone();
    }
  }, 50);
  fadeTimers.set(mediaElement, timerId);
}


/* =====================================================================
   PART 3 - MOVING BETWEEN SCREENS
   ===================================================================== */

const screens = {};
$$(".screen").forEach((screenElement) => {
  screens[screenElement.id.replace("screen-", "")] = screenElement;
});
let currentScreen = null;

const FLOATERS_PER_SCREEN = {
  intro0: ["💜", "✨", "🎉", "💖"],
  intro1: ["✨", "💜", "⭐", "🌙"],
  intro2: ["✨", "💜", "⭐", "🙈"],
  password: ["💜", "✨", "🌸", "💌"],
  birthday: ["🎈", "💜", "✨", "🎉", "💖"],
  scrapbook: ["🌸", "🍃", "💜", "🌷"],
  cake: ["✨", "💖", "💜", "⭐"],
  letter: ["✨", "🌹", "💜", "🕊️"],
  transition: ["✨", "⭐", "💜"],
  lyrics: ["💜", "💖", "🌸", "✨"],
};

const screenEnterActions = {
  password: enterPasswordScreen,
  birthday: enterBirthdayScreen,
  scrapbook: enterScrapbookScreen,
  cake: enterCakeScreen,
  letter: enterLetterScreen,
  transition: enterTransitionScreen,
};

function goTo(screenName) {
  const nextScreen = screens[screenName];
  if (!nextScreen) return;
  if (currentScreen && screens[currentScreen]) screens[currentScreen].classList.remove("active");
  nextScreen.classList.add("active");
  nextScreen.scrollTop = 0;
  currentScreen = screenName;
  document.body.dataset.screen = screenName;
  floaterEmojis = FLOATERS_PER_SCREEN[screenName] || ["💜"];
  const action = screenEnterActions[screenName];
  if (action) action();
}


/* =====================================================================
   PART 4 - BACKGROUND MUSIC
   ===================================================================== */

const backgroundMusic = $("#bgm");
const musicButton = $("#musicBtn");
let musicPausedByVisitor = false;
let musicFileMissing = false;

backgroundMusic.volume = CONFIG.musicVolume;

function updateMusicButton() {
  const isPlaying = !backgroundMusic.paused && !musicFileMissing;
  musicButton.classList.toggle("is-playing", isPlaying);
  musicButton.classList.toggle("is-muted", !isPlaying);
  musicButton.setAttribute("aria-label", isPlaying ? "Pause music" : "Play music");
}

/* Browsers only allow sound after the visitor has tapped something,
   so the music starts with the very first tap or key press. */
function startMusic() {
  if (musicPausedByVisitor || musicFileMissing || !backgroundMusic.paused) return;
  if (currentScreen === "lyrics" || finalSongStarted) return;
  const playAttempt = backgroundMusic.play();
  if (playAttempt && playAttempt.then) {
    playAttempt.then(updateMusicButton).catch(() => updateMusicButton());
  }
}

["click", "touchend", "keydown"].forEach((eventName) => {
  document.addEventListener(eventName, startMusic, { passive: true });
});

musicButton.addEventListener("click", (event) => {
  event.stopPropagation();
  if (musicFileMissing) {
    showToast("Put Dandelions.m4a inside the media folder to hear the music 🎶");
    return;
  }
  if (backgroundMusic.paused) {
    musicPausedByVisitor = false;
    backgroundMusic.play().then(updateMusicButton).catch(updateMusicButton);
  } else {
    musicPausedByVisitor = true;
    backgroundMusic.pause();
    updateMusicButton();
  }
});

backgroundMusic.addEventListener("play", updateMusicButton);
backgroundMusic.addEventListener("pause", updateMusicButton);
backgroundMusic.addEventListener("error", () => {
  musicFileMissing = true;
  updateMusicButton();
  showToast("The music file was not found. Put Dandelions.m4a inside the media folder 🎶");
});


/* =====================================================================
   PART 5 - FLOATING DECORATIONS, STARS AND CONFETTI
   ===================================================================== */

/* ---- Floating hearts, sparkles and petals ---- */
const floatersLayer = $("#floaters");
let floaterEmojis = ["💜"];

function spawnFloater() {
  if (prefersReducedMotion || document.hidden) return;
  const maxFloaters = isSmallScreen() ? 12 : 22;
  if (floatersLayer.childElementCount >= maxFloaters) return;
  const floater = document.createElement("span");
  floater.className = "floater";
  floater.textContent = pickRandom(floaterEmojis);
  floater.style.setProperty("--x", randomBetween(2, 96).toFixed(1) + "%");
  floater.style.setProperty("--size", randomBetween(14, 30).toFixed(0) + "px");
  floater.style.setProperty("--dur", randomBetween(9, 16).toFixed(1) + "s");
  floater.style.setProperty("--sway", randomBetween(-50, 50).toFixed(0) + "px");
  floater.style.setProperty("--rot", randomBetween(-35, 35).toFixed(0) + "deg");
  floater.addEventListener("animationend", () => floater.remove());
  floatersLayer.appendChild(floater);
}

/* ---- Little hearts that pop out wherever you tap ---- */
function spawnTapHeart(x, y) {
  if (prefersReducedMotion) return;
  for (let i = 0; i < 4; i += 1) {
    const heart = document.createElement("span");
    heart.className = "tap-heart";
    heart.textContent = pickRandom(["💜", "💖", "✨", "💗"]);
    heart.style.left = x + "px";
    heart.style.top = y + "px";
    heart.style.setProperty("--dx", randomBetween(-40, 40).toFixed(0) + "px");
    heart.style.animationDelay = (i * 60) + "ms";
    heart.addEventListener("animationend", () => heart.remove());
    document.body.appendChild(heart);
  }
}
document.addEventListener("pointerdown", (event) => {
  if (event.target.closest("input, textarea, .letter-paper")) return;
  spawnTapHeart(event.clientX, event.clientY);
});

/* ---- Twinkling stars ---- */
function fillStars() {
  $$(".stars").forEach((container) => {
    const count = Number(container.dataset.stars) || 50;
    for (let i = 0; i < count; i += 1) {
      const star = document.createElement("span");
      const size = randomBetween(1, 3);
      star.className = "star";
      star.style.left = randomBetween(0, 100).toFixed(1) + "%";
      star.style.top = randomBetween(0, 100).toFixed(1) + "%";
      star.style.width = size.toFixed(1) + "px";
      star.style.height = size.toFixed(1) + "px";
      star.style.setProperty("--tw", randomBetween(2, 5).toFixed(1) + "s");
      star.style.setProperty("--delay", randomBetween(0, 4).toFixed(1) + "s");
      container.appendChild(star);
    }
  });
}

/* ---- Confetti (drawn on a canvas that covers the whole page) ---- */
const confetti = {
  canvas: $("#fx"),
  context: null,
  particles: [],
  running: false,
  lastFrame: 0,
  colors: ["#ff5fa2", "#ff9ecb", "#c9a0ff", "#8f5bff", "#ffd166", "#ffffff", "#ff8fab", "#7fd8ff"],
};
confetti.context = confetti.canvas.getContext("2d");

function resizeConfettiCanvas() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  confetti.canvas.width = Math.round(window.innerWidth * ratio);
  confetti.canvas.height = Math.round(window.innerHeight * ratio);
  confetti.context.setTransform(ratio, 0, 0, ratio, 0, 0);
}

function drawHeartShape(context, size) {
  context.beginPath();
  context.moveTo(0, size * 0.35);
  context.bezierCurveTo(-size * 0.95, -size * 0.25, -size * 0.5, -size * 0.95, 0, -size * 0.4);
  context.bezierCurveTo(size * 0.5, -size * 0.95, size * 0.95, -size * 0.25, 0, size * 0.35);
  context.closePath();
  context.fill();
}

function addConfettiPiece(x, y, velocityX, velocityY, lifetime) {
  confetti.particles.push({
    x, y,
    velocityX, velocityY,
    rotation: Math.random() * 360,
    spin: randomBetween(-12, 12),
    size: randomBetween(6, 13),
    color: pickRandom(confetti.colors),
    shape: pickRandom(["rect", "rect", "heart", "circle"]),
    age: 0,
    lifetime,
    wobble: Math.random() * 10,
  });
}

function burstConfetti(x, y, count = 90, power = 1) {
  const amount = prefersReducedMotion ? Math.round(count / 4) : count;
  for (let i = 0; i < amount; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speed = randomBetween(4, 13) * power;
    addConfettiPiece(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed - 5 * power, randomBetween(110, 200));
  }
  startConfettiLoop();
}

function rainConfetti(durationMs) {
  if (prefersReducedMotion) return;
  const endTime = performance.now() + durationMs;
  const timerId = window.setInterval(() => {
    if (performance.now() > endTime) { window.clearInterval(timerId); return; }
    for (let i = 0; i < 3; i += 1) {
      addConfettiPiece(randomBetween(0, window.innerWidth), -12, randomBetween(-1.5, 1.5), randomBetween(1.5, 4), randomBetween(260, 380));
    }
    startConfettiLoop();
  }, 100);
}

function startConfettiLoop() {
  if (confetti.running) return;
  confetti.running = true;
  confetti.lastFrame = performance.now();
  window.requestAnimationFrame(confettiFrame);
}

function confettiFrame(now) {
  const context = confetti.context;
  const step = clamp((now - confetti.lastFrame) / 16.67, 0.2, 3);
  confetti.lastFrame = now;
  context.clearRect(0, 0, window.innerWidth, window.innerHeight);

  confetti.particles = confetti.particles.filter((piece) => piece.age < piece.lifetime && piece.y < window.innerHeight + 40);
  confetti.particles.forEach((piece) => {
    piece.age += step;
    piece.velocityY += 0.22 * step;
    piece.velocityX *= 0.992;
    piece.velocityY *= 0.994;
    piece.x += (piece.velocityX + Math.sin((piece.age + piece.wobble) / 8) * 0.6) * step;
    piece.y += piece.velocityY * step;
    piece.rotation += piece.spin * step;

    const fade = clamp((piece.lifetime - piece.age) / 30, 0, 1);
    context.save();
    context.globalAlpha = fade;
    context.translate(piece.x, piece.y);
    context.rotate((piece.rotation * Math.PI) / 180);
    context.fillStyle = piece.color;
    if (piece.shape === "rect") {
      context.fillRect(-piece.size / 2, -piece.size / 3, piece.size, piece.size * 0.6);
    } else if (piece.shape === "circle") {
      context.beginPath();
      context.arc(0, 0, piece.size / 2.4, 0, Math.PI * 2);
      context.fill();
    } else {
      drawHeartShape(context, piece.size * 0.8);
    }
    context.restore();
  });

  if (confetti.particles.length > 0) {
    window.requestAnimationFrame(confettiFrame);
  } else {
    confetti.running = false;
    context.clearRect(0, 0, window.innerWidth, window.innerHeight);
  }
}


/* =====================================================================
   PART 6 - OPENING MESSAGES AND PASSWORD
   ===================================================================== */

$("#intro0Btn").addEventListener("click", () => goTo("intro1"));
$("#intro1Btn").addEventListener("click", () => goTo("intro2"));
$("#intro2Btn").addEventListener("click", () => goTo("password"));

const passwordInput = $("#pwInput");
const passwordMessage = $("#pwMessage");
const passwordCard = $("#pwCard");
const passwordLock = $("#pwLock");
const passwordButton = $("#pwBtn");
let wrongAttempts = 0;
let passwordSolved = false;

const WRONG_PASSWORD_MESSAGES = [
  "Hmm, that's not it, baby 🥺 Try again!",
  "Nope! Think about our special day 💭",
  "Almost... or not 😘 Try once more, my love",
  "Wrong one! Do you even remember? 😤💜",
  "Still no! The hint is right there 👆",
];

function enterPasswordScreen() {
  window.setTimeout(() => {
    if (currentScreen === "password" && !passwordSolved && !isSmallScreen()) passwordInput.focus();
  }, 1100);
}

function checkPassword() {
  if (passwordSolved) return;
  const typed = passwordInput.value.replace(/\D/g, "");
  passwordMessage.classList.remove("good");

  if (typed === "") {
    passwordMessage.textContent = "Type the secret password first 🥺";
    shakePasswordCard();
    return;
  }

  if (typed === CONFIG.password) {
    passwordSolved = true;
    passwordInput.disabled = true;
    passwordButton.disabled = true;
    passwordMessage.classList.add("good");
    passwordMessage.textContent = "Yesss! You remembered 💜";
    passwordLock.textContent = "🔓";
    passwordLock.classList.add("unlocked");
    const box = passwordCard.getBoundingClientRect();
    burstConfetti(box.left + box.width / 2, box.top + box.height / 3, 110, 1.1);
    window.setTimeout(() => burstConfetti(window.innerWidth * 0.2, window.innerHeight * 0.6, 60), 350);
    window.setTimeout(() => burstConfetti(window.innerWidth * 0.8, window.innerHeight * 0.6, 60), 600);
    window.setTimeout(() => goTo("birthday"), 2000);
  } else {
    wrongAttempts += 1;
    passwordMessage.textContent = WRONG_PASSWORD_MESSAGES[(wrongAttempts - 1) % WRONG_PASSWORD_MESSAGES.length];
    shakePasswordCard();
    passwordInput.select();
  }
}

function shakePasswordCard() {
  passwordCard.classList.remove("shake");
  void passwordCard.offsetWidth; // restarts the animation
  passwordCard.classList.add("shake");
}

passwordButton.addEventListener("click", checkPassword);
passwordInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") checkPassword();
});
$("#pwToggle").addEventListener("click", () => {
  passwordInput.type = passwordInput.type === "password" ? "text" : "password";
  passwordInput.focus();
});


/* =====================================================================
   PART 7 - BIRTHDAY GREETING
   ===================================================================== */

const BALLOON_COLORS = ["#ff5fa2", "#b57bff", "#ffd166", "#7fd8ff", "#ff8fab", "#9b6bff", "#ffb38a"];

function enterBirthdayScreen() {
  const balloonLayer = $("#balloons");
  balloonLayer.textContent = "";
  const balloonCount = isSmallScreen() ? 7 : 11;
  for (let i = 0; i < balloonCount; i += 1) {
    const balloon = document.createElement("span");
    balloon.className = "balloon";
    balloon.style.setProperty("--x", randomBetween(2, 90).toFixed(1) + "%");
    balloon.style.setProperty("--w", randomBetween(52, 92).toFixed(0) + "px");
    balloon.style.setProperty("--c", BALLOON_COLORS[i % BALLOON_COLORS.length]);
    balloon.style.setProperty("--dur", randomBetween(9, 14).toFixed(1) + "s");
    balloon.style.setProperty("--delay", (0.4 + i * 0.45).toFixed(2) + "s");
    balloon.style.setProperty("--sway", randomBetween(-50, 50).toFixed(0) + "px");
    balloonLayer.appendChild(balloon);
  }
  window.setTimeout(() => burstConfetti(window.innerWidth * 0.5, window.innerHeight * 0.45, 130, 1.2), 600);
  window.setTimeout(() => burstConfetti(window.innerWidth * 0.15, window.innerHeight * 0.55, 80), 1500);
  window.setTimeout(() => burstConfetti(window.innerWidth * 0.85, window.innerHeight * 0.55, 80), 1900);
  window.setTimeout(() => rainConfetti(6000), 2400);
}

$("#toScrapbookBtn").addEventListener("click", () => goTo("scrapbook"));


/* =====================================================================
   PART 8 - SCRAPBOOK (PAGE TURNING)

   The book is made of 6 "leaves" (a leaf is one sheet of paper with a front and a back).
     leaf 0: front = cover,    back = dedication page
     leaf 1: front = photo 1,  back = photo 2
     leaf 2: front = photo 3,  back = photo 4
     leaf 3: front = photo 5,  back = photo 6
     leaf 4: front = photo 7,  back = photo 8
     leaf 5: front = photo 9,  back = photo 10
   After the last leaf is turned you see the final "That's us, so far" page.
   ===================================================================== */

const LEAF_COUNT = 6;
const FLIP_MS = 1150;
const PHOTO_TILTS = [-2.4, 1.8, -1.2, 2.3, -1.8, 1.4, -2.2, 2, -1.4, 1.7];
const PAGE_STICKERS = [
  ["🌸", "✨", "🍓", "💜"], ["🦋", "💗", "🌷", "⭐"], ["🎀", "✨", "🌼", "💜"], ["🍒", "💖", "🌸", "✨"],
  ["🌷", "💜", "⭐", "🦋"], ["💗", "🌼", "✨", "🎀"], ["🍓", "🌸", "💜", "✨"], ["🦋", "⭐", "💖", "🌷"],
  ["🎀", "💜", "🌼", "✨"], ["🌸", "💗", "🍒", "⭐"],
];

const book = {
  element: $("#book"),
  wrap: $("#bookWrap"),
  leavesContainer: $("#leaves"),
  leaves: [],
  turnedCount: 0,
  busy: false,
  reachedEnd: false,
  built: false,
};
const prevPageButton = $("#prevPage");
const nextPageButton = $("#nextPage");
const closeBookButton = $("#closeBookBtn");
const toCakeButton = $("#toCakeBtn");

function loadPhotoIntoFrame(frame, fileName, altText) {
  const picture = new Image();
  picture.className = "photo-img";
  picture.alt = altText;
  picture.decoding = "async";
  const hasEnding = /\.(jpe?g|png|webp|gif|avif)$/i.test(fileName);
  let attempt = 0;
  picture.onload = () => {
    frame.classList.add("has-photo");
    frame.appendChild(picture);
  };
  picture.onerror = () => {
    attempt += 1;
    if (!hasEnding && attempt < PHOTO_EXTENSIONS.length) {
      picture.src = fileName + "." + PHOTO_EXTENSIONS[attempt];
    }
  };
  picture.src = hasEnding ? fileName : fileName + "." + PHOTO_EXTENSIONS[0];
}

function createPhotoFace(photoIndex, faceClass) {
  const photo = SCRAPBOOK_PHOTOS[photoIndex];
  const number = photoIndex + 1;
  const stickers = PAGE_STICKERS[photoIndex];
  const face = document.createElement("div");
  face.className = "face " + faceClass + " paper";
  face.innerHTML =
    '<div class="page">' +
      '<span class="sticker s1">' + stickers[0] + "</span>" +
      '<span class="sticker s2">' + stickers[1] + "</span>" +
      '<span class="sticker s3">' + stickers[2] + "</span>" +
      '<span class="sticker s4">' + stickers[3] + "</span>" +
      '<div class="polaroid" style="--tilt:' + PHOTO_TILTS[photoIndex] + 'deg">' +
        '<span class="tape"></span>' +
        '<div class="photo-frame" id="photoSlot' + number + '" data-photo-number="' + number + '">' +
          '<div class="photo-placeholder"><span class="ph-heart">💜</span><strong>Photo ' + number + "</strong><small></small></div>" +
        "</div>" +
        '<p class="caption"></p>' +
      "</div>" +
      '<span class="page-num">' + number + "</span>" +
    "</div>";
  $(".caption", face).textContent = photo.caption;
  $("small", face).textContent = photo.file.match(/\.[a-z0-9]+$/i) ? photo.file : photo.file + ".jpg";
  loadPhotoIntoFrame($(".photo-frame", face), photo.file, photo.caption);
  return face;
}

function createCoverFace() {
  const face = document.createElement("div");
  face.className = "face face-front cover";
  face.innerHTML =
    '<span class="cover-stitch"></span>' +
    '<div class="cover-frame">' +
      '<span class="cover-heart">💜</span>' +
      '<span class="cover-title">Our Little Scrapbook</span>' +
      '<span class="cover-small">FOREVER &amp; ALWAYS</span>' +
    "</div>";
  return face;
}

function createDedicationFace() {
  const face = document.createElement("div");
  face.className = "face face-back paper";
  face.innerHTML =
    '<div class="page dedication">' +
      '<span class="sticker s1">🌸</span><span class="sticker s2">✨</span>' +
      '<span class="sticker s3">🦋</span><span class="sticker s4">💗</span>' +
      '<p class="script big">For you, my love</p>' +
      "<p>Every page is a little piece of us</p>" +
    "</div>";
  return face;
}

function setLeafRestingLayer(leaf, index, isTurned) {
  leaf.style.zIndex = String(isTurned ? index + 1 : LEAF_COUNT - index + 1);
}

function buildBook() {
  if (book.built) return;
  for (let index = 0; index < LEAF_COUNT; index += 1) {
    const leaf = document.createElement("div");
    leaf.className = "leaf";
    leaf.dataset.index = String(index);
    if (index === 0) {
      leaf.appendChild(createCoverFace());
      leaf.appendChild(createDedicationFace());
    } else {
      leaf.appendChild(createPhotoFace(index * 2 - 2, "face-front"));
      leaf.appendChild(createPhotoFace(index * 2 - 1, "face-back"));
    }
    setLeafRestingLayer(leaf, index, false);
    book.leavesContainer.appendChild(leaf);
    book.leaves.push(leaf);
  }
  book.built = true;
  updateBookInterface();
}

function turnLeaf(leaf, index, toLeft) {
  leaf.style.zIndex = "100"; // the turning page must be on top of everything
  leaf.classList.add("turning");
  leaf.classList.toggle("flipped", toLeft);
  window.setTimeout(() => {
    leaf.classList.remove("turning");
    setLeafRestingLayer(leaf, index, toLeft);
  }, FLIP_MS);
}

function nextPage() {
  if (book.busy || book.turnedCount >= LEAF_COUNT) return;
  book.busy = true;
  const index = book.turnedCount;
  turnLeaf(book.leaves[index], index, true);
  book.turnedCount += 1;
  if (book.turnedCount === LEAF_COUNT) book.reachedEnd = true;
  updateBookInterface();
  window.setTimeout(() => { book.busy = false; }, FLIP_MS * 0.75);
}

function previousPage() {
  if (book.busy || book.turnedCount <= 0) return;
  book.busy = true;
  book.turnedCount -= 1;
  const index = book.turnedCount;
  turnLeaf(book.leaves[index], index, false);
  updateBookInterface();
  window.setTimeout(() => { book.busy = false; }, FLIP_MS * 0.75);
}

async function closeBook() {
  if (book.busy || book.turnedCount === 0) return;
  book.busy = true;
  while (book.turnedCount > 0) {
    book.turnedCount -= 1;
    turnLeaf(book.leaves[book.turnedCount], book.turnedCount, false);
    updateBookInterface();
    await wait(230);
  }
  await wait(FLIP_MS * 0.8);
  book.busy = false;
}

function updateBookInterface() {
  const turned = book.turnedCount;
  book.element.classList.toggle("is-open", turned > 0);
  prevPageButton.disabled = turned === 0;
  nextPageButton.disabled = turned === LEAF_COUNT;
  closeBookButton.hidden = turned === 0;
  toCakeButton.hidden = !book.reachedEnd;
  $("#pageInfo").textContent = turned === 0 ? "Closed" : "💜".repeat(turned) + "🤍".repeat(LEAF_COUNT - turned);

  let hint = "Tap the cover to open it ✨";
  if (turned > 0 && turned < LEAF_COUNT) hint = "Tap the right page, swipe, or use the arrows to turn the page";
  if (turned === LEAF_COUNT) hint = "That was every page 💜";
  $("#bookHint").textContent = hint;
}

function enterScrapbookScreen() {
  buildBook();
}

prevPageButton.addEventListener("click", previousPage);
nextPageButton.addEventListener("click", nextPage);
closeBookButton.addEventListener("click", closeBook);
$("#closeBookInPage").addEventListener("click", closeBook);
toCakeButton.addEventListener("click", () => goTo("cake"));

/* Tap the right half of the book to go forward, the left half to go back. */
let swipeJustHappened = false;
book.wrap.addEventListener("click", (event) => {
  if (event.target.closest("button")) return;
  if (swipeJustHappened) return;
  const box = book.wrap.getBoundingClientRect();
  const tappedRightSide = event.clientX - box.left > box.width / 2;
  if (book.turnedCount === 0 || tappedRightSide) nextPage();
  else previousPage();
});

let swipeStartX = 0;
let swipeStartY = 0;
book.wrap.addEventListener("touchstart", (event) => {
  swipeStartX = event.changedTouches[0].clientX;
  swipeStartY = event.changedTouches[0].clientY;
}, { passive: true });
book.wrap.addEventListener("touchend", (event) => {
  const deltaX = event.changedTouches[0].clientX - swipeStartX;
  const deltaY = event.changedTouches[0].clientY - swipeStartY;
  if (Math.abs(deltaX) > 45 && Math.abs(deltaX) > Math.abs(deltaY) * 1.3) {
    swipeJustHappened = true;
    window.setTimeout(() => { swipeJustHappened = false; }, 450);
    if (deltaX < 0) nextPage(); else previousPage();
  }
}, { passive: true });

document.addEventListener("keydown", (event) => {
  if (currentScreen !== "scrapbook") return;
  if (event.key === "ArrowRight") nextPage();
  if (event.key === "ArrowLeft") previousPage();
});


/* =====================================================================
   PART 9 - CAKE (CANDLES, BLOWING, CUTTING)
   ===================================================================== */

const cakeArea = $("#cakeArea");
const cakeSvg = $("#cakeSvg");
const cakeMessage = $("#cakeMessage");
const micButton = $("#micBtn2");
const blowButton = $("#blowBtn");
const toLetterButton = $("#toLetterBtn");
const blowMeter = $("#blowMeter");
const blowFill = $("#blowFill");
const SVG_NAMESPACE = "http://www.w3.org/2000/svg";

const cake = {
  state: "lit",          // lit -> out -> cut
  listening: false,
  stream: null,
  audioContext: null,
  analyser: null,
  samples: null,
  frameId: 0,
  baseline: 0,
  baselineCount: 0,
  progress: 0,
  startedAt: 0,
  lastTick: 0,
  decorated: false,
};

function setCakeMessage(text) {
  cakeMessage.textContent = text;
}

/* Draws the icing drips and little pearls on the cake. */
function buildDripPath(centerX, centerY, radiusX, radiusY, count, minDepth, maxDepth) {
  const points = [];
  for (let i = 0; i <= count; i += 1) {
    const angle = Math.PI - (Math.PI * i) / count;
    points.push({ x: centerX + radiusX * Math.cos(angle), y: centerY + radiusY * Math.sin(angle) });
  }
  let path = "M " + points[0].x.toFixed(1) + " " + points[0].y.toFixed(1);
  for (let i = 0; i < count; i += 1) {
    const start = points[i];
    const end = points[i + 1];
    const depth = minDepth + (((i * 37) % 7) / 6) * (maxDepth - minDepth);
    path += " C " + start.x.toFixed(1) + " " + (start.y + depth * 1.25).toFixed(1) +
            ", " + end.x.toFixed(1) + " " + (end.y + depth * 1.25).toFixed(1) +
            ", " + end.x.toFixed(1) + " " + end.y.toFixed(1);
  }
  path += " A " + radiusX + " " + radiusY + " 0 0 1 " + points[0].x.toFixed(1) + " " + points[0].y.toFixed(1) + " Z";
  return path;
}

function addPearls(group, centerX, centerY, radiusX, radiusY, count, pearlRadius) {
  for (let i = 0; i <= count; i += 1) {
    const angle = Math.PI - (Math.PI * i) / count;
    const pearl = document.createElementNS(SVG_NAMESPACE, "circle");
    pearl.setAttribute("cx", (centerX + radiusX * Math.cos(angle)).toFixed(1));
    pearl.setAttribute("cy", (centerY + radiusY * Math.sin(angle)).toFixed(1));
    pearl.setAttribute("r", String(pearlRadius));
    pearl.setAttribute("fill", "#fff8fc");
    pearl.setAttribute("stroke", "#e59bbd");
    pearl.setAttribute("stroke-width", "0.8");
    group.appendChild(pearl);
  }
}

function decorateCake() {
  if (cake.decorated) return;
  $("#drip1").setAttribute("d", buildDripPath(200, 290, 150, 34, 14, 10, 22));
  $("#drip2").setAttribute("d", buildDripPath(200, 230, 105, 25, 10, 8, 17));
  addPearls($("#pearls1"), 200, 350, 150, 34, 20, 5.5);
  addPearls($("#pearls2"), 200, 290, 105, 25, 14, 4.2);
  cake.decorated = true;
}

function enterCakeScreen() {
  decorateCake();
}

/* Makes the flames lean away, like they are being blown on (angle in degrees). */
function leanFlames(degrees) {
  $$(".flame-lean", cakeSvg).forEach((flame) => flame.style.setProperty("--lean", degrees.toFixed(1) + "deg"));
}

function spawnSmoke() {
  const layer = $("#smokeLayer");
  const areaBox = cakeArea.getBoundingClientRect();
  ["#flame2", "#flame3"].forEach((selector) => {
    const flameBox = $(selector + " .flame-inner", cakeSvg).getBoundingClientRect();
    const x = flameBox.left + flameBox.width / 2 - areaBox.left;
    const y = flameBox.top + flameBox.height / 2 - areaBox.top;
    for (let i = 0; i < 7; i += 1) {
      const puff = document.createElement("span");
      puff.className = "smoke";
      puff.style.left = x + randomBetween(-6, 6) + "px";
      puff.style.top = y + "px";
      puff.style.setProperty("--dx", randomBetween(-28, 28).toFixed(0) + "px");
      puff.style.setProperty("--dy", (-randomBetween(70, 140)).toFixed(0) + "px");
      puff.style.setProperty("--s", randomBetween(1.6, 3).toFixed(2));
      puff.style.setProperty("--delay", (i * 0.14).toFixed(2) + "s");
      layer.appendChild(puff);
      window.setTimeout(() => puff.remove(), 3800);
    }
  });
}

function restoreMusicAfterListening() {
  if (!backgroundMusic.paused) fadeAudio(backgroundMusic, CONFIG.musicVolume, 700);
}

function stopListening() {
  cake.listening = false;
  window.cancelAnimationFrame(cake.frameId);
  if (cake.stream) {
    cake.stream.getTracks().forEach((track) => track.stop());
    cake.stream = null;
  }
  if (cake.audioContext) {
    cake.audioContext.close().catch(() => {});
    cake.audioContext = null;
  }
  blowMeter.hidden = true;
  blowFill.style.width = "0%";
  micButton.textContent = "🎤 Blow with your breath";
  micButton.disabled = false;
  leanFlames(0);
  restoreMusicAfterListening();
}

async function startListening() {
  if (cake.state !== "lit") return;
  if (cake.listening) {
    stopListening();
    setCakeMessage("No problem! Tap the button to blow out the candles 💨");
    return;
  }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    setCakeMessage("This browser can't use the microphone here, so please tap “Blow out the candles” 💨");
    return;
  }

  micButton.disabled = true;
  setCakeMessage("Please allow the microphone, then blow gently towards it 🎤");
  try {
    cake.stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    cake.audioContext = new AudioContextClass();
    if (cake.audioContext.state === "suspended") await cake.audioContext.resume();
    const source = cake.audioContext.createMediaStreamSource(cake.stream);
    cake.analyser = cake.audioContext.createAnalyser();
    cake.analyser.fftSize = 1024;
    cake.samples = new Uint8Array(cake.analyser.fftSize);
    source.connect(cake.analyser);
  } catch (error) {
    stopListening();
    setCakeMessage("No worries! The microphone isn't available, so tap “Blow out the candles” instead 💨");
    return;
  }

  if (cake.state !== "lit") { stopListening(); return; }

  cake.listening = true;
  cake.baseline = 0;
  cake.baselineCount = 0;
  cake.progress = 0;
  cake.startedAt = performance.now();
  cake.lastTick = cake.startedAt;
  micButton.disabled = false;
  micButton.textContent = "⏹ Stop listening";
  blowMeter.hidden = false;
  setCakeMessage("Listening... take a deep breath and blow! 💨");
  if (!backgroundMusic.paused) fadeAudio(backgroundMusic, CONFIG.musicVolumeWhileListening, 500);
  cake.frameId = window.requestAnimationFrame(listenForBlow);
}

function listenForBlow(now) {
  if (!cake.listening) return;
  cake.analyser.getByteTimeDomainData(cake.samples);
  let sumOfSquares = 0;
  for (let i = 0; i < cake.samples.length; i += 1) {
    const centred = (cake.samples[i] - 128) / 128;
    sumOfSquares += centred * centred;
  }
  const loudness = Math.sqrt(sumOfSquares / cake.samples.length);
  const elapsed = now - cake.lastTick;
  cake.lastTick = now;

  // For the first moment, just learn how noisy the room is.
  if (now - cake.startedAt < 800) {
    cake.baseline += loudness;
    cake.baselineCount += 1;
  } else {
    const roomNoise = cake.baselineCount ? cake.baseline / cake.baselineCount : 0;
    const threshold = Math.max(0.06, roomNoise * 2.8 + 0.03);
    if (loudness > threshold) cake.progress += elapsed / 550;
    else cake.progress -= elapsed / 1000;
    cake.progress = clamp(cake.progress, 0, 1);
  }

  blowFill.style.width = (cake.progress * 100).toFixed(0) + "%";
  leanFlames(cake.progress * 28);

  if (cake.progress >= 1) { blowOutCandles(); return; }
  if (now - cake.startedAt > 45000) {
    stopListening();
    setCakeMessage("I couldn't hear a big enough breath. Try again, or tap “Blow out the candles” 💨");
    return;
  }
  cake.frameId = window.requestAnimationFrame(listenForBlow);
}

function blowOutCandles() {
  if (cake.state !== "lit") return;
  cake.state = "out";
  if (cake.listening) stopListening();
  spawnSmoke();
  cakeArea.classList.add("is-out");
  $$(".candle", cakeSvg).forEach((candle) => candle.classList.add("is-out"));
  leanFlames(0);
  micButton.hidden = true;
  blowButton.hidden = true;
  blowMeter.hidden = true;
  setCakeMessage("Wish made! ✨ I hope it comes true");
  window.setTimeout(cutCake, 3600);
}

blowButton.addEventListener("click", () => {
  if (cake.state !== "lit") return;
  blowButton.disabled = true;
  leanFlames(26);
  window.setTimeout(blowOutCandles, 650);
});
micButton.addEventListener("click", startListening);

async function cutCake() {
  if (cake.state !== "out") return;
  cake.state = "cut";
  setCakeMessage("Now let's cut the cake! 🔪");

  // Two copies of the cake, each showing one half
  const leftHalf = cakeSvg.cloneNode(true);
  const rightHalf = cakeSvg.cloneNode(true);
  [leftHalf, rightHalf].forEach((copy) => {
    copy.removeAttribute("id");
    copy.setAttribute("aria-hidden", "true");
    copy.classList.add("cake-half");
    cakeArea.appendChild(copy);
  });
  leftHalf.classList.add("half-left");
  rightHalf.classList.add("half-right");
  cakeSvg.style.visibility = "hidden";

  await wait(500);
  $("#knife").classList.add("cutting");
  await wait(1250);
  cakeArea.classList.add("is-cut");
  const box = cakeArea.getBoundingClientRect();
  burstConfetti(box.left + box.width / 2, box.top + box.height * 0.5, 120, 1.1);
  await wait(1200);
  burstConfetti(window.innerWidth * 0.2, window.innerHeight * 0.5, 70);
  burstConfetti(window.innerWidth * 0.8, window.innerHeight * 0.5, 70);
  $("#cakeTitle").textContent = "Happy birthday, my baby!";
  setCakeMessage("Cake for the birthday boy 🎂💜 and a little something more...");
  toLetterButton.hidden = false;
}

toLetterButton.addEventListener("click", () => goTo("letter"));


/* =====================================================================
   PART 10 - LETTER
   ===================================================================== */

const envelope = $("#envelope");
const envelopeStage = $("#envelopeStage");
const paperStage = $("#paperStage");
const toFinalButton = $("#toFinalBtn");
let envelopeOpened = false;

function enterLetterScreen() {
  /* nothing to prepare, the envelope waits for a tap */
}

function openEnvelope() {
  if (envelopeOpened) return;
  envelopeOpened = true;
  envelope.classList.add("open");
  $("#envHint").textContent = "Dear you...";
  $("#envTap").style.visibility = "hidden";
  window.setTimeout(() => envelope.classList.add("flap-back"), 450);
  window.setTimeout(showLetterPaper, 2800);
}

function showLetterPaper() {
  envelopeStage.classList.add("leaving");
  window.setTimeout(() => {
    envelopeStage.hidden = true;
    paperStage.hidden = false;
    paperStage.classList.add("unfold");
    watchLetterParagraphs();
    $("#paper").focus({ preventScroll: true });
  }, 800);
}

/* Each paragraph fades in as it is scrolled into view. */
function watchLetterParagraphs() {
  const paper = $("#paper");
  const paragraphs = $$(".reveal", paper);
  const showParagraph = (paragraph) => {
    paragraph.classList.add("shown");
    if (paragraph.id === "letterSignoff") {
      $("#scrollHint").hidden = true;
      window.setTimeout(() => { toFinalButton.hidden = false; }, 900);
    }
  };
  if (!("IntersectionObserver" in window)) {
    paragraphs.forEach(showParagraph);
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        showParagraph(entry.target);
        observer.unobserve(entry.target);
      }
    });
  }, { root: paper, threshold: 0.3 });
  paragraphs.forEach((paragraph) => observer.observe(paragraph));
}

envelope.addEventListener("click", openEnvelope);
envelope.addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === " ") { event.preventDefault(); openEnvelope(); }
});
toFinalButton.addEventListener("click", () => goTo("transition"));


/* =====================================================================
   PART 11 - SONG INTRODUCTION
   ===================================================================== */

let finalSongStarted = false;

function enterTransitionScreen() {
  const intro = $("#finalIntro");
  if (!intro.dataset.split) {
    const words = intro.textContent.trim().split(" ");
    intro.textContent = "";
    intro.setAttribute("aria-label", words.join(" "));
    words.forEach((word, index) => {
      const wordSpan = document.createElement("span");
      wordSpan.className = "fw";
      wordSpan.setAttribute("aria-hidden", "true");
      wordSpan.style.setProperty("--i", String(index));
      wordSpan.textContent = word;
      intro.appendChild(wordSpan);
      if (index < words.length - 1) intro.appendChild(document.createTextNode(" "));
    });
    intro.dataset.split = "1";
  }
}

$("#playSongBtn").addEventListener("click", () => {
  if (finalSongStarted) return;
  finalSongStarted = true;
  // The background music slowly fades away while the song fades in
  fadeAudio(backgroundMusic, 0, 2600, () => backgroundMusic.pause());
  goTo("lyrics");
  playSong(true);
});


/* =====================================================================
   PART 12 - LYRIC VIDEO + LYRIC TIMING HELPER
   ===================================================================== */

const songVideo = $("#finalVideo");
const lyricsScreen = $("#screen-lyrics");
const lyricWindow = $("#lyricWindow");
const lyricPlayButton = $("#lyricPlay");
const lyricErrorBox = $("#lyricError");
let currentLyricIndex = -1;
let lyricLoopStarted = false;

function showLyricError(message) {
  lyricErrorBox.textContent = message;
  lyricErrorBox.hidden = false;
}

function playSong(fadeIn) {
  lyricErrorBox.hidden = true;
  $("#finale").hidden = true;
  if (fadeIn) {
    try { songVideo.volume = 0; } catch (error) { /* ignored on some phones */ }
  }
  const attempt = songVideo.play();
  if (attempt && attempt.then) {
    attempt.then(() => {
      if (fadeIn) fadeAudio(songVideo, 1, 2400);
    }).catch(() => {
      showLyricError("The song could not start. Check that Ye_Tune_Kya_kiya.mp4 is inside the media folder, then tap the play button.");
      updateLyricPlayButton();
    });
  }
  startLyricLoop();
}

function updateLyricPlayButton() {
  lyricPlayButton.textContent = songVideo.paused ? "▶" : "❚❚";
}

function createLyricLine(text) {
  const line = document.createElement("div");
  line.className = "lyric-text";
  const words = text.split(" ");
  words.forEach((word, index) => {
    const wordSpan = document.createElement("span");
    wordSpan.className = "lw";
    wordSpan.style.setProperty("--i", String(index));
    wordSpan.textContent = word + (index < words.length - 1 ? " " : "");
    line.appendChild(wordSpan);
  });
  return line;
}

function showLyric(index) {
  $$(".lyric-text:not(.out)", lyricWindow).forEach((oldLine) => {
    oldLine.classList.add("out");
    window.setTimeout(() => oldLine.remove(), 700);
  });
  if (index < 0) return;
  lyricWindow.appendChild(createLyricLine(LYRICS[index].text));
}

function findLyricIndexAt(seconds) {
  let found = -1;
  for (let i = 0; i < LYRICS.length; i += 1) {
    if (seconds >= LYRICS[i].time) found = i;
    else break;
  }
  if (found >= 0 && typeof LYRICS[found].end === "number" && seconds >= LYRICS[found].end) return -1;
  return found;
}

function lyricTick() {
  const seconds = songVideo.currentTime;
  const index = findLyricIndexAt(seconds);
  if (index !== currentLyricIndex) {
    currentLyricIndex = index;
    showLyric(index);
  }
  const duration = songVideo.duration;
  if (duration && isFinite(duration)) {
    $("#lyricProgress").style.width = ((seconds / duration) * 100).toFixed(2) + "%";
  }
  window.requestAnimationFrame(lyricTick);
}

function startLyricLoop() {
  if (lyricLoopStarted) return;
  lyricLoopStarted = true;
  window.requestAnimationFrame(lyricTick);
}

songVideo.addEventListener("loadedmetadata", () => {
  // If you ever swap in a file with real pictures, they show up softly blurred behind the words.
  if (songVideo.videoWidth > 0) lyricsScreen.classList.add("has-video");
});
songVideo.addEventListener("play", updateLyricPlayButton);
songVideo.addEventListener("pause", updateLyricPlayButton);
songVideo.addEventListener("error", () => {
  showLyricError("The song file was not found. Put Ye_Tune_Kya_kiya.mp4 inside the media folder and reload the page.");
});
songVideo.addEventListener("ended", () => {
  if (document.body.classList.contains("sync-mode")) return;
  $("#finale").hidden = false;
  burstConfetti(window.innerWidth / 2, window.innerHeight * 0.4, 100, 1);
  rainConfetti(4000);
});

lyricPlayButton.addEventListener("click", () => {
  if (songVideo.paused) {
    const attempt = songVideo.play();
    if (attempt && attempt.catch) attempt.catch(() => showLyricError("The song could not start. Is Ye_Tune_Kya_kiya.mp4 inside the media folder?"));
  } else {
    songVideo.pause();
  }
});
$("#lyricRestart").addEventListener("click", () => {
  songVideo.currentTime = 0;
  currentLyricIndex = -2;
  playSong(false);
});
$("#finaleReplay").addEventListener("click", () => {
  songVideo.currentTime = 0;
  currentLyricIndex = -2;
  playSong(false);
});

/* ---------------------------------------------------------------------
   LYRIC TIMING HELPER  (open index.html#sync)
   Lets you press a key at the exact moment each line starts, then
   gives you ready-to-paste code for the LYRICS list.
   --------------------------------------------------------------------- */
const sync = { enabled: false, nextIndex: 0, backupTimes: [] };

function formatSeconds(value) {
  return (Math.round(value * 10) / 10).toFixed(1);
}

function buildLyricsCode() {
  const lines = LYRICS.map((line, index) => {
    const time = isFinite(line.time) ? line.time : sync.backupTimes[index];
    const end = typeof line.end === "number" ? "end: " + formatSeconds(line.end) + ", " : "";
    return "  { time: " + formatSeconds(time) + ", " + end + "text: " + JSON.stringify(line.text) + " },";
  });
  return "const LYRICS = [\n" + lines.join("\n") + "\n];";
}

function refreshSyncPanel() {
  const finished = sync.nextIndex >= LYRICS.length;
  $("#syncNext").textContent = finished ? "All lines marked. Press Copy code (or Preview)." : (sync.nextIndex + 1) + "/" + LYRICS.length + ": " + LYRICS[sync.nextIndex].text;
  $("#syncOutput").value = buildLyricsCode();
}

function startSyncMode() {
  sync.enabled = true;
  sync.nextIndex = 0;
  sync.backupTimes = LYRICS.map((line) => line.time);
  LYRICS.forEach((line) => { line.time = Infinity; delete line.end; });
  document.body.classList.add("sync-mode");
  $("#syncPanel").hidden = false;
  refreshSyncPanel();
}

function syncMarkLine() {
  if (!sync.enabled || sync.nextIndex >= LYRICS.length) return;
  LYRICS[sync.nextIndex].time = Math.max(0, songVideo.currentTime - SYNC_REACTION_OFFSET);
  sync.nextIndex += 1;
  refreshSyncPanel();
}

function syncHideLine() {
  if (!sync.enabled || sync.nextIndex === 0) return;
  LYRICS[sync.nextIndex - 1].end = songVideo.currentTime;
  refreshSyncPanel();
}

function syncUndo() {
  if (!sync.enabled || sync.nextIndex === 0) return;
  sync.nextIndex -= 1;
  LYRICS[sync.nextIndex].time = Infinity;
  delete LYRICS[sync.nextIndex].end;
  refreshSyncPanel();
}

function syncPreview() {
  songVideo.currentTime = 0;
  currentLyricIndex = -2;
  LYRICS.forEach((line, index) => { if (!isFinite(line.time)) line.time = sync.backupTimes[index]; });
  playSong(false);
}

async function syncCopyCode() {
  const code = buildLyricsCode();
  const output = $("#syncOutput");
  output.value = code;
  try {
    await navigator.clipboard.writeText(code);
    showToast("Copied! Now paste it over the LYRICS list in script.js 💜");
  } catch (error) {
    output.select();
    try { document.execCommand("copy"); showToast("Copied! Now paste it over the LYRICS list in script.js 💜"); }
    catch (copyError) { showToast("Select the text in the box and copy it by hand 💜"); }
  }
}

$("#syncPlay").addEventListener("click", () => {
  if (songVideo.paused) playSong(false); else songVideo.pause();
});
$("#syncMark").addEventListener("click", syncMarkLine);
$("#syncGap").addEventListener("click", syncHideLine);
$("#syncUndo").addEventListener("click", syncUndo);
$("#syncPreview").addEventListener("click", syncPreview);
$("#syncCopy").addEventListener("click", syncCopyCode);

document.addEventListener("keydown", (event) => {
  if (!sync.enabled) return;
  if (event.code === "Space") {
    event.preventDefault();
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    syncMarkLine();
  } else if (event.key === "g" || event.key === "G") {
    syncHideLine();
  }
});
document.addEventListener("keyup", (event) => {
  if (sync.enabled && event.code === "Space") event.preventDefault();
});


/* =====================================================================
   PART 13 - START-UP
   ===================================================================== */

function startWebsite() {
  fillStars();
  resizeConfettiCanvas();
  splitIntoLetters($("#bdayLine1"));
  splitIntoLetters($("#bdayLine2"));
  $$("[data-letters]").forEach(splitIntoLetters);
  updateMusicButton();
  updateLyricPlayButton();
  window.setInterval(spawnFloater, 650);
  window.addEventListener("resize", resizeConfettiCanvas);

  if (!LYRICS_ARE_SYNCED && window.console) {
    console.info("Lyric times are still ESTIMATES. Open index.html#sync to set the real times.");
  }

  const requested = window.location.hash.replace("#", "").toLowerCase();
  if (CONFIG.enableTestingShortcuts && requested) {
    if (requested === "sync") {
      goTo("lyrics");
      startSyncMode();
      return;
    }
    const target = requested === "final" ? "transition" : requested;
    if (screens[target]) {
      goTo(target);
      return;
    }
  }
  goTo("intro0");
}

startWebsite();