const MEMBER_STORAGE_KEY = "fitzone_orig_3d_members";
const TRAINER_STORAGE_KEY = "fitzone_orig_3d_trainers";
const API_BASE = "/api";

const FALLBACK_PROGRAMS = [
  { code: "01", icon: "🏋️", category: "strength", title: "Strength Training", description: "Build functional strength, muscle mass, and performance.", featured: false },
  { code: "02", icon: "🔥", category: "cardio", title: "HIIT Training", description: "High-intensity sessions for endurance and fat burn.", featured: true },
  { code: "03", icon: "🧘", category: "mobility", title: "Yoga & Mobility", description: "Improve flexibility, balance, and recovery.", featured: false },
  { code: "04", icon: "🥊", category: "cardio", title: "Boxing Fitness", description: "Speed, coordination, and conditioning workouts.", featured: false }
];

const FALLBACK_TRAINERS = [
  { id: 1, name: "Alex Carter", role: "STRENGTH COACH", image: "https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?auto=format&fit=crop&w=700&q=85" },
  { id: 2, name: "Sarah Wilson", role: "FITNESS COACH", image: "https://images.unsplash.com/photo-1594381898411-846e7d193883?auto=format&fit=crop&w=700&q=85" },
  { id: 3, name: "Ryan Brooks", role: "HIIT SPECIALIST", image: "https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?auto=format&fit=crop&w=700&q=85" }
];

// Easy CSS 3D Hero Card
const hero3dCard = document.getElementById("hero3dCard");
const toggleSpinBtn = document.getElementById("toggleSpinBtn");
const reset3dBtn = document.getElementById("reset3dBtn");
let autoSpin = true, angle = 0, tiltX = 0, tiltY = 0;

function animate3d() {
  if (autoSpin) angle = (angle + 0.35) % 360;
  const rotY = tiltY + Math.sin((angle * Math.PI) / 180) * 12;
  const rotX = tiltX + Math.cos((angle * Math.PI) / 180) * 5;
  hero3dCard.style.transform = `rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`;
  requestAnimationFrame(animate3d);
}
requestAnimationFrame(animate3d);

hero3dCard.addEventListener("mousemove", (e) => {
  const r = hero3dCard.getBoundingClientRect();
  tiltY = ((e.clientX - r.left) / r.width - 0.5) * 24;
  tiltX = -((e.clientY - r.top) / r.height - 0.5) * 20;
});
hero3dCard.addEventListener("mouseleave", () => { tiltX = 0; tiltY = 0; });
toggleSpinBtn.addEventListener("click", () => {
  autoSpin = !autoSpin;
  toggleSpinBtn.textContent = autoSpin ? "Pause Spin" : "Resume Spin";
});
reset3dBtn.addEventListener("click", () => { tiltX = 0; tiltY = 0; angle = 0; });

function attachTiltListeners() {
  document.querySelectorAll(".tilt-card").forEach((card) => {
    if (card.dataset.tiltBound) return;
    card.dataset.tiltBound = "1";
    card.addEventListener("mousemove", (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = `perspective(700px) rotateX(${(-y * 7).toFixed(1)}deg) rotateY(${(x * 7).toFixed(1)}deg) translateY(-4px)`;
    });
    card.addEventListener("mouseleave", () => { card.style.transform = ""; });
  });
}
attachTiltListeners();

// Programs & filter
const programGrid = document.getElementById("programGrid");
let programs = FALLBACK_PROGRAMS;
let activeFilter = "all";

function renderPrograms() {
  const items = activeFilter === "all" ? programs : programs.filter((p) => p.category === activeFilter);
  programGrid.innerHTML = items.map((p) => `
    <article class="program-card ${p.featured ? "featured" : ""}">
      <div class="program-number">${p.code}</div>
      <div class="program-icon">${p.icon}</div>
      <h3>${p.title}</h3>
      <p>${p.description}</p>
    </article>
  `).join("");
}

document.querySelectorAll(".filter-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    activeFilter = btn.dataset.filter;
    renderPrograms();
  });
});

// Trainers (Instant Live Add)
const trainerGrid = document.getElementById("trainerGrid");
const trainerCountStat = document.getElementById("trainerCountStat");
const addTrainerForm = document.getElementById("addTrainerForm");
const trainerStatus = document.getElementById("trainerStatus");
let trainers = FALLBACK_TRAINERS;

