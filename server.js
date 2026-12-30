const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, "..");
const MEMBERS_FILE = path.join(__dirname, "data", "memberships.json");
const TRAINERS_FILE = path.join(__dirname, "data", "trainers.json");

const PROGRAMS = [
  { code: "01", icon: "🏋️", category: "strength", title: "Strength Training", description: "Build functional strength, muscle mass, and performance.", featured: false },
  { code: "02", icon: "🔥", category: "cardio", title: "HIIT Training", description: "High-intensity sessions for endurance and fat burn.", featured: true },
  { code: "03", icon: "🧘", category: "mobility", title: "Yoga & Mobility", description: "Improve flexibility, balance, and recovery.", featured: false },
  { code: "04", icon: "🥊", category: "cardio", title: "Boxing Fitness", description: "Speed, coordination, and conditioning workouts.", featured: false }
];

const DEFAULT_TRAINERS = [
  { id: 1, name: "Alex Carter", role: "STRENGTH COACH", image: "https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?auto=format&fit=crop&w=700&q=85" },
  { id: 2, name: "Sarah Wilson", role: "FITNESS COACH", image: "https://images.unsplash.com/photo-1594381898411-846e7d193883?auto=format&fit=crop&w=700&q=85" },
  { id: 3, name: "Ryan Brooks", role: "HIIT SPECIALIST", image: "https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?auto=format&fit=crop&w=700&q=85" }
];

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8"
};

function readJsonArray(filePath, fallback = []) {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    const parsed = JSON.parse(fs.readFileSync(filePath, "utf8"));
    return Array.isArray(parsed) ? parsed : fallback;
  } catch (_) {
    return fallback;
  }
}

function writeJsonArray(filePath, list) {
  fs.writeFileSync(filePath, JSON.stringify(list, null, 2), "utf8");
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*"
  });
  res.end(JSON.stringify(data));
}

const server = http.createServer((req, res) => {
  const url = (req.url || "/").split("?")[0];

  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    });
    return res.end();
  }

  if (req.method === "GET" && url === "/api/programs") {
    return sendJson(res, 200, PROGRAMS);
  }

  if (req.method === "GET" && url === "/api/trainers") {
    const list = readJsonArray(TRAINERS_FILE, DEFAULT_TRAINERS);
    if (!fs.existsSync(TRAINERS_FILE)) writeJsonArray(TRAINERS_FILE, list);
    return sendJson(res, 200, list);
  }

  if (req.method === "POST" && url === "/api/trainers") {
    let raw = "";
    req.on("data", (chunk) => { raw += chunk; });
    req.on("end", () => {
      try {
        const body = JSON.parse(raw || "{}");
        if (!body.name) return sendJson(res, 400, { error: "name is required" });
        const list = readJsonArray(TRAINERS_FILE, DEFAULT_TRAINERS);
        const saved = {
          id: list.length ? Math.max(...list.map((x) => Number(x.id) || 0)) + 1 : 1,
          name: String(body.name).trim(),
          role: String(body.role || "COACH").trim().toUpperCase(),
          image: String(body.image || "").trim() || DEFAULT_TRAINERS[0].image,
          createdAt: new Date().toISOString()
        };
        list.push(saved);
        writeJsonArray(TRAINERS_FILE, list);
        return sendJson(res, 201, saved);
      } catch (_) {
        return sendJson(res, 400, { error: "Invalid JSON" });
      }
    });
    return;
  }

  if (req.method === "GET" && url === "/api/memberships") {
    return sendJson(res, 200, readJsonArray(MEMBERS_FILE, []));
  }

  if (req.method === "POST" && url === "/api/memberships") {
    let raw = "";
    req.on("data", (chunk) => { raw += chunk; });
    req.on("end", () => {
      try {
        const body = JSON.parse(raw || "{}");
        if (!body.name || !body.phone || !body.plan) {
          return sendJson(res, 400, { error: "name, phone, and plan are required" });
        }
        const list = readJsonArray(MEMBERS_FILE, []);
        const saved = {
          id: list.length + 1,
          name: String(body.name).trim(),
          phone: String(body.phone).trim(),
          plan: String(body.plan).trim(),
          createdAt: new Date().toISOString()
        };
        list.push(saved);
        writeJsonArray(MEMBERS_FILE, list);
        return sendJson(res, 201, saved);
      } catch (_) {
        return sendJson(res, 400, { error: "Invalid JSON" });
      }
    });
    return;
  }

  const safePath = url === "/" ? "index.html" : url.replace(/^\/+/, "");
  const filePath = path.join(PUBLIC_DIR, safePath);
  if (filePath.startsWith(PUBLIC_DIR) && fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
    return fs.createReadStream(filePath).pipe(res);
  }

  res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("Not Found");
});

server.listen(PORT, () => {
  console.log(`FitZone running at http://localhost:${PORT}`);
});
