// Tambahkan foto ke daftar ini. Urutan di sini menentukan urutan galeri.
// Properti wajib hanya file. caption, year, dan alt boleh dikosongkan.
const photos = [
  {
    file: "kenangan-01.webp",
    caption: "Ketemu lagi di lapangan.",
    prompt: "Kalau dikasih satu sore lagi di lapangan ini, lo mau main apa?",
    alt: "Sahabat-sahabat tersenyum sambil mengangkat tangan di lapangan rumput.",
    id: "field"
  },
  {
    file: "kenangan-02.jpg",
    caption: "Satu sofa, muat semua.",
    prompt: "Kalau lagi kumpul begini, siapa yang paling sering bikin lo ngakak?",
    alt: "Foto bersama di ruang tamu dengan meja penuh stoples kue.",
    id: "sofa"
  },
  {
    file: "kenangan-04.jpg",
    caption: "Lagi pada lihat apa, sih?",
    prompt: "Apa yang paling lo kangenin dari Lebaran di kampung?",
    alt: "Teman-teman di teras berpagar hijau menoleh ke arah yang sama."
  },
  {
    file: "kenangan-03.jpg",
    caption: "Nongkrong di pinggir jalan.",
    prompt: "Ingat obrolan paling absurd kita waktu nongkrong?",
    alt: "Teman-teman tertawa di samping motor pada malam hari.",
    id: "street"
  },
  {
    file: "kenangan-05.webp",
    caption: "Sekali lagi, buat kenang-kenangan.",
    prompt: "Kalau kita foto bareng lagi sepuluh tahun dari sekarang, apa harapan lo?",
    alt: "Foto bersama di lapangan dengan latar pohon kelapa dan langit biru.",
    id: "friends"
  }
];

const opening = document.querySelector("#opening");
const album = document.querySelector("#album");
const musicButton = document.querySelector("#music");
const song = document.querySelector("#song");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const viewer = document.querySelector("#viewer");
const gallery = document.querySelector("#gallery");
// Versi kiriman membawa foto langsung di markup agar tetap terbaca tanpa JavaScript.
const portable = document.body.classList.contains("preview");
if (portable) {
  gallery.querySelectorAll("img").forEach((image, i) => {
    photos[i].src = image.getAttribute("src");
  });
  gallery.replaceChildren();
  document.querySelectorAll("[data-photo]").forEach(slot => slot.replaceChildren());
}
const front = document.querySelector("#photo-front");
const back = document.querySelector("#photo-back");
const flip = document.querySelector("#flip");
const memory = document.querySelector("#memory");
const saveStatus = document.querySelector("#save-status");
const prev = document.querySelector("#prev");
const next = document.querySelector("#next");
const drafts = new Map();
const unavailable = new Set();
let currentPhoto;

const observer = "IntersectionObserver" in window && new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    entry.target.classList.add("visible");
    observer.unobserve(entry.target);
  }
}, { rootMargin: "0px 0px -5% 0px" });

function reveal(element) {
  if (reduceMotion.matches || !observer) return;
  element.classList.add("reveal");
  observer.observe(element);
}

function addPhoto(container, photo, lazy, onLoad) {
  const image = new Image();
  image.alt = photo.alt || photo.caption || "Kenangan bersama sahabat Luthvi";
  image.loading = lazy ? "lazy" : "eager";
  image.decoding = "async";
  image.addEventListener("error", () => {
    const frame = container.closest(".print") || container;
    if (observer) observer.unobserve(frame);
    frame.remove();
    skipMissing(photo);
  }, { once: true });
  if (onLoad) image.addEventListener("load", () => onLoad(image), { once: true });
  const film = document.createElement("span");
  film.className = "film";
  film.append(image);
  container.append(film);
  image.src = photo.src || "assets/photos/" + encodeURIComponent(photo.file);
}

document.querySelectorAll("[data-photo]").forEach(slot => {
  const photo = photos.find(item => item.id === slot.dataset.photo);
  if (!photo) return slot.remove();
  addPhoto(slot, photo, !slot.closest("#opening, .hero"));
  if (slot.matches("button")) slot.addEventListener("click", () => viewPhoto(photo));
});

function availablePhotos() {
  return photos.filter(photo => !unavailable.has(photo));
}

function updatePosition() {
  const list = availablePhotos();
  prev.hidden = next.hidden = list.length < 2;
  document.querySelector("#photo-position").textContent =
    "Foto " + (list.indexOf(currentPhoto) + 1) + " / " + list.length;
}

function skipMissing(photo) {
  if (!photos.includes(photo) || unavailable.has(photo)) return;
  unavailable.add(photo);
  const list = availablePhotos();
  if (!list.length) {
    document.querySelector(".album-hint").hidden = true;
    document.querySelector(".revisit").hidden = true;
    viewer.close();
  } else if (viewer.open) {
    if (currentPhoto === photo) viewPhoto(list.find(p => photos.indexOf(p) > photos.indexOf(photo)) || list[0]);
    else updatePosition();
  }
}

