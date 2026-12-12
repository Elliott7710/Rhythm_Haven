// Fake tracks power the gallery and the three small home-page playlists.
const tracks = [
  { title: "Jalan Pulang", artist: "Noh Salleh", genre: "MALAY", cover: 1, list: "continue" },
  { title: "Sinaran", artist: "Midnight Fusic", genre: "INDIE", cover: 2, list: "continue" },
  { title: "Blue Hour", artist: "Luna Lee", genre: "K-POP", cover: 3, list: "continue" },
  { title: "Bunga di Tepi Jalan", artist: "Aisha Retno", genre: "MALAY", cover: 4, list: "new" },
  { title: "After the Rain", artist: "The Impatient Sisters", genre: "INDIE", cover: 5, list: "new" },
  { title: "City Lights", artist: "Dabin", genre: "HIP-HOP", cover: 6, list: "new" },
  { title: "Ruang Kecil", artist: "Maya Kecil", genre: "INDIE", cover: 7, list: "indie" },
  { title: "Langit Senja", artist: "Kumpulan Awan", genre: "INDIE", cover: 8, list: "indie" }
];
const colors = [
  ["#f3a45d", "#8d3348"], ["#b8d7b1", "#244e49"], ["#ef8ab2", "#464b83"],
  ["#f2d879", "#d55745"], ["#9ab5d8", "#34285a"], ["#e99166", "#403b68"],
  ["#c4dd80", "#346b5d"], ["#c68ed1", "#55316d"]
];
const clamp = (n, low = 0, high = 1) => Math.min(high, Math.max(low, n));
const mix = (a, b, t) => a + (b - a) * t;
const easeOut = t => 1 - (1 - t) ** 3;
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
// Motion is off if the browser asks for it OR the listener chose "Reduce motion" in their profile.
function userReducedMotion() {
  try { return JSON.parse(localStorage.getItem("rhythm-haven-prefs") || "{}").reduceMotion === true; }
  catch (error) { return false; }
}
function motionOff() { return window.matchMedia("(prefers-reduced-motion: reduce)").matches || userReducedMotion(); }
const saverInput = document.getElementById("data-saver");
const hero = document.getElementById("hero");
const trackArea = document.getElementById("scroll-track");
const staticGrid = document.getElementById("static-cover-grid");
let canvas = document.getElementById("artwork-canvas");
const hoverLabel = document.getElementById("hover-label");
let dataSaver = false;
let renderer = null;
let webglReady = false;
let initializing = false;
let heroVisible = false;
let animationFrame = 0;
let currentProgress = 0;
let targetProgress = 0;
let drawFrame = null;

// Canvas artwork keeps every cover useful if local image files are missing.
function makePlaceholder(index) {
  const art = document.createElement("canvas");
  art.width = 500;
  art.height = 340;
  const context = art.getContext("2d");
  const [first, second] = colors[index % colors.length];
  const gradient = context.createLinearGradient(0, 0, 500, 340);
  gradient.addColorStop(0, first);
  gradient.addColorStop(1, second);
  context.fillStyle = gradient;
  context.fillRect(0, 0, 500, 340);
  context.globalAlpha = .35;
  context.fillStyle = "#fff4d8";
  context.beginPath();
  context.arc(370 - index * 9, 94 + index * 5, 65 + index % 3 * 16, 0, Math.PI * 2);
  context.fill();
  context.globalAlpha = .5;
  context.strokeStyle = "#fff4d8";
  context.lineWidth = 2;
  for (let x = 25; x < 475; x += 24) {
    const height = 13 + Math.abs(Math.sin((x + index * 23) * .035)) * 55;
    context.beginPath();
    context.moveTo(x, 245 - height / 2);
    context.lineTo(x, 245 + height / 2);
    context.stroke();
  }
  context.globalAlpha = 1;
  context.fillStyle = "#fffaf0";
  context.font = "500 18px sans-serif";
  context.fillText("RHYTHM HAVEN  /  " + String(index + 1).padStart(2, "0"), 25, 310);
  return art;
}
const placeholderImages = tracks.map((_, index) => makePlaceholder(index));
function localCover(index) { return `./assets/covers/cover${index + 1}.jpg`; }
function coverDataUrl(index) { return placeholderImages[index].toDataURL("image/jpeg", .9); }

