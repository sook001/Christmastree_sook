import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

const canvas = document.querySelector("#tree-canvas");
const loading = document.querySelector("#loading");
const toast = document.querySelector("#toast");
const giftCount = document.querySelector("#gift-count");
const giftMessage = document.querySelector("#gift-message");
const giftProgress = document.querySelector("#gift-progress");
const giftList = document.querySelector("#gift-list");
const gamePanel = document.querySelector("#rhythm-panel");
const gameToggle = document.querySelector("#rhythm-toggle");
const gameLanes = document.querySelector("#game-lanes");
const gameBoard = document.querySelector("#game-board");
const gameStart = document.querySelector("#game-start");
const tempoSelect = document.querySelector("#song-tempo");
const songSelect = document.querySelector("#song-select");
const songTitle = document.querySelector("#song-title");
const songInfo = document.querySelector("#song-info");
const gameWidthToggle = document.querySelector("#game-width-toggle");
const gameScrim = document.querySelector("#game-scrim");
const gameStatus = document.querySelector("#game-status");
const gameJudgement = document.querySelector("#game-judgement");
const gameScore = document.querySelector("#game-score");
const gameCombo = document.querySelector("#game-combo");
const modeButtons = [...document.querySelectorAll(".mode-button")];
const soundToggle = document.querySelector("#sound-toggle");
const dragHint = document.querySelector("#drag-hint");

function repeatPattern(pattern, repetitions) {
  return Array.from({ length: repetitions }, () => pattern).flat();
}

const songs = {
  "we-wish": {
    title: "We Wish You a Merry Christmas",
    notes: ["G4", "C5", "C5", "D5", "C5", "B4", "A4", "A4", "A4", "D5", "D5", "E5", "D5", "C5", "B4", "G4", "G4", "E5", "E5", "F5", "E5", "D5", "C5", "A4", "G4", "G4", "A4", "D5", "B4", "C5"]
  },
  "jingle-bells": {
    title: "Jingle Bells",
    notes: repeatPattern([
      "E4", "E4", "E4", "E4", "E4", "E4", "E4", "G4", "C4", "D4", "E4",
      "F4", "F4", "F4", "F4", "F4", "E4", "E4", "E4", "E4", "E4", "D4", "D4", "E4", "D4", "G4",
      "E4", "E4", "E4", "E4", "E4", "E4", "E4", "G4", "C4", "D4", "E4"
    ], 5)
  },
  "deck-the-halls": {
    title: "Deck the Halls",
    notes: repeatPattern([
      "G4", "F4", "E4", "D4", "C4", "D4", "E4", "C4", "D4", "E4", "F4", "D4",
      "E4", "D4", "C4", "B4", "C4", "D4", "E4", "F4", "G4", "E4", "F4", "D4",
      "E4", "C4", "D4", "B4", "G4", "A4", "B4", "C5", "D5", "E5", "F5", "D5",
      "E5", "C5", "D5", "B4", "C5", "D5", "E5", "F5", "G4", "E5", "F5", "D5",
      "E5", "C5", "D5", "B4", "A4", "G4"
    ], 4)
  },
  "lao-duang-duean": {
    title: "ลาวดวงเดือน",
    notes: repeatPattern([
      "A4", "C5", "D5", "E5", "D5", "C5", "A4",
      "G4", "A4", "C5", "D5", "C5", "A4", "G4",
      "A4", "C5", "D5", "E5", "F5", "E5", "D5",
      "C5", "A4", "G4", "A4", "C5", "A4", "G4",
      "E4", "G4", "A4", "C5", "D5", "C5", "A4",
      "G4", "A4", "C5", "D5", "E5", "D5", "C5"
    ], 5)
  }
};
const noteOrder = ["C4", "D4", "E4", "F4", "G4", "A4", "B4", "C5", "D5", "E5", "F5"];
const noteFrequencies = new Map([
  ["C4", 261.63], ["D4", 293.66], ["E4", 329.63], ["F4", 349.23], ["G4", 392],
  ["A4", 440], ["B4", 493.88], ["C5", 523.25], ["D5", 587.33], ["E5", 659.25], ["F5", 698.46]
]);
const gameModes = {
  4: [{ code: "KeyD", label: "D" }, { code: "KeyF", label: "F" }, { code: "KeyJ", label: "J" }, { code: "KeyK", label: "K" }],
  5: [{ code: "KeyD", label: "D" }, { code: "KeyF", label: "F" }, { code: "Space", label: "SPACE" }, { code: "KeyJ", label: "J" }, { code: "KeyK", label: "K" }],
  7: [{ code: "KeyS", label: "S" }, { code: "KeyD", label: "D" }, { code: "KeyF", label: "F" }, { code: "Space", label: "SPC" }, { code: "KeyJ", label: "J" }, { code: "KeyK", label: "K" }, { code: "KeyL", label: "L" }]
};
const laneColors = ["#e8b85e", "#8dbcc9", "#d18b83", "#aa91c0", "#8fb9a2", "#d0b886", "#839fc7"];
const BASE_TRAVEL_TIME = 1800;
const BASE_BEAT_INTERVAL = 425;
const HIT_LINE_POSITION = .8;
const PERFECT_WINDOW = 55;
const GREAT_WINDOW = 110;
const GOOD_WINDOW = 175;
let currentMode = 4;
let currentTempo = Number(tempoSelect.value);
let currentSong = songs[songSelect.value];
let chartNotes = [];
let laneButtons = [];
let gameRunning = false;
let gameStartedAt = 0;
let gameFrame = 0;
let score = 0;
let combo = 0;
let misses = 0;
let muted = false;
let audioContext;
let toastTimer;
let hasInteracted = false;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2300);
}