function setBack(show) {
  front.hidden = show;
  back.hidden = !show;
  flip.setAttribute("aria-expanded", String(show));
  flip.querySelector("span").textContent = show ? "Lihat foto" : "Balik foto";
  if (!show) return;
  back.querySelector("label").textContent = currentPhoto.prompt || "Apa yang lo ingat dari hari ini?";
  const key = "sahabat-2027:" + currentPhoto.file;
  let value = drafts.get(key);
  try {
    value ??= localStorage.getItem(key);
    saveStatus.textContent = "Catatan otomatis tersimpan hanya di browser ini.";
  } catch {
    saveStatus.textContent = "Catatan hanya tersimpan sampai halaman ditutup.";
  }
  memory.value = value || "";
  memory.scrollTop = 0;
}

memory.addEventListener("input", () => {
  const key = "sahabat-2027:" + currentPhoto.file;
  drafts.set(key, memory.value);
  try {
    if (memory.value.trim()) localStorage.setItem(key, memory.value);
    else localStorage.removeItem(key);
    saveStatus.textContent = memory.value.trim() ? "Tersimpan di browser ini saja." : "Catatan dihapus.";
  } catch {
    saveStatus.textContent = "Perubahan hanya tersimpan selama halaman ini terbuka.";
  }
});

function viewPhoto(photo, direction = 0) {
  const src = photo.src || "assets/photos/" + encodeURIComponent(photo.file);
  if (!viewer.showModal) {
    window.open(src, "_blank", "noopener");
    return;
  }
  currentPhoto = photo;
  setBack(false);
  updatePosition();
  const enlarged = new Image();
  enlarged.addEventListener("error", () => skipMissing(photo), { once: true });
  enlarged.draggable = false;
  enlarged.alt = photo.alt || photo.caption || "Kenangan bersama sahabat Luthvi";
  enlarged.src = src;
  front.querySelector(".film").replaceChildren(enlarged);
  front.querySelector("figcaption").textContent = [photo.caption, photo.year].filter(Boolean).join(" · ");
  if (!viewer.open) viewer.showModal();
  if (direction && !reduceMotion.matches && front.animate) {
    front.animate([{ transform: "translateX(" + direction * 40 + "px)", opacity: .2 },
      { transform: "translateX(0)", opacity: 1 }], { duration: 320, easing: "ease-out" });
  }
  document.body.classList.add("viewing");
}

function changePhoto(step) {
  const list = availablePhotos();
  if (list.length < 2) return;
  viewPhoto(list[(list.indexOf(currentPhoto) + step + list.length) % list.length], step);
}

flip.addEventListener("click", () => {
  setBack(back.hidden);
  const face = back.hidden ? front : back;
  if (!reduceMotion.matches && face.animate) {
    face.animate([{ transform: "perspective(1000px) rotateY(85deg)", opacity: .4 },
      { transform: "perspective(1000px) rotateY(0)", opacity: 1 }], { duration: 420, easing: "ease-out" });
  }
});
prev.addEventListener("click", () => changePhoto(-1));
next.addEventListener("click", () => changePhoto(1));
viewer.addEventListener("keydown", event => {
  if (event.target === memory) return;
  if (event.key === "ArrowRight") changePhoto(1);
  if (event.key === "ArrowLeft") changePhoto(-1);
});
viewer.addEventListener("click", event => {
  if (event.target === viewer || event.target.matches(".photo-stage") || event.target.closest("#close-viewer")) viewer.close();
});
viewer.addEventListener("close", () => document.body.classList.remove("viewing"));

for (const photo of photos) {
  const frame = document.createElement("figure");
  const button = document.createElement("button");
  const caption = [photo.caption, photo.year].filter(Boolean).join(" · ");
  frame.className = "print";
  button.type = "button";
  button.setAttribute("aria-label", "Perbesar foto " + (caption || photo.alt || "bersama"));
  frame.append(button);
  if (caption) {
    const label = document.createElement("figcaption");
    label.textContent = caption;
    frame.append(label);
  }
  gallery.append(frame);
  addPhoto(button, photo, true, image => {
    if (image.naturalWidth > image.naturalHeight) frame.classList.add("wide");
    if (["field", "friends"].includes(photo.id)) image.classList.add("outdoor");
    button.addEventListener("click", () => viewPhoto(photo));
  });
}