// Make cards semantic buttons so they remain available to keyboard users.
function makeTrackCard(track) {
  const button = document.createElement("button");
  button.className = "track-card";
  button.type = "button";
  button.setAttribute("aria-pressed", "false");
  button.setAttribute("aria-label", `Preview ${track.title} by ${track.artist}`);
  const image = document.createElement("img");
  image.src = localCover(track.cover - 1);
  image.alt = `Cover artwork for ${track.title} by ${track.artist}`;
  image.addEventListener("error", () => { image.src = coverDataUrl(track.cover - 1); }, { once: true });
  const copy = document.createElement("span");
  copy.className = "track-copy";
  const text = document.createElement("span");
  const title = document.createElement("strong");
  title.textContent = track.title;
  const artist = document.createElement("small");
  artist.textContent = `${track.artist} · ${track.genre}`;
  // Basic members see that offline listening is a Premium feature; Premium members see it is ready.
  const badge = document.createElement("small");
  badge.className = "dl-badge";
  badge.innerHTML = '<span class="dl-on">↓ OFFLINE READY</span><span class="dl-off">OFFLINE: PREMIUM</span>';
  text.append(title, artist, badge);
  const play = document.createElement("span");
  play.className = "play-mark";
  play.setAttribute("aria-hidden", "true");
  play.textContent = "▶";
  copy.append(text, play);
  button.append(image, copy);
  button.addEventListener("click", () => {
    const playing = button.getAttribute("aria-pressed") !== "true";
    document.querySelectorAll(".track-card[aria-pressed='true']").forEach(card => {
      card.setAttribute("aria-pressed", "false");
      card.setAttribute("aria-label", card.dataset.defaultLabel);
      card.querySelector(".play-mark").textContent = "▶";
    });
    if (playing) {
      // Prototype rule: each preview counts as 3 listening minutes (used by Year Wrapped).
      try {
        const minutes = Number(localStorage.getItem("rhythm-haven-listen-minutes") || "0") + 3;
        localStorage.setItem("rhythm-haven-listen-minutes", String(minutes));
      } catch (error) { /* storage unavailable: ignore */ }
    }
    button.setAttribute("aria-pressed", String(playing));
    button.setAttribute("aria-label", `${playing ? "Pause" : "Preview"} ${track.title} by ${track.artist}`);
    button.dataset.defaultLabel = `Preview ${track.title} by ${track.artist}`;
    play.textContent = playing ? "Ⅱ" : "▶";
  });
  button.dataset.defaultLabel = `Preview ${track.title} by ${track.artist}`;
  return button;
}
tracks.forEach((track, index) => {
  const heroCard = document.createElement("button");
  heroCard.className = "cover-card";
  heroCard.type = "button";
  heroCard.setAttribute("aria-label", `Preview ${track.title} by ${track.artist}`);
  const image = document.createElement("img");
  image.src = localCover(index);
  image.alt = `Cover artwork for ${track.title} by ${track.artist}`;
  image.addEventListener("error", () => { image.src = coverDataUrl(index); }, { once: true });
  const label = document.createElement("span");
  label.textContent = `${track.title} — ${track.artist}`;
  heroCard.append(image, label);
  heroCard.addEventListener("click", () => document.getElementById("new-title").scrollIntoView({ behavior: motionOff() ? "auto" : "smooth" }));
  staticGrid.append(heroCard);
});
const lists = { continue: "continue-grid", new: "new-grid", indie: "indie-grid" };
tracks.forEach(track => document.getElementById(lists[track.list]).append(makeTrackCard(track)));

// Read the saved preference safely; blocked storage simply leaves the switch usable.
try {
  dataSaver = localStorage.getItem("rhythm-haven-data-saver") === "on";
} catch (error) {
  console.warn("Could not read the data saver preference.", error);
}
saverInput.checked = dataSaver;
function updateMode() {
  const staticMode = dataSaver || motionOff();
  trackArea.classList.toggle("static-mode", staticMode || !webglReady);
  if (staticMode) {
    stopRenderer();
    disposeRenderer();
    document.querySelector("#hero-title").style.opacity = "1";
    document.querySelector(".headline-first").style.transform = "none";
    document.querySelector(".headline-second").style.transform = "none";
    document.querySelector(".hero-caption").style.opacity = "1";
    document.querySelector(".start-hint").style.opacity = "1";
  }
  else if (heroVisible) startRenderer();
}
saverInput.addEventListener("change", () => {
  dataSaver = saverInput.checked;
  try {
    localStorage.setItem("rhythm-haven-data-saver", dataSaver ? "on" : "off");
  } catch (error) {
    console.warn("Could not save the data saver preference.", error);
  }
  updateMode();
});
reducedMotion.addEventListener?.("change", updateMode);