function renderLanes() {
  gameLanes.replaceChildren();
  laneButtons = [];
  const lanes = gameModes[currentMode];
  gameLanes.style.setProperty("--lane-count", lanes.length);
  lanes.forEach((laneKey, index) => {
    const lane = document.createElement("div");
    lane.className = "game-lane";
    lane.dataset.lane = index;
    lane.style.setProperty("--note-color", laneColors[index]);

    const keyButton = document.createElement("button");
    keyButton.className = "lane-hit-key";
    keyButton.type = "button";
    keyButton.textContent = laneKey.label;
    keyButton.dataset.code = laneKey.code;
    keyButton.setAttribute("aria-label", `เลน ${index + 1} ปุ่ม ${laneKey.label}`);
    keyButton.addEventListener("pointerdown", (event) => event.preventDefault());
    keyButton.addEventListener("click", () => hitLane(index));
    lane.append(keyButton);
    gameLanes.append(lane);
    laneButtons.push(keyButton);
  });
}

function updateGameStats() {
  gameScore.textContent = String(score).padStart(6, "0");
  gameCombo.textContent = String(combo);
}

function updateSongInfo() {
  const duration = Math.ceil((
    BASE_TRAVEL_TIME / currentTempo +
    500 +
    (currentSong.notes.length - 1) * (BASE_BEAT_INTERVAL / currentTempo) +
    getJudgementWindows().good
  ) / 1000);
  const minutes = Math.floor(duration / 60);
  const seconds = duration % 60;
  songTitle.textContent = currentSong.title;
  songInfo.textContent = `ยาวประมาณ ${minutes}:${String(seconds).padStart(2, "0")} · ปรับความเร็วได้`;
}

function getJudgementWindows() {
  const beatWindow = (BASE_BEAT_INTERVAL / currentTempo) * .9;
  return {
    perfect: Math.min(PERFECT_WINDOW, beatWindow * .33),
    great: Math.min(GREAT_WINDOW, beatWindow * .66),
    good: Math.min(GOOD_WINDOW, beatWindow)
  };
}

function setJudgement(label, type = "") {
  gameJudgement.textContent = label;
  gameJudgement.className = `judgement ${type}`.trim();
}

function clearChart() {
  chartNotes.forEach((note) => note.element?.remove());
  chartNotes = [];
}

