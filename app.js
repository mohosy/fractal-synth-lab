const canvas = document.getElementById("scene");
const ctx = canvas.getContext("2d");
const depthInput = document.getElementById("depth");
const angleInput = document.getElementById("angle");
const branchInput = document.getElementById("branchCount");
const paletteSelect = document.getElementById("palette");
const audioToggle = document.getElementById("audioToggle");
const burstBtn = document.getElementById("burst");

let w = 0;
let h = 0;
let time = 0;
let burst = 0;

const palettes = {
  neon: ["#64f3ff", "#77ffbc", "#ab7dff", "#f8f15b"],
  ember: ["#ff5c39", "#ff914d", "#ffd36e", "#ff2f5e"],
  ice: ["#86e7ff", "#8bd6ff", "#e7fbff", "#9de3f0"]
};

const pointer = { x: 0.5, y: 0.5, active: false };

let audioCtx = null;
let oscillator = null;
let gainNode = null;
let filterNode = null;

function resize() {
  const dpr = window.devicePixelRatio || 1;
  w = canvas.clientWidth;
  h = canvas.clientHeight;
  canvas.width = Math.floor(w * dpr);
  canvas.height = Math.floor(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function startAudio() {
  if (!audioCtx) {
    audioCtx = new AudioContext();
    oscillator = audioCtx.createOscillator();
    gainNode = audioCtx.createGain();
    filterNode = audioCtx.createBiquadFilter();

    oscillator.type = "sawtooth";
    oscillator.frequency.value = 210;
    filterNode.type = "lowpass";
    filterNode.frequency.value = 1100;
    gainNode.gain.value = 0;

    oscillator.connect(filterNode);
    filterNode.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    oscillator.start();
  }

  const active = audioToggle.dataset.active === "true";
  audioToggle.dataset.active = String(!active);
  audioToggle.textContent = active ? "Start Audio" : "Stop Audio";

  const target = active ? 0 : 0.14;
  gainNode.gain.cancelScheduledValues(audioCtx.currentTime);
  gainNode.gain.linearRampToValueAtTime(target, audioCtx.currentTime + 0.14);
}

function branch(x, y, length, angle, depth, colors) {
  if (depth <= 0 || length < 2) {
    return;
  }

  const x2 = x + Math.cos(angle) * length;
  const y2 = y + Math.sin(angle) * length;

  const shade = colors[(depth + Math.floor(time * 2)) % colors.length];
  ctx.strokeStyle = shade;
  ctx.lineWidth = Math.max(1, depth * 0.75 + burst * 0.1);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  const splitDeg = Number(angleInput.value) + Math.sin(time * 0.8 + depth) * 6;
  const split = (splitDeg * Math.PI) / 180;
  const branches = Number(branchInput.value);

  for (let i = 0; i < branches; i += 1) {
    const spread = branches === 1 ? 0 : i / (branches - 1) - 0.5;
    const jitter = Math.sin(time * 1.2 + i * 2.4 + depth) * 0.05;
    branch(x2, y2, length * 0.74, angle + spread * split + jitter, depth - 1, colors);
  }
}

function draw() {
  time += 0.015;
  burst *= 0.93;

  ctx.fillStyle = "rgba(2, 3, 8, 0.18)";
  ctx.fillRect(0, 0, w, h);

  const colors = palettes[paletteSelect.value] || palettes.neon;
  const depth = Number(depthInput.value);
  const sway = Math.sin(time * 0.9) * 0.22;

  for (let i = 0; i < 3; i += 1) {
    const offset = (i - 1) * 90;
    branch(
      w * 0.5 + offset,
      h * 0.92,
      h * 0.12 + i * 8,
      -Math.PI / 2 + sway + i * 0.08,
      depth,
      colors
    );
  }

  if (audioCtx && gainNode.gain.value > 0.001) {
    oscillator.frequency.value = 160 + pointer.x * 620 + Math.sin(time * 2) * 30;
    filterNode.frequency.value = 500 + (1 - pointer.y) * 2400;
  }

  requestAnimationFrame(draw);
}

canvas.addEventListener("pointermove", (event) => {
  const rect = canvas.getBoundingClientRect();
  pointer.x = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
  pointer.y = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
  pointer.active = true;
});

burstBtn.addEventListener("click", () => {
  burst = 10;
});

audioToggle.addEventListener("click", async () => {
  if (audioCtx && audioCtx.state === "suspended") {
    await audioCtx.resume();
  }
  startAudio();
});

window.addEventListener("resize", resize);
resize();
ctx.fillStyle = "#020308";
ctx.fillRect(0, 0, w, h);
requestAnimationFrame(draw);