// The hero is observed first, so Three.js is not loaded until it can be seen.
const visibilityObserver = new IntersectionObserver(entries => {
  heroVisible = entries[0].isIntersecting;
  if (heroVisible && !dataSaver && !motionOff()) startRenderer();
  else if (!heroVisible) stopRenderer();
}, { threshold: 0.01 });
visibilityObserver.observe(hero);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stopRenderer();
  else if (heroVisible && !dataSaver && !motionOff()) startRenderer();
});

function stopRenderer() {
  if (animationFrame) cancelAnimationFrame(animationFrame);
  animationFrame = 0;
  hoverLabel.style.opacity = "0";
}
function disposeRenderer() {
  if (!renderer) return;
  const resources = renderer.userData;
  if (resources) {
    window.removeEventListener("resize", resources.resizeHandler);
    canvas.removeEventListener("pointermove", resources.pointerHandler);
    resources.meshList.forEach(card => {
      card.geometry.dispose();
      card.material.uniforms.map.value.dispose();
      card.material.dispose();
    });
  }
  renderer.dispose();
  renderer.forceContextLoss();
  const replacementCanvas = document.createElement("canvas");
  replacementCanvas.id = "artwork-canvas";
  replacementCanvas.setAttribute("aria-hidden", "true");
  canvas.replaceWith(replacementCanvas);
  canvas = replacementCanvas;
  renderer = null;
  webglReady = false;
}

// Load Three.js only in animated mode and only after the hero enters view.
async function startRenderer() {
  if (renderer || initializing || !heroVisible || document.hidden || dataSaver || motionOff()) return;
  initializing = true;
  try {
    const THREE = await import("three");
    if (!heroVisible || document.hidden || dataSaver || motionOff()) return;
    initializeScene(THREE);
    webglReady = true;
    trackArea.classList.remove("static-mode");
    requestDraw();
  } catch (error) {
    console.warn("Animated artwork is unavailable; showing the static covers.", error);
    disposeRenderer();
    webglReady = false;
    trackArea.classList.add("static-mode");
  } finally {
    initializing = false;
  }
}