function buildChart() {
  const lanes = gameModes[currentMode];
  const notes = [];
  const travelTime = BASE_TRAVEL_TIME / currentTempo;
  currentSong.notes.forEach((pitch, index) => {
    const pitchIndex = noteOrder.indexOf(pitch);
    const lane = (pitchIndex * 2 + index * 3) % lanes.length;
    const time = travelTime + 500 + index * (BASE_BEAT_INTERVAL / currentTempo);
    notes.push({ pitch, lane, time, resolved: false, element: null });
    if (currentMode >= 5 && index % 7 === 4) {
      notes.push({ pitch, lane: (lane + Math.ceil(lanes.length / 2)) % lanes.length, time, resolved: false, element: null });
    }
    if (currentMode === 7 && index % 5 === 1) {
      notes.push({ pitch, lane: (lane + 3) % lanes.length, time, resolved: false, element: null });
    }
  });
  return notes.sort((a, b) => a.time - b.time || a.lane - b.lane);
}

function createChartNotes() {
  chartNotes = buildChart();
  for (const note of chartNotes) {
    const element = document.createElement("div");
    element.className = "game-note";
    element.setAttribute("aria-hidden", "true");
    element.style.setProperty("--note-color", laneColors[note.lane]);
    element.hidden = true;
    gameLanes.children[note.lane].append(element);
    note.element = element;
  }
}

function setMode(mode) {
  if (gameRunning || !gameModes[mode]) return;
  currentMode = mode;
  setModeButtons(currentMode);
  clearChart();
  renderLanes();
  gameStatus.textContent = `${currentMode}K · ${currentTempo}x · ${gameModes[currentMode].map((lane) => lane.label).join(" ")}`;
  setJudgement("READY");
}

function flashLane(laneIndex) {
  const button = laneButtons[laneIndex];
  if (!button) return;
  button.classList.add("pressed");
  window.setTimeout(() => button.classList.remove("pressed"), 180);
}

async function getAudioContext() {
  if (!("AudioContext" in window) && !("webkitAudioContext" in window)) {
    showToast("เบราว์เซอร์นี้ยังไม่รองรับเสียง");
    return null;
  }
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  audioContext ??= new AudioContextClass();
  if (audioContext.state === "suspended") await audioContext.resume();
  return audioContext;
}

async function playTone(note, duration = .24) {
  if (muted) return;
  const context = await getAudioContext();
  if (!context) return;
  const frequency = noteFrequencies.get(note);
  if (!frequency) return;
  const oscillator = context.createOscillator();
  const volume = context.createGain();
  oscillator.type = "sine";
  oscillator.frequency.value = frequency;
  volume.gain.setValueAtTime(.0001, context.currentTime);
  volume.gain.exponentialRampToValueAtTime(.18, context.currentTime + .025);
  volume.gain.exponentialRampToValueAtTime(.0001, context.currentTime + duration);
  oscillator.connect(volume);
  volume.connect(context.destination);
  oscillator.start();
  oscillator.stop(context.currentTime + duration + .02);
}

function hitLane(laneIndex) {
  flashLane(laneIndex);
  if (!gameRunning) return;
  const elapsed = performance.now() - gameStartedAt;
  let closest = null;
  for (const note of chartNotes) {
    if (note.resolved || note.lane !== laneIndex) continue;
    if (!closest || Math.abs(note.time - elapsed) < Math.abs(closest.time - elapsed)) closest = note;
  }
  if (!closest) {
    setJudgement("EMPTY");
    return;
  }
  const offset = Math.abs(closest.time - elapsed);
  const windows = getJudgementWindows();
  if (offset > windows.good) {
    setJudgement(closest.time > elapsed ? "EARLY" : "LATE");
    return;
  }

  closest.resolved = true;
  closest.element.remove();
  if (offset <= windows.perfect) {
    score += 1000;
    combo += 1;
    setJudgement("PERFECT");
  } else if (offset <= windows.great) {
    score += 700;
    combo += 1;
    setJudgement("GREAT", "great");
  } else {
    score += 400;
    combo += 1;
    setJudgement("GOOD", "good");
  }
  gameStatus.textContent = `${closest.pitch} · เลน ${laneIndex + 1}`;
  updateGameStats();
  playTone(closest.pitch, Math.min(.24, (BASE_BEAT_INTERVAL / currentTempo / 1000) * .7));
}