function readLocalTrainers() {
  try {
    const raw = localStorage.getItem(TRAINER_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return Array.isArray(parsed) && parsed.length ? parsed : FALLBACK_TRAINERS;
  } catch (_) {
    return FALLBACK_TRAINERS;
  }
}

function renderTrainers() {
  trainerGrid.innerHTML = trainers.map((t) => `
    <article class="trainer-card tilt-card">
      <div class="trainer-image">
        <img src="${t.image || FALLBACK_TRAINERS[0].image}" alt="${t.name}" />
      </div>
      <div class="trainer-info">
        <span>${(t.role || "COACH").toUpperCase()}</span>
        <h3>${t.name}</h3>
      </div>
    </article>
  `).join("");
  trainerCountStat.textContent = `${trainers.length}+`;
  attachTiltListeners();
}

addTrainerForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(addTrainerForm).entries());
  const payload = {
    name: String(data.name || "").trim(),
    role: String(data.role || "COACH").trim().toUpperCase(),
    image: String(data.image || "").trim() || FALLBACK_TRAINERS[0].image
  };
  if (!payload.name) return;

  // Optimistic instant UI update
  const tempId = Date.now();
  trainers = [...trainers, { id: tempId, ...payload }];
  renderTrainers();
  addTrainerForm.reset();

  try {
    const res = await fetch(`${API_BASE}/trainers`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error("offline");
    const saved = await res.json();
    trainers = trainers.map((t) => (t.id === tempId ? saved : t));
    renderTrainers();
    trainerStatus.textContent = `Added ${saved.name} immediately & saved to backend.`;
    trainerStatus.style.color = "#b8ff35";
  } catch (_) {
    localStorage.setItem(TRAINER_STORAGE_KEY, JSON.stringify(trainers));
    trainerStatus.textContent = `Added ${payload.name} immediately (offline localStorage).`;
    trainerStatus.style.color = "#ffd166";
  }
});

// Plan selection
const planSelect = document.getElementById("planSelect");
document.querySelectorAll(".select-plan-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    planSelect.value = btn.dataset.plan;
    document.getElementById("join").scrollIntoView({ behavior: "smooth" });
  });
});

// Memberships sync + fallback
const backendBadge = document.getElementById("backendBadge");
const joinForm = document.getElementById("joinForm");
const joinStatus = document.getElementById("joinStatus");
const membersBox = document.getElementById("membersBox");
const membersList = document.getElementById("membersList");
const refreshBtn = document.getElementById("refreshBtn");

function readLocalMembers() {
  try {
    const raw = localStorage.getItem(MEMBER_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (_) {
    return [];
  }
}

function renderMembers(list) {
  if (!list.length) { membersBox.hidden = true; return; }
  membersBox.hidden = false;
  membersList.innerHTML = list.slice(-5).reverse().map((m) => `<li><strong>#${m.id} ${m.name}</strong> · ${m.plan} · ${m.phone}</li>`).join("");
}

async function syncBackend() {
  try {
    const [pRes, tRes, mRes] = await Promise.all([
      fetch(`${API_BASE}/programs`),
      fetch(`${API_BASE}/trainers`),
      fetch(`${API_BASE}/memberships`)
    ]);
    if (!pRes.ok || !tRes.ok || !mRes.ok) throw new Error("offline");
    const [apiPrograms, apiTrainers, apiMembers] = await Promise.all([pRes.json(), tRes.json(), mRes.json()]);
    if (Array.isArray(apiPrograms) && apiPrograms.length) { programs = apiPrograms; renderPrograms(); }
    if (Array.isArray(apiTrainers) && apiTrainers.length) { trainers = apiTrainers; renderTrainers(); }
    backendBadge.textContent = "API Online";
    backendBadge.classList.add("online");
    renderMembers(Array.isArray(apiMembers) ? apiMembers : []);
  } catch (_) {
    backendBadge.textContent = "Offline Mode";
    backendBadge.classList.remove("online");
    trainers = readLocalTrainers();
    renderTrainers();
    renderMembers(readLocalMembers());
  }
}

joinForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const payload = Object.fromEntries(new FormData(joinForm).entries());
  try {
    const res = await fetch(`${API_BASE}/memberships`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error("failed");
    const saved = await res.json();
    joinStatus.textContent = `Saved in backend! Member #${saved.id}.`;
    joinStatus.style.color = "#b8ff35";
    joinForm.reset();
    await syncBackend();
  } catch (_) {
    const list = readLocalMembers();
    const record = { id: list.length + 1, ...payload };
    list.push(record);
    localStorage.setItem(MEMBER_STORAGE_KEY, JSON.stringify(list));
    joinStatus.textContent = `Offline — saved locally as Member #${record.id}.`;
    joinStatus.style.color = "#ffd166";
    joinForm.reset();
    renderMembers(list);
  }
});

refreshBtn.addEventListener("click", syncBackend);
document.getElementById("year").textContent = String(new Date().getFullYear());
renderPrograms();
renderTrainers();
syncBackend();