// Safari iOS mengatur volume elemen audio lewat perangkat. GainNode
// memungkinkan fade-in di situs dan pada audio bawaan versi kiriman.
let audioContext;
let gain;
let fadeTimer;
let statusTimer;
let loadTimer;
function prepareAudio() {
  const AudioEngine = window.AudioContext || window.webkitAudioContext;
  if (AudioEngine && (portable || location.protocol !== "file:")) {
    try {
      audioContext = new AudioEngine();
      const level = audioContext.createGain();
      level.gain.value = 0;
      level.connect(audioContext.destination);
      audioContext.createMediaElementSource(song).connect(level);
      gain = level.gain;
    } catch {
      audioContext = null;
    }
  }
  if (!gain) song.volume = 0;
}

function playMusic() {
  const status = document.querySelector("#audio-status");
  status.textContent = "";
  clearTimeout(loadTimer);
  if (portable) {
    loadTimer = setTimeout(() => {
      if (song.readyState < 2) {
        song.pause();
        status.textContent = "Audio belum bisa diputar di sini. Coba buka file di browser lain.";
        statusTimer = setTimeout(() => { status.textContent = ""; }, 5000);
      }
    }, 8000);
  }
  if (audioContext && audioContext.state !== "running") audioContext.resume().catch(() => {});
  if (gain) {
    gain.cancelScheduledValues(audioContext.currentTime);
    gain.setValueAtTime(0, audioContext.currentTime);
  } else {
    song.volume = 0;
  }
  song.play().catch(error => {
    clearTimeout(loadTimer);
    if (error.name === "AbortError") return;
    status.textContent = song.error ? "Musik tidak tersedia." : "Ketuk putar untuk memulai musik.";
    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => { status.textContent = ""; }, 4000);
  });
}

song.addEventListener("playing", () => {
  clearTimeout(loadTimer);
  musicButton.classList.add("playing");
  musicButton.setAttribute("aria-label", "Jeda musik");
  if (gain) {
    gain.linearRampToValueAtTime(.4, audioContext.currentTime + 3);
  } else {
    const start = performance.now();
    clearInterval(fadeTimer);
    fadeTimer = setInterval(() => {
      const fraction = Math.min(1, (performance.now() - start) / 3000);
      song.volume = .4 * fraction;
      if (fraction === 1) clearInterval(fadeTimer);
    }, 50);
  }
});
song.addEventListener("pause", () => {
  clearTimeout(loadTimer);
  clearInterval(fadeTimer);
  musicButton.classList.remove("playing");
  musicButton.setAttribute("aria-label", "Putar musik");
});
musicButton.addEventListener("click", () => {
  if (song.paused) playMusic();
  else song.pause();
});

function openLetter() {
  if (opening.classList.contains("opening")) return;
  opening.classList.add("opening");
  window.scrollTo({ top: 0, behavior: "instant" });
  prepareAudio();
  playMusic();
  const instant = reduceMotion.matches;
  setTimeout(() => document.body.classList.add("started"), instant ? 0 : 1200);
  setTimeout(() => {
    opening.remove();
    document.body.classList.remove("sealed");
    album.removeAttribute("inert");
    musicButton.hidden = false;
    document.querySelector("#title").focus({ preventScroll: true });
    document.querySelectorAll("[data-reveal], .print").forEach(reveal);
  }, instant ? 0 : 1950);
}

document.querySelector("#open-letter").addEventListener("click", event => {
  event.preventDefault();
  openLetter();
});
const envelope = document.querySelector(".envelope");
envelope.addEventListener("click", openLetter);

// Pointer Events untuk sentuhan, pena, dan mouse. Biarkan browser menangani pinch zoom.
function drag(element, onMove, onEnd) {
  let start;
  element.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0) return;
    start = event;
    element.setPointerCapture(event.pointerId);
  });
  element.addEventListener("pointermove", event => {
    if (start?.pointerId !== event.pointerId || reduceMotion.matches) return;
    onMove(event.clientX - start.clientX, event.clientY - start.clientY);
  });
  element.addEventListener("lostpointercapture", () => {
    start = null;
    onMove(0, 0);
  });
  element.addEventListener("pointerup", event => {
    if (start?.pointerId !== event.pointerId) return;
    onEnd(event.clientX - start.clientX, event.clientY - start.clientY);
  });
}

drag(front, x => {
  front.style.transform = x ? "translateX(" + Math.max(-90, Math.min(90, x * .5)) + "px)" : "";
}, (x, y) => {
  if (Math.abs(x) > 40 && Math.abs(x) > Math.abs(y)) changePhoto(x < 0 ? 1 : -1);
});
drag(envelope, (_, y) => {
  const lift = Math.min(1, Math.max(0, -y / 70));
  envelope.style.setProperty("--lift", lift);
}, (x, y) => {
  if (y < -40 && -y > Math.abs(x)) openLetter();
});

if (portable) {
  document.body.classList.replace("preview", "sealed");
  album.setAttribute("inert", "");
}