function finishGame(completed) {
  gameRunning = false;
  cancelAnimationFrame(gameFrame);
  modeButtons.forEach((button) => { button.disabled = false; });
  tempoSelect.disabled = false;
  songSelect.disabled = false;
  gameStart.textContent = "เล่นอีกครั้ง";
  gameBoard.classList.remove("is-playing");
  if (completed) {
    gameStatus.textContent = `จบเพลง · ${misses} MISS`;
    setJudgement(misses === 0 ? "FULL COMBO" : "CLEAR");
    showToast(`จบเพลงแล้ว · คะแนน ${String(score).padStart(6, "0")}`);
  } else {
    gameStatus.textContent = "หยุดเกมแล้ว";
    setJudgement("STOP");
    clearChart();
  }
}

function updateGameFrame() {
  if (!gameRunning) return;
  const elapsed = performance.now() - gameStartedAt;
  const hitLineY = gameBoard.clientHeight * HIT_LINE_POSITION;
  const travelTime = BASE_TRAVEL_TIME / currentTempo;
  const missWindow = getJudgementWindows().good;
  let pending = 0;
  for (const note of chartNotes) {
    if (note.resolved) continue;
    const untilHit = note.time - elapsed;
    if (untilHit < -missWindow) {
      note.resolved = true;
      note.element.remove();
      combo = 0;
      misses += 1;
      setJudgement("MISS", "miss");
      gameStatus.textContent = "พลาดโน้ต";
      updateGameStats();
      continue;
    }
    pending += 1;
    if (untilHit <= travelTime) {
      note.element.hidden = false;
      note.element.style.top = `${hitLineY * (1 - untilHit / travelTime)}px`;
    }
  }
  if (pending === 0) {
    finishGame(true);
    return;
  }
  gameFrame = requestAnimationFrame(updateGameFrame);
}

function startGame() {
  clearChart();
  score = 0;
  combo = 0;
  misses = 0;
  updateGameStats();
  createChartNotes();
  gameRunning = true;
  gameStartedAt = performance.now();
  gameStart.textContent = "หยุดเกม";
  gameStatus.textContent = `${currentMode}K · ${currentTempo}x · กด ${gameModes[currentMode].map((lane) => lane.label).join(" ")}`;
  setJudgement("GO!");
  modeButtons.forEach((button) => { button.disabled = true; });
  tempoSelect.disabled = true;
  songSelect.disabled = true;
  gameBoard.classList.add("is-playing");
  gameBoard.focus();
  gameFrame = requestAnimationFrame(updateGameFrame);
}