// Set up image cards and their rounded shader surfaces for the ribbon.
function initializeScene(THREE) {
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer = gl;
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, .1, 100);
  const cardWidth = 2;
  const cardHeight = 1.32;
  const cardStep = 2.05;
  const meshList = [];
  const vertexShader = `varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
  const fragmentShader = `uniform sampler2D map; uniform float radius; varying vec2 vUv;
    void main(){vec2 q=(abs(vUv-.5)-.5)+radius;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-radius;
    float px=fwidth(d);float a=1.-smoothstep(-px,px,d);if(a<.01)discard;vec2 uv=vUv;
    if(!gl_FrontFacing)uv.x=1.-uv.x;vec4 c=texture2D(map,uv);gl_FragColor=vec4(c.rgb,a);}`;
  tracks.forEach((track, index) => {
    const texture = new THREE.CanvasTexture(placeholderImages[index]);
    texture.colorSpace = THREE.SRGBColorSpace;
    const textureLoader = new THREE.TextureLoader();
    textureLoader.load(localCover(index), loaded => {
      loaded.colorSpace = THREE.SRGBColorSpace;
      loaded.minFilter = THREE.LinearFilter;
      loaded.magFilter = THREE.LinearFilter;
      texture.dispose();
      const card = meshList[index];
      if (card) card.material.uniforms.map.value = loaded;
    }, undefined, () => {});
    const geometry = new THREE.PlaneGeometry(1, 1, 18, 12);
    const material = new THREE.ShaderMaterial({
      vertexShader, fragmentShader, transparent: true, side: THREE.DoubleSide,
      uniforms: { map: { value: texture }, radius: { value: .018 } }
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    scene.add(mesh);
    meshList.push({ mesh, geometry, material, track, index, rect: null });
  });

  let width = 1;
  let height = 1;
  let aspect = 1;
  let cols = 4;
  let rows = 2;
  let tanHalfFov = .3153;
  const gridDepth = 8;
  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    aspect = width / height;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    camera.aspect = aspect;
    camera.fov = aspect < 16 / 9 ? Math.atan(.561 / aspect) * 360 / Math.PI : 35;
    camera.updateProjectionMatrix();
    tanHalfFov = Math.tan(camera.fov * Math.PI / 360);
    cols = aspect < .8 ? 2 : 4;
    rows = Math.ceil(tracks.length / cols);
  }
  resize();
  const resizeHandler = () => { resize(); requestDraw(); };
  window.addEventListener("resize", resizeHandler, { passive: true });

  const points = [];
  for (let i = 0; i <= 120; i++) {
    const t = i / 120;
    const phase = -1.5 + t * (Math.PI * 2 + 1.35);
    const cosine = Math.cos(phase);
    const depth = cosine > 0 ? 7.6 + 16.4 * cosine ** .9 : 7.6 + 2.2 * cosine;
    const edge = .84 + .5 * clamp((.14 - t) / .14) + .8 * clamp((t - .84) / .16);
    points.push(new THREE.Vector3(edge * Math.sin(phase) * depth * .561,
      .5 * Math.sign(2 * t - 1) * Math.abs(2 * t - 1) ** 1.4 * depth * .63, -depth));
  }
  const path = new THREE.CatmullRomCurve3(points, false, "centripetal");
  path.arcLengthDivisions = 1200;
  const pathLength = path.getLength();
  const sampleCount = 900;
  const pathPoints = [];
  const pathTangents = [];
  for (let i = 0; i <= sampleCount; i++) {
    pathPoints.push(path.getPointAt(i / sampleCount));
    pathTangents.push(path.getTangentAt(i / sampleCount));
  }
  const pathPosition = new THREE.Vector3();
  const pathTangent = new THREE.Vector3();
  const up = new THREE.Vector3();
  const yAxis = new THREE.Vector3(0, 1, 0);
  const vertex = new THREE.Vector3();
  const pointerRay = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  function pathAt(distance) {
    const f = clamp(distance / pathLength) * sampleCount;
    const index = Math.min(sampleCount - 1, Math.floor(f));
    const part = f - index;
    pathPosition.lerpVectors(pathPoints[index], pathPoints[index + 1], part);
    pathTangent.lerpVectors(pathTangents[index], pathTangents[index + 1], part).normalize();
  }
  function gridSlot(card) {
    const viewportHeight = 2 * gridDepth * tanHalfFov;
    const viewportWidth = viewportHeight * aspect;
    const gridWidth = viewportWidth * (cols === 2 ? .88 : .84);
    const gap = gridWidth * .018;
    const slotWidth = (gridWidth - gap * (cols - 1)) / cols;
    const slotHeight = slotWidth / (cardWidth / cardHeight);
    const gridHeight = slotHeight * rows + gap * 1.5 * (rows - 1);
    const column = card.index % cols;
    const row = Math.floor(card.index / cols);
    return {
      x: -gridWidth / 2 + slotWidth / 2 + column * (slotWidth + gap),
      y: gridHeight / 2 - slotHeight / 2 - row * (slotHeight + gap * 1.5),
      w: slotWidth, h: slotHeight, viewportWidth, viewportHeight, column, row
    };
  }
  function poseRibbon(card, head) {
    const position = card.geometry.attributes.position;
    const center = head - card.index * cardStep;
    for (let iy = 0; iy <= 12; iy++) for (let ix = 0; ix <= 18; ix++) {
      const vertexIndex = iy * 19 + ix;
      const across = ix / 18 - .5;
      const vertical = .5 - iy / 12;
      pathAt(center + across * cardWidth);
      up.copy(yAxis).addScaledVector(pathTangent, -yAxis.dot(pathTangent)).normalize();
      vertex.copy(pathPosition).addScaledVector(up, vertical * cardHeight);
      position.setXYZ(vertexIndex, vertex.x, vertex.y, vertex.z);
    }
    position.needsUpdate = true;
  }
  function poseGrid(card, progress) {
    const slot = gridSlot(card);
    const position = card.geometry.attributes.position;
    const deltaX = (slot.column - (cols - 1) / 2) * slot.viewportWidth * .62 * (1 - progress);
    const deltaY = (slot.row < rows / 2 ? 1 : -1) * slot.viewportHeight *
      (slot.column === 1 ? .75 : .3) * (1 - progress);
    const tilt = (1 - progress) * .2 * (slot.column - 1.5 || .5);
    const cosine = Math.cos(tilt);
    const sine = Math.sin(tilt);
    for (let iy = 0; iy <= 12; iy++) for (let ix = 0; ix <= 18; ix++) {
      const vertexIndex = iy * 19 + ix;
      const x = (ix / 18 - .5) * slot.w;
      const y = (.5 - iy / 12) * slot.h;
      position.setXYZ(vertexIndex, slot.x + deltaX + x * cosine - y * sine,
        slot.y + deltaY + x * sine + y * cosine,
        -gridDepth - (1 - progress) * .6 * Math.sin(ix / 18 * Math.PI));
    }
    position.needsUpdate = true;
    card.rect = slot;
  }

  function draw() {
    if (!renderer || !heroVisible || document.hidden || dataSaver || motionOff()) return;
    const trackRect = trackArea.getBoundingClientRect();
    targetProgress = clamp(-trackRect.top / Math.max(1, trackRect.height - height));
    currentProgress += (targetProgress - currentProgress) * .11;
    if (Math.abs(targetProgress - currentProgress) < .00008) currentProgress = targetProgress;
    const intro = 1 - clamp(currentProgress / .05);
    const headlineRise = 1 - easeOut(clamp(currentProgress / .12));
    const headlineRun = mix(-50, 76, clamp(currentProgress / .58));
    document.querySelector(".headline-first").style.transform = `translate3d(${headlineRun}vw,${headlineRise * 34}vh,0)`;
    document.querySelector(".headline-second").style.transform = `translate3d(${-headlineRun}vw,${headlineRise * 34}vh,0)`;
    document.querySelector("#hero-title").style.opacity = String(1 - clamp((currentProgress - .54) / .12));
    document.querySelector(".hero-caption").style.opacity = String(1 - clamp((currentProgress - .52) / .05));
    document.querySelector(".start-hint").style.opacity = String(intro);
    document.querySelector(".hero-rule").style.transform = `scaleX(${easeOut(clamp((currentProgress - .72) / .14))})`;

    const ribbonProgress = clamp((currentProgress - .14) / (.63 - .14));
    const head = mix(0, pathLength + meshList.length * cardStep, ribbonProgress);
    for (const card of meshList) {
      const distance = head - card.index * cardStep;
      const end = pathLength - cardWidth;
      if (distance < end) {
        card.mesh.visible = distance > cardWidth;
        card.rect = null;
        if (card.mesh.visible) poseRibbon(card, head);
      } else {
        const start = .14 + (.63 - .14) * (end + card.index * cardStep) / (pathLength + meshList.length * cardStep);
        const landed = easeOut(clamp((currentProgress - start) / .13));
        card.mesh.visible = landed > .001;
        if (card.mesh.visible) poseGrid(card, landed);
      }
    }
    renderer.render(scene, camera);
    if (Math.abs(targetProgress - currentProgress) >= .00008) requestDraw();
  }
  renderer.userData = { scene, camera, meshList, draw };
  const pointerHandler = event => {
    if (currentProgress < .84) { hoverLabel.style.opacity = "0"; return; }
    pointer.x = event.clientX / width * 2 - 1;
    pointer.y = -(event.clientY / height) * 2 + 1;
    pointerRay.setFromCamera(pointer, camera);
    const found = pointerRay.intersectObjects(meshList.filter(card => card.mesh.visible).map(card => card.mesh));
    const card = found.length ? meshList.find(item => item.mesh === found[0].object) : null;
    if (!card) { hoverLabel.style.opacity = "0"; return; }
    hoverLabel.textContent = `${card.track.title} — ${card.track.artist}`;
    hoverLabel.style.transform = `translate(${event.clientX + 14}px,${event.clientY + 15}px)`;
    hoverLabel.style.opacity = "1";
  };
  canvas.addEventListener("pointermove", pointerHandler);
  renderer.userData = { scene, camera, meshList, draw, resizeHandler, pointerHandler };
}

function requestDraw() {
  if (animationFrame || !renderer || !heroVisible || document.hidden || dataSaver || motionOff()) return;
  animationFrame = requestAnimationFrame(() => {
    animationFrame = 0;
    renderer.userData.draw();
  });
}
window.addEventListener("scroll", requestDraw, { passive: true });
updateMode();