function setModeButtons(mode) {
  modeButtons.forEach((button) => {
    const selected = Number(button.dataset.mode) === mode;
    button.classList.toggle("is-selected", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
}

renderLanes();
updateSongInfo();
modeButtons.forEach((button) => {
  button.addEventListener("click", () => setMode(Number(button.dataset.mode)));
});
tempoSelect.addEventListener("change", () => {
  currentTempo = Number(tempoSelect.value);
  updateSongInfo();
  if (!gameRunning) {
    gameStatus.textContent = `${currentMode}K · ${currentTempo}x · ${gameModes[currentMode].map((lane) => lane.label).join(" ")}`;
  }
});
songSelect.addEventListener("change", () => {
  currentSong = songs[songSelect.value];
  clearChart();
  updateSongInfo();
  gameStatus.textContent = `เลือกเพลงแล้ว · ${currentSong.title}`;
  setJudgement("READY");
});
gameStart.addEventListener("click", () => {
  if (gameRunning) finishGame(false);
  else startGame();
});
gameToggle.addEventListener("click", () => {
  const hidden = gamePanel.classList.toggle("is-hidden");
  gameToggle.textContent = hidden ? "เปิดเกม" : "ซ่อนเกม";
});

function setGameFullscreen(enabled) {
  gamePanel.classList.toggle("is-fullscreen", enabled);
  gameScrim.hidden = !enabled;
  gameWidthToggle.textContent = enabled ? "ออก" : "เต็มจอ";
  gameWidthToggle.title = enabled ? "ออกจากโหมดเต็มจอ" : "เล่นเกมเต็มจอแนวตั้ง";
  gameWidthToggle.setAttribute("aria-pressed", String(enabled));
  if (enabled) gameBoard.focus();
}

gameWidthToggle.addEventListener("click", () => {
  setGameFullscreen(!gamePanel.classList.contains("is-fullscreen"));
});
gameScrim.addEventListener("click", () => setGameFullscreen(false));

soundToggle.addEventListener("click", () => {
  muted = !muted;
  soundToggle.textContent = muted ? "♪" : "♫";
  soundToggle.setAttribute("aria-label", muted ? "เปิดเสียง" : "ปิดเสียง");
  soundToggle.title = muted ? "เปิดเสียง" : "ปิดเสียง";
  if (!muted) showToast("เปิดเสียงเปียโนแล้ว");
});

window.addEventListener("keydown", (event) => {
  if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.code === "Escape" && gamePanel.classList.contains("is-fullscreen")) {
    event.preventDefault();
    setGameFullscreen(false);
    return;
  }
  const laneIndex = gameModes[currentMode].findIndex((lane) => lane.code === event.code);
  if (laneIndex >= 0 && gameRunning) {
    event.preventDefault();
    hitLane(laneIndex);
  }
}, true);

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x1b2b38, .037);
const camera = new THREE.PerspectiveCamera(36, window.innerWidth / window.innerHeight, .1, 100);
camera.position.set(5.1, 3.9, 9.6);
camera.lookAt(0, 2.2, 0);

const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.16;

scene.add(new THREE.HemisphereLight(0xdcecff, 0x263628, 2.15));
const moonLight = new THREE.DirectionalLight(0xd9eaff, 3.1);
moonLight.position.set(-4, 9, 5);
scene.add(moonLight);
const warmLight = new THREE.PointLight(0xffc66c, 28, 12);
warmLight.position.set(2.5, 4.3, 2.5);
scene.add(warmLight);

const groundMaterial = new THREE.MeshStandardMaterial({ color: 0xd8e1df, roughness: .88 });
const ground = new THREE.Mesh(new THREE.CircleGeometry(3.2, 64), groundMaterial);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -.12;
scene.add(ground);

const treeRig = new THREE.Group();
scene.add(treeRig);

const trunk = new THREE.Mesh(
  new THREE.CylinderGeometry(.28, .4, 1.25, 12),
  new THREE.MeshStandardMaterial({ color: 0x76513a, roughness: .92 })
);
trunk.position.y = .48;
treeRig.add(trunk);

const foliageMaterial = new THREE.MeshStandardMaterial({ color: 0x174d3c, roughness: .82, metalness: .02 });
const foliageLevels = [
  { radius: 1.72, height: 2.35, y: 1.22 },
  { radius: 1.43, height: 2.15, y: 2.13 },
  { radius: 1.12, height: 1.86, y: 3.03 },
  { radius: .79, height: 1.52, y: 3.88 }
];
for (const level of foliageLevels) {
  const foliage = new THREE.Mesh(new THREE.ConeGeometry(level.radius, level.height, 28, 1), foliageMaterial);
  foliage.position.y = level.y;
  treeRig.add(foliage);
}

const starShape = new THREE.Shape();
for (let point = 0; point < 10; point += 1) {
  const angle = Math.PI / 2 + point * Math.PI / 5;
  const radius = point % 2 === 0 ? .42 : .19;
  const x = Math.cos(angle) * radius;
  const y = Math.sin(angle) * radius;
  if (point === 0) starShape.moveTo(x, y);
  else starShape.lineTo(x, y);
}
starShape.closePath();
const star = new THREE.Mesh(
  new THREE.ExtrudeGeometry(starShape, { depth: .1, bevelEnabled: true, bevelSegments: 2, bevelSize: .025, bevelThickness: .025 }),
  new THREE.MeshStandardMaterial({ color: 0xf2c66d, emissive: 0x7d4a0d, emissiveIntensity: .65, metalness: .48, roughness: .28 })
);
star.position.set(0, 4.78, 0);
const starFacing = Math.atan2(camera.position.x, camera.position.z);
star.rotation.y = starFacing;
treeRig.add(star);

const ornamentColors = [0xe8b85e, 0xb94f42, 0x9db6c0, 0xe7d8bd];
for (let index = 0; index < 26; index += 1) {
  const t = (index + .5) / 26;
  const y = 1.18 + t * 3.05;
  const radius = 1.64 * (1 - (y - 1.18) / 4.3) + .13;
  const angle = index * 2.399 + .4;
  const ornament = new THREE.Mesh(
    new THREE.SphereGeometry(index % 5 === 0 ? .105 : .075, 16, 12),
    new THREE.MeshStandardMaterial({ color: ornamentColors[index % ornamentColors.length], metalness: .36, roughness: .28, emissive: ornamentColors[index % ornamentColors.length], emissiveIntensity: .08 })
  );
  ornament.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
  treeRig.add(ornament);
}

const garlandMaterial = new THREE.MeshStandardMaterial({ color: 0xe4bd7b, emissive: 0x6a3b0f, emissiveIntensity: .48, metalness: .32, roughness: .4 });
for (let index = 0; index < 65; index += 1) {
  const t = index / 64;
  const y = 1.1 + t * 3.2;
  const radius = 1.67 * (1 - t * .76);
  const angle = t * Math.PI * 8.5;
  const light = new THREE.Mesh(new THREE.SphereGeometry(.035, 8, 8), garlandMaterial);
  light.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
  treeRig.add(light);
}

const giftColors = [0xb95042, 0xd5a953, 0x456b65, 0xe4d8c1, 0x9b6b82];
const gifts = [];
const giftAngles = [.28, 1.52, 2.83, 4.05, 5.3];
const giftSizes = [.48, .58, .44, .54, .46];

function createGift(index) {
  const group = new THREE.Group();
  const size = giftSizes[index];
  const material = new THREE.MeshStandardMaterial({ color: giftColors[index], roughness: .55, metalness: .08 });
  const ribbonMaterial = new THREE.MeshStandardMaterial({ color: index % 2 === 0 ? 0xf3d590 : 0xe8d8c4, metalness: .35, roughness: .34 });
  const box = new THREE.Mesh(new THREE.BoxGeometry(size, size * .72, size), material);
  box.position.y = size * .36;
  group.add(box);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(size * 1.08, size * .16, size * 1.08), material);
  lid.position.y = size * .76;
  group.add(lid);
  const ribbonX = new THREE.Mesh(new THREE.BoxGeometry(size * .13, size * .78, size * 1.1), ribbonMaterial);
  ribbonX.position.y = size * .39;
  group.add(ribbonX);
  const ribbonZ = new THREE.Mesh(new THREE.BoxGeometry(size * 1.1, size * .78, size * .13), ribbonMaterial);
  ribbonZ.position.y = size * .39;
  group.add(ribbonZ);
  const bowLeft = new THREE.Mesh(new THREE.TorusGeometry(size * .13, size * .035, 6, 12, Math.PI * 1.55), ribbonMaterial);
  bowLeft.position.set(-size * .09, size * .88, 0);
  bowLeft.rotation.z = .4;
  group.add(bowLeft);
  const bowRight = bowLeft.clone();
  bowRight.position.x = size * .09;
  bowRight.rotation.z = Math.PI - .4;
  group.add(bowRight);
  const angle = giftAngles[index];
  const radius = index % 2 === 0 ? 2.12 : 2.32;
  group.position.set(Math.cos(angle) * radius, .03, Math.sin(angle) * radius);
  group.rotation.y = -angle + Math.PI / 4;
  group.userData.giftIndex = index;
  treeRig.add(group);
  gifts.push(group);
}

giftList.innerHTML = "";
giftColors.forEach((_, index) => {
  const dot = document.createElement("span");
  dot.className = "gift-dot";
  dot.textContent = "✦";
  dot.setAttribute("aria-label", `ของขวัญ ${index + 1} ยังไม่พบ`);
  giftList.append(dot);
  createGift(index);
});

const snowGeometry = new THREE.BufferGeometry();
const snowCount = 550;
const snowPositions = new Float32Array(snowCount * 3);
const snowSpeeds = new Float32Array(snowCount);
for (let index = 0; index < snowCount; index += 1) {
  snowPositions[index * 3] = (Math.random() - .5) * 22;
  snowPositions[index * 3 + 1] = Math.random() * 12;
  snowPositions[index * 3 + 2] = (Math.random() - .5) * 18;
  snowSpeeds[index] = .25 + Math.random() * .65;
}
snowGeometry.setAttribute("position", new THREE.BufferAttribute(snowPositions, 3));
const snow = new THREE.Points(snowGeometry, new THREE.PointsMaterial({ color: 0xf0f4f3, size: .035, transparent: true, opacity: .72, sizeAttenuation: true }));
scene.add(snow);

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let pointerDown = null;
let dragging = false;
let lastPointerX = 0;
let foundGifts = 0;

function getGiftAt(clientX, clientY) {
  const bounds = canvas.getBoundingClientRect();
  pointer.x = ((clientX - bounds.left) / bounds.width) * 2 - 1;
  pointer.y = -((clientY - bounds.top) / bounds.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(gifts.filter((gift) => gift.visible), true);
  for (const hit of hits) {
    let current = hit.object;
    while (current && current !== treeRig) {
      if (Number.isInteger(current.userData.giftIndex)) return current;
      current = current.parent;
    }
  }
  return null;
}

canvas.addEventListener("pointerdown", (event) => {
  pointerDown = { x: event.clientX, y: event.clientY, id: event.pointerId };
  lastPointerX = event.clientX;
  dragging = false;
  canvas.setPointerCapture(event.pointerId);
  hasInteracted = true;
  dragHint.style.opacity = "0";
});

canvas.addEventListener("pointermove", (event) => {
  if (!pointerDown || pointerDown.id !== event.pointerId) return;
  const distance = Math.hypot(event.clientX - pointerDown.x, event.clientY - pointerDown.y);
  if (distance > 5) {
    dragging = true;
    canvas.classList.add("is-dragging");
  }
  if (dragging) {
    treeRig.rotation.y += (event.clientX - lastPointerX) * .009;
    lastPointerX = event.clientX;
  }
});

canvas.addEventListener("pointerup", (event) => {
  if (!pointerDown || pointerDown.id !== event.pointerId) return;
  if (!dragging) {
    const gift = getGiftAt(event.clientX, event.clientY);
    if (gift) {
      gift.visible = false;
      foundGifts += 1;
      giftCount.textContent = `${foundGifts} / ${gifts.length}`;
      giftProgress.style.width = `${(foundGifts / gifts.length) * 100}%`;
      const dot = giftList.children[gift.userData.giftIndex];
      dot.classList.add("found");
      dot.setAttribute("aria-label", `ของขวัญ ${gift.userData.giftIndex + 1} เก็บแล้ว`);
      if (foundGifts === gifts.length) {
        giftMessage.textContent = "เก็บครบทุกชิ้นแล้ว สุขสันต์วันคริสต์มาส!";
        showToast("พบของขวัญครบทุกชิ้นแล้ว! 🎁");
      } else {
        giftMessage.textContent = "เยี่ยมเลย! ยังมีของขวัญซ่อนอยู่อีก";
        showToast(`พบของขวัญชิ้นที่ ${foundGifts} แล้ว`);
      }
    }
  }
  pointerDown = null;
  dragging = false;
  canvas.classList.remove("is-dragging");
});

canvas.addEventListener("pointercancel", () => {
  pointerDown = null;
  dragging = false;
  canvas.classList.remove("is-dragging");
});

canvas.addEventListener("pointermove", (event) => {
  if (pointerDown) return;
  canvas.style.cursor = getGiftAt(event.clientX, event.clientY) ? "pointer" : "grab";
});

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
});

let previousTime = 0;
function animate(time) {
  const delta = Math.min((time - previousTime) / 1000, .05);
  previousTime = time;
  if (!dragging && !hasInteracted) treeRig.rotation.y += delta * .055;
  star.rotation.y = starFacing + Math.sin(time * .0007) * .08;
  for (let index = 0; index < snowCount; index += 1) {
    const yIndex = index * 3 + 1;
    snowPositions[yIndex] -= snowSpeeds[index] * delta;
    snowPositions[index * 3] += Math.sin(time * .0003 + index) * delta * .025;
    if (snowPositions[yIndex] < -.2) {
      snowPositions[yIndex] = 11.8;
      snowPositions[index * 3] = (Math.random() - .5) * 22;
    }
  }
  snowGeometry.attributes.position.needsUpdate = true;
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

loading.classList.add("is-hidden");
requestAnimationFrame(animate);
