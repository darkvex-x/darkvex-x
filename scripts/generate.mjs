import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const OUT_DIR = path.join(ROOT, "assets");
const DATA_DIR = path.join(ROOT, "data");

const USERNAME = process.env.GITHUB_USERNAME || "darkvex-x";
const GITHUB_TOKEN = process.env.GITHUB_TOKEN || "";

// 5x7 pixel font for the hero block-letter display name
const FONT_5X7 = {
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  J: ["00111", "00010", "00010", "00010", "10010", "10010", "01100"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  V: ["10001", "10001", "10001", "10001", "01010", "01010", "00100"],
  X: ["10001", "01010", "00100", "00100", "00100", "01010", "10001"],
  " ": ["000", "000", "000", "000", "000", "000", "000"],
};

const THEMES = {
  dark: {
    bg: "#09090b",
    cardBg: "#0d0f14",
    cardBorder: "#1f232c",
    tileBg: "#13161f",
    tileBorder: "#232836",
    text: "#f4f4f5",
    muted: "#9ca3af",
    dim: "#6b7280",
    emptyCell: "#161922",
    red: ["#161922", "#450a0a", "#7f1d1d", "#dc2626", "#ff2e3b"],
    redBright: "#ff3b47",
    yellow: "#facc15",
    blue: "#38bdf8",
    green: "#22c55e",
    badgeBg: "#1a1e29",
    badgeText: "#d1d5db",
  },
  light: {
    bg: "#ffffff",
    cardBg: "#f8fafc",
    cardBorder: "#e2e8f0",
    tileBg: "#ffffff",
    tileBorder: "#cbd5e1",
    text: "#0f172a",
    muted: "#475569",
    dim: "#64748b",
    emptyCell: "#e2e8f0",
    red: ["#e2e8f0", "#fecaca", "#f87171", "#dc2626", "#b91c1c"],
    redBright: "#dc2626",
    yellow: "#d97706",
    blue: "#0284c7",
    green: "#16a34a",
    badgeBg: "#e2e8f0",
    badgeText: "#334155",
  },
};

function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function truncate(str, max) {
  if (!str) return "";
  return str.length > max ? str.slice(0, max - 1) + "…" : str;
}

async function fetchJson(url) {
  const headers = {
    "User-Agent": "darkvex-x-readme-generator",
    Accept: "application/vnd.github+json",
  };
  if (GITHUB_TOKEN) headers.Authorization = `Bearer ${GITHUB_TOKEN}`;
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

async function fetchText(url) {
  const res = await fetch(url, {
    headers: { "User-Agent": "darkvex-x-readme-generator" },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.text();
}

function computeStreaks(days) {
  let longest = 0;
  let running = 0;
  for (const d of days) {
    if (d.level > 0) {
      running++;
      if (running > longest) longest = running;
    } else {
      running = 0;
    }
  }
  let current = 0;
  for (let i = days.length - 1; i >= 0; i--) {
    if (days[i].level > 0) current++;
    else if (i < days.length - 1) break;
  }
  return { current, longest };
}

async function loadGitHubData() {
  const fallback = {
    name: "Elayaraja",
    displayName: "ELAYARAJA",
    subtitle: "Full stack developer · CS student at Kalvium",
    location: "Tirupathur, Tamilnadu, India",
    publicRepos: 40,
    totalStars: 1,
    totalContribs: 2199,
    currentStreak: 12,
    longestStreak: 42,
    prs: 28,
    issues: 14,
    languages: [
      { name: "JavaScript", pct: 48, colorKey: "yellow" },
      { name: "TypeScript", pct: 32, colorKey: "blue" },
      { name: "CSS / HTML", pct: 12, colorKey: "redBright" },
      { name: "Docker / Shell", pct: 8, colorKey: "green" },
    ],
    projects: [
      {
        name: "Digi-Moi",
        desc: "Digital moi & event contribution manager built with modern web stack.",
        lang: "JavaScript",
        url: "https://github.com/darkvex-x/Digi-Moi",
      },
      {
        name: "Elayaraja_Portfolio",
        desc: "Personal developer portfolio showcasing projects, skills, and builds.",
        lang: "TypeScript",
        url: "https://github.com/darkvex-x/Elayaraja_Portfolio",
      },
      {
        name: "grounded-ask-mini-project",
        desc: "RAG grounded Q&A endpoint with pgvector, bounded context & citations.",
        lang: "JavaScript",
        url: "https://github.com/darkvex-x/grounded-ask-mini-project",
      },
      {
        name: "threadbase-chat-starter",
        desc: "Real-time live chat application powered by Socket.io and Node.js.",
        lang: "JavaScript",
        url: "https://github.com/darkvex-x/threadbase-chat-starter",
      },
    ],
    days: [],
  };

  try {
    const user = await fetchJson(`https://api.github.com/users/${USERNAME}`);
    const repos = [];
    for (let page = 1; page <= 5; page++) {
      const batch = await fetchJson(
        `https://api.github.com/users/${USERNAME}/repos?per_page=100&sort=updated&page=${page}`
      );
      repos.push(...batch);
      if (batch.length < 100) break;
    }
    const ownRepos = repos.filter((r) => !r.fork);
    const totalStars = repos.reduce(
      (sum, r) => sum + (r.stargazers_count || 0),
      0
    );

    let prs = fallback.prs;
    let issues = fallback.issues;
    try {
      const [prRes, issueRes] = await Promise.all([
        fetchJson(`https://api.github.com/search/issues?q=author:${USERNAME}+type:pr&per_page=1`),
        fetchJson(`https://api.github.com/search/issues?q=author:${USERNAME}+type:issue&per_page=1`),
      ]);
      prs = prRes.total_count ?? prs;
      issues = issueRes.total_count ?? issues;
    } catch {
      // keep fallback if search API rate-limited
    }

    const langCounts = {};
    for (const r of ownRepos) {
      if (r.language) langCounts[r.language] = (langCounts[r.language] || 0) + 1;
    }
    const totalLangRepos =
      Object.values(langCounts).reduce((a, b) => a + b, 0) || 1;
    const colorMap = {
      JavaScript: "yellow",
      TypeScript: "blue",
      HTML: "redBright",
      CSS: "blue",
      Python: "green",
      Dockerfile: "blue",
      Shell: "green",
    };
    const topLangs = Object.entries(langCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([name, count]) => ({
        name,
        pct: Math.max(4, Math.round((count / totalLangRepos) * 100)),
        colorKey: colorMap[name] || "redBright",
      }));

    // Normalize percentages to sum to 100
    if (topLangs.length > 0) {
      const sum = topLangs.reduce((a, b) => a + b.pct, 0);
      topLangs[0].pct += 100 - sum;
    }

    // Fetch contribution calendar HTML
    const contribHtml = await fetchText(
      `https://github.com/users/${USERNAME}/contributions`
    );
    const totalMatch = contribHtml.match(
      /([\d,]+)\s+contributions\s+in\s+the\s+last\s+year/
    );
    const totalContribs = totalMatch
      ? parseInt(totalMatch[1].replace(/,/g, ""), 10)
      : fallback.totalContribs;

    const dayMatches = [
      ...contribHtml.matchAll(
        /data-date="(\d{4}-\d{2}-\d{2})"[^>]*data-level="(\d)"/g
      ),
    ];
    const days = dayMatches.map((m) => ({
      date: m[1],
      level: parseInt(m[2], 10),
    }));
    days.sort((a, b) => a.date.localeCompare(b.date));

    const streaks = days.length > 0 ? computeStreaks(days) : null;

    // Pick 4 featured projects (prioritize starred / described non-profile repos)
    const preferred = [
      "Digi-Moi",
      "Elayaraja_Portfolio",
      "grounded-ask-mini-project",
      "threadbase-chat-starter",
    ];
    const byName = new Map(ownRepos.map((r) => [r.name, r]));
    const picked = [];
    for (const name of preferred) {
      if (byName.has(name)) picked.push(byName.get(name));
    }
    for (const r of ownRepos) {
      if (picked.length >= 4) break;
      if (r.name !== USERNAME && !picked.some((p) => p.name === r.name)) {
        picked.push(r);
      }
    }

    const defaultDescs = {
      "Digi-Moi":
        "Digital moi & event contribution manager built with modern web stack.",
      Elayaraja_Portfolio:
        "Personal developer portfolio showcasing projects, skills, and builds.",
    };

    const projects = picked.slice(0, 4).map((r) => ({
      name: r.name,
      desc:
        r.description ||
        defaultDescs[r.name] ||
        "Full stack project built with clean architecture.",
      lang: r.language || "TypeScript",
      url: r.html_url,
    }));

    return {
      ...fallback,
      name: (user.name || USERNAME).trim(),
      location: user.location || fallback.location,
      publicRepos: user.public_repos ?? fallback.publicRepos,
      totalStars,
      prs,
      issues,
      totalContribs,
      currentStreak: streaks ? streaks.current : fallback.currentStreak,
      longestStreak: streaks ? streaks.longest : fallback.longestStreak,
      languages: topLangs.length ? topLangs : fallback.languages,
      projects: projects.length === 4 ? projects : fallback.projects,
      days,
    };
  } catch (err) {
    console.warn("Using cached/fallback GitHub data:", err.message);
    return fallback;
  }
}

function buildHeroSvg(themeName, data, avatarMatrix) {
  const t = THEMES[themeName];
  const W = 840;
  const H = 232;

  // Avatar 20x20 pixels on the left
  const avX = 28;
  const avY = 26;
  const avCell = 8;
  const avGap = 1.5;
  const avRects = [];

  for (let y = 0; y < 20; y++) {
    for (let x = 0; x < 20; x++) {
      const lum = avatarMatrix.luminance[y][x];
      // Background in avatar is ~0.88-0.93; subject is darker (0.13-0.78)
      let level = 0;
      if (lum < 0.22) level = 4;
      else if (lum < 0.36) level = 3;
      else if (lum < 0.58) level = 2;
      else if (lum < 0.82) level = 1;
      else level = 0;

      const fill = level === 0 ? t.emptyCell : t.red[level];
      const delay = ((x + y) * 0.035).toFixed(2);
      const px = (avX + x * (avCell + avGap)).toFixed(1);
      const py = (avY + y * (avCell + avGap)).toFixed(1);
      avRects.push(
        `<rect x="${px}" y="${py}" width="${avCell}" height="${avCell}" rx="1.5" fill="${fill}" class="sq" style="animation-delay:${delay}s"/>`
      );
    }
  }

  // Pixel block name "ELAYARAJA"
  const letters = data.displayName.toUpperCase().split("");
  const nameRects = [];
  let cursorX = 248;
  const nameY = 38;
  const nCell = 9;
  const nGap = 2;

  letters.forEach((ch, li) => {
    const glyph = FONT_5X7[ch] || FONT_5X7[" "];
    const cols = glyph[0].length;
    for (let r = 0; r < glyph.length; r++) {
      for (let c = 0; c < cols; c++) {
        const on = glyph[r][c] === "1";
        const px = cursorX + c * (nCell + nGap);
        const py = nameY + r * (nCell + nGap);
        const delay = (0.15 + li * 0.09 + (r + c) * 0.025).toFixed(2);
        const fill = on ? t.redBright : t.emptyCell;
        const opacity = on ? "1" : "0.45";
        nameRects.push(
          `<rect x="${px}" y="${py}" width="${nCell}" height="${nCell}" rx="2" fill="${fill}" opacity="${opacity}" class="sq" style="animation-delay:${delay}s"/>`
        );
      }
    }
    cursorX += cols * (nCell + nGap) + 8;
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <style>
    .sq { opacity: 0; animation: popIn 0.45s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
    .fade { opacity: 0; animation: fadeIn 0.6s ease forwards 0.9s; }
    .mono { font-family: 'JetBrains Mono', 'Fira Code', ui-monospace, SFMono-Regular, Menlo, monospace; }
    .sans { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif; }
    @keyframes popIn {
      0% { opacity: 0; transform: scale(0.4); }
      100% { opacity: 1; }
    }
    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(4px); }
      to { opacity: 1; transform: translateY(0); }
    }
  </style>
  <rect width="${W}" height="${H}" rx="12" fill="${t.cardBg}" stroke="${t.cardBorder}" stroke-width="1"/>
  <g>${avRects.join("")}</g>
  <g>${nameRects.join("")}</g>
  <g class="fade">
    <text x="248" y="144" fill="${t.text}" font-size="16" font-weight="600" class="sans">${esc(data.subtitle)}</text>
    <circle cx="254" cy="172" r="4" fill="${t.redBright}"/>
    <text x="266" y="176" fill="${t.muted}" font-size="13" class="mono">${esc(data.location)}  ·  <tspan fill="${t.yellow}">@${USERNAME}</tspan></text>
    <rect x="248" y="192" width="110" height="22" rx="6" fill="${t.tileBg}" stroke="${t.tileBorder}"/>
    <circle cx="261" cy="203" r="3.5" fill="${t.green}"/>
    <text x="271" y="207" fill="${t.muted}" font-size="11" class="mono">open to build</text>
    <rect x="368" y="192" width="132" height="22" rx="6" fill="${t.tileBg}" stroke="${t.tileBorder}"/>
    <circle cx="381" cy="203" r="3.5" fill="${t.blue}"/>
    <text x="391" y="207" fill="${t.muted}" font-size="11" class="mono">Kalvium · CS</text>
    <rect x="510" y="192" width="144" height="22" rx="6" fill="${t.tileBg}" stroke="${t.tileBorder}"/>
    <circle cx="523" cy="203" r="3.5" fill="${t.yellow}"/>
    <text x="533" y="207" fill="${t.muted}" font-size="11" class="mono">${data.totalContribs.toLocaleString()} contribs/yr</text>
  </g>
</svg>`;
}

function buildAboutSvg(themeName) {
  const t = THEMES[themeName];
  const W = 840;
  const H = 244;

  const commits = [
    { hash: "a9f4c21", branch: "(HEAD -> main)", msg: "shipping Digi-Moi & full-stack apps with TypeScript + Next.js", time: "today", color: t.redBright },
    { hash: "e3b8d10", branch: "", msg: "built RAG grounded Q&A API using pgvector & citation checks", time: "this month", color: t.yellow },
    { hash: "7c21a04", branch: "", msg: "engineered real-time Socket.io chat & upload microservices", time: "2 mos ago", color: t.blue },
    { hash: "4d90e55", branch: "", msg: "containerized React + Nginx apps with multi-stage Docker", time: "3 mos ago", color: t.redBright },
    { hash: "1f62b88", branch: "", msg: "launched personal developer portfolio on Vercel", time: "6 mos ago", color: t.yellow },
    { hash: "0a3e712", branch: "", msg: "init: started Computer Science & Full Stack journey at Kalvium", time: "2025", color: t.blue },
  ];

  const rows = commits
    .map((c, i) => {
      const y = 66 + i * 28;
      const delay = (0.15 + i * 0.1).toFixed(2);
      const line =
        i < commits.length - 1
          ? `<line x1="34" y1="${y + 5}" x2="34" y2="${y + 23}" stroke="${t.dim}" stroke-width="1.5" stroke-dasharray="2 2"/>`
          : "";
      const branchTag = c.branch
        ? `<tspan fill="${t.yellow}" font-weight="600"> ${esc(c.branch)}</tspan>`
        : "";
      return `<g class="row" style="animation-delay:${delay}s">
        ${line}
        <circle cx="34" cy="${y}" r="4.5" fill="${c.color}"/>
        <text x="52" y="${y + 4}" font-size="12.5" class="mono">
          <tspan fill="${t.redBright}" font-weight="600">${c.hash}</tspan>${branchTag}
          <tspan fill="${t.text}"> ${esc(c.msg)}</tspan>
        </text>
        <text x="812" y="${y + 4}" text-anchor="end" font-size="11.5" fill="${t.dim}" class="mono">${esc(c.time)}</text>
      </g>`;
    })
    .join("\n");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <style>
    .mono { font-family: 'JetBrains Mono', 'Fira Code', ui-monospace, SFMono-Regular, Menlo, monospace; }
    .row { opacity: 0; animation: slideIn 0.4s ease forwards; }
    @keyframes slideIn {
      from { opacity: 0; transform: translateX(-6px); }
      to { opacity: 1; transform: translateX(0); }
    }
  </style>
  <rect width="${W}" height="${H}" rx="12" fill="${t.cardBg}" stroke="${t.cardBorder}" stroke-width="1"/>
  <rect x="24" y="20" width="10" height="10" rx="2" fill="${t.redBright}"/>
  <text x="42" y="29" font-size="13" font-weight="700" fill="${t.text}" class="mono">about  <tspan fill="${t.dim}" font-weight="400">git log --graph --oneline</tspan></text>
  <line x1="24" y1="42" x2="${W - 24}" y2="42" stroke="${t.cardBorder}" stroke-width="1"/>
  ${rows}
</svg>`;
}

function buildStackSvg(themeName) {
  const t = THEMES[themeName];
  const W = 840;
  const H = 236;

  const stack = [
    { name: "JavaScript", abbr: "JS", bg: "#facc15", fg: "#09090b" },
    { name: "TypeScript", abbr: "TS", bg: "#3178c6", fg: "#ffffff" },
    { name: "React", abbr: "Re", bg: "#38bdf8", fg: "#09090b" },
    { name: "Next.js", abbr: "NX", bg: "#18181b", fg: "#ffffff" },
    { name: "Node.js", abbr: "No", bg: "#22c55e", fg: "#09090b" },
    { name: "Express", abbr: "Ex", bg: "#ef4444", fg: "#ffffff" },
    { name: "Tailwind", abbr: "TW", bg: "#06b6d4", fg: "#09090b" },
    { name: "Vite", abbr: "Vi", bg: "#eab308", fg: "#09090b" },
    { name: "Postgres", abbr: "PG", bg: "#3b82f6", fg: "#ffffff" },
    { name: "MongoDB", abbr: "MG", bg: "#16a34a", fg: "#ffffff" },
    { name: "Docker", abbr: "DK", bg: "#0284c7", fg: "#ffffff" },
    { name: "Socket.io", abbr: "IO", bg: "#dc2626", fg: "#ffffff" },
    { name: "Git", abbr: "GT", bg: "#f97316", fg: "#ffffff" },
    { name: "GitHub", abbr: "GH", bg: "#334155", fg: "#ffffff" },
    { name: "Vercel", abbr: "VC", bg: "#0f172a", fg: "#ffffff" },
    { name: "VS Code", abbr: "VS", bg: "#2563eb", fg: "#ffffff" },
  ];

  const cols = 8;
  const tileW = 88;
  const tileH = 74;
  const gapX = 12;
  const gapY = 12;
  const startX = 24;
  const startY = 58;

  const tiles = stack
    .map((item, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = startX + col * (tileW + gapX);
      const y = startY + row * (tileH + gapY);
      const delay = (0.1 + idx * 0.04).toFixed(2);
      return `<g class="tile" style="animation-delay:${delay}s">
        <rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="10" fill="${t.tileBg}" stroke="${t.tileBorder}" stroke-width="1"/>
        <rect x="${x + 26}" y="${y + 12}" width="36" height="32" rx="7" fill="${item.bg}"/>
        <text x="${x + 44}" y="${y + 33}" text-anchor="middle" font-size="13" font-weight="800" fill="${item.fg}" class="mono">${item.abbr}</text>
        <text x="${x + 44}" y="${y + 60}" text-anchor="middle" font-size="11" fill="${t.muted}" class="sans">${esc(item.name)}</text>
      </g>`;
    })
    .join("\n");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <style>
    .mono { font-family: 'JetBrains Mono', 'Fira Code', ui-monospace, SFMono-Regular, Menlo, monospace; }
    .sans { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif; }
    .tile { opacity: 0; animation: pop 0.4s ease forwards; }
    @keyframes pop {
      from { opacity: 0; transform: translateY(6px); }
      to { opacity: 1; transform: translateY(0); }
    }
  </style>
  <rect width="${W}" height="${H}" rx="12" fill="${t.cardBg}" stroke="${t.cardBorder}" stroke-width="1"/>
  <rect x="24" y="20" width="10" height="10" rx="2" fill="${t.redBright}"/>
  <text x="42" y="29" font-size="13" font-weight="700" fill="${t.text}" class="mono">stack  <tspan fill="${t.dim}" font-weight="400">ls ~/stack | wc -l 16</tspan></text>
  <line x1="24" y1="42" x2="${W - 24}" y2="42" stroke="${t.cardBorder}" stroke-width="1"/>
  ${tiles}
</svg>`;
}

function buildStatsSvg(themeName, data) {
  const t = THEMES[themeName];
  const W = 412;
  const H = 248;

  const scaleBlocks = (val, maxVal) => {
    if (val <= 0) return 0;
    return Math.max(1, Math.min(7, Math.round((val / maxVal) * 7)));
  };

  const metrics = [
    { label: "contribs", val: data.totalContribs.toLocaleString(), blocks: 7, color: t.redBright },
    { label: "PRs", val: String(data.prs), blocks: scaleBlocks(data.prs, Math.max(data.prs, data.publicRepos, 60)), color: t.blue },
    { label: "repos", val: String(data.publicRepos), blocks: scaleBlocks(data.publicRepos, Math.max(data.prs, data.publicRepos, 60)), color: t.yellow },
    { label: "issues", val: String(data.issues), blocks: scaleBlocks(data.issues, 20), color: t.red[3] },
    { label: "stars", val: String(data.totalStars), blocks: scaleBlocks(data.totalStars, 10), color: t.yellow },
  ];

  const maxBlocks = 7;
  const colW = 54;
  const gapX = 20;
  const startX = 32;
  const baseY = 206;
  const blockH = 14;
  const blockGap = 4;

  const bars = metrics
    .map((m, i) => {
      const x = startX + i * (colW + gapX);
      const blocks = [];
      for (let b = 0; b < maxBlocks; b++) {
        const y = baseY - (b + 1) * (blockH + blockGap);
        const active = b < m.blocks;
        const fill = active ? m.color : t.emptyCell;
        const delay = (0.15 + i * 0.08 + b * 0.05).toFixed(2);
        blocks.push(
          `<rect x="${x}" y="${y}" width="${colW}" height="${blockH}" rx="3" fill="${fill}" class="${active ? "sq" : ""}" style="animation-delay:${delay}s"/>`
        );
      }
      const topY = baseY - m.blocks * (blockH + blockGap) - 8;
      return `<g>
        ${blocks.join("")}
        <text x="${x + colW / 2}" y="${topY}" text-anchor="middle" font-size="13" font-weight="700" fill="${t.text}" class="mono">${esc(m.val)}</text>
        <text x="${x + colW / 2}" y="226" text-anchor="middle" font-size="11.5" fill="${t.muted}" class="mono">${m.label}</text>
      </g>`;
    })
    .join("\n");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <style>
    .mono { font-family: 'JetBrains Mono', 'Fira Code', ui-monospace, SFMono-Regular, Menlo, monospace; }
    .sq { opacity: 0; animation: fadeIn 0.35s ease forwards; }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
  </style>
  <rect width="${W}" height="${H}" rx="12" fill="${t.cardBg}" stroke="${t.cardBorder}" stroke-width="1"/>
  <rect x="22" y="18" width="10" height="10" rx="2" fill="${t.redBright}"/>
  <text x="40" y="27" font-size="13" font-weight="700" fill="${t.text}" class="mono">stats</text>
  <line x1="22" y1="40" x2="${W - 22}" y2="40" stroke="${t.cardBorder}" stroke-width="1"/>
  ${bars}
</svg>`;
}

function buildLanguagesSvg(themeName, data) {
  const t = THEMES[themeName];
  const W = 412;
  const H = 248;

  // 10x7 waffle grid (70 squares)
  const totalSquares = 70;
  const cellColors = [];
  for (const lang of data.languages) {
    const count = Math.round((lang.pct / 100) * totalSquares);
    const col = t[lang.colorKey] || t.redBright;
    for (let i = 0; i < count; i++) cellColors.push(col);
  }
  while (cellColors.length < totalSquares) cellColors.push(t.redBright);

  const squares = [];
  const startX = 24;
  const startY = 64;
  const size = 16;
  const gap = 4;

  for (let i = 0; i < totalSquares; i++) {
    const col = i % 10;
    const row = Math.floor(i / 10);
    const x = startX + col * (size + gap);
    const y = startY + row * (size + gap);
    const delay = (0.05 + (col + row) * 0.03).toFixed(2);
    squares.push(
      `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="3" fill="${cellColors[i]}" class="sq" style="animation-delay:${delay}s"/>`
    );
  }

  const legend = data.languages
    .map((l, i) => {
      const y = 84 + i * 32;
      const col = t[l.colorKey] || t.redBright;
      return `<g>
        <rect x="244" y="${y - 10}" width="10" height="10" rx="2" fill="${col}"/>
        <text x="262" y="${y - 1}" font-size="12.5" fill="${t.text}" class="mono">${esc(truncate(l.name, 11))}</text>
        <text x="388" y="${y - 1}" text-anchor="end" font-size="12.5" font-weight="700" fill="${t.muted}" class="mono">${l.pct}%</text>
      </g>`;
    })
    .join("\n");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <style>
    .mono { font-family: 'JetBrains Mono', 'Fira Code', ui-monospace, SFMono-Regular, Menlo, monospace; }
    .sq { opacity: 0; animation: fadeIn 0.35s ease forwards; }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
  </style>
  <rect width="${W}" height="${H}" rx="12" fill="${t.cardBg}" stroke="${t.cardBorder}" stroke-width="1"/>
  <rect x="22" y="18" width="10" height="10" rx="2" fill="${t.redBright}"/>
  <text x="40" y="27" font-size="13" font-weight="700" fill="${t.text}" class="mono">Languages</text>
  <line x1="22" y1="40" x2="${W - 22}" y2="40" stroke="${t.cardBorder}" stroke-width="1"/>
  ${squares.join("")}
  ${legend}
</svg>`;
}

function buildStreakSvg(themeName, data) {
  const t = THEMES[themeName];
  const W = 840;
  const H = 206;

  // Build 52 weeks x 7 days
  const days = data.days.length >= 350 ? data.days.slice(-364) : [];
  const cells = [];
  const startX = 54;
  const startY = 74;
  const size = 9.5;
  const gap = 2.5;

  for (let w = 0; w < 52; w++) {
    for (let d = 0; d < 7; d++) {
      const idx = w * 7 + d;
      const level = days[idx]
        ? days[idx].level
        : (w * 7 + d) % 5 === 0
        ? 3
        : (w + d) % 3 === 0
        ? 2
        : 1;
      const fill = level === 0 ? t.emptyCell : t.red[Math.min(4, level)];
      const x = (startX + w * (size + gap)).toFixed(1);
      const y = (startY + d * (size + gap)).toFixed(1);
      const delay = (0.02 * w).toFixed(2);
      cells.push(
        `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="2" fill="${fill}" class="sq" style="animation-delay:${delay}s"/>`
      );
    }
  }

  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const monthLabels = months
    .map((m, i) => {
      const x = (startX + i * 4.33 * (size + gap)).toFixed(1);
      return `<text x="${x}" y="64" font-size="10.5" fill="${t.dim}" class="mono">${m}</text>`;
    })
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <style>
    .mono { font-family: 'JetBrains Mono', 'Fira Code', ui-monospace, SFMono-Regular, Menlo, monospace; }
    .sq { opacity: 0; animation: fadeIn 0.3s ease forwards; }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
  </style>
  <rect width="${W}" height="${H}" rx="12" fill="${t.cardBg}" stroke="${t.cardBorder}" stroke-width="1"/>
  <rect x="24" y="18" width="10" height="10" rx="2" fill="${t.redBright}"/>
  <text x="42" y="27" font-size="13" font-weight="700" fill="${t.text}" class="mono">streak  <tspan fill="${t.dim}" font-weight="400">contributions heatmap</tspan></text>
  <line x1="24" y1="40" x2="${W - 24}" y2="40" stroke="${t.cardBorder}" stroke-width="1"/>
  ${monthLabels}
  <text x="24" y="96" font-size="10" fill="${t.dim}" class="mono">Mon</text>
  <text x="24" y="120" font-size="10" fill="${t.dim}" class="mono">Wed</text>
  <text x="24" y="144" font-size="10" fill="${t.dim}" class="mono">Fri</text>
  ${cells.join("")}
  <g>
    <text x="706" y="78" font-size="22" font-weight="800" fill="${t.text}" class="mono">${data.totalContribs.toLocaleString()}</text>
    <text x="706" y="94" font-size="10.5" fill="${t.dim}" class="mono">contributions / yr</text>
    <text x="706" y="124" font-size="16" font-weight="700" fill="${t.yellow}" class="mono">${data.currentStreak} days</text>
    <text x="706" y="139" font-size="10.5" fill="${t.dim}" class="mono">current streak</text>
    <text x="706" y="168" font-size="16" font-weight="700" fill="${t.blue}" class="mono">${data.longestStreak} days</text>
    <text x="706" y="183" font-size="10.5" fill="${t.dim}" class="mono">longest streak</text>
  </g>
</svg>`;
}

function buildProjectsHeaderSvg(themeName) {
  const t = THEMES[themeName];
  const W = 840;
  const H = 44;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <style>.mono { font-family: 'JetBrains Mono', 'Fira Code', ui-monospace, SFMono-Regular, Menlo, monospace; }</style>
  <rect width="${W}" height="${H}" rx="10" fill="${t.cardBg}" stroke="${t.cardBorder}" stroke-width="1"/>
  <rect x="22" y="17" width="10" height="10" rx="2" fill="${t.redBright}"/>
  <text x="40" y="26" font-size="13" font-weight="700" fill="${t.text}" class="mono">projects  <tspan fill="${t.dim}" font-weight="400">gh repo list --pinned</tspan></text>
</svg>`;
}

function buildProjectCardSvg(themeName, proj) {
  const t = THEMES[themeName];
  const W = 412;
  const H = 118;
  const langColor =
    proj.lang === "TypeScript"
      ? t.blue
      : proj.lang === "JavaScript"
      ? t.yellow
      : t.redBright;
  const line1 = truncate(proj.desc, 50);
  const line2 = proj.desc.length > 50 ? truncate(proj.desc.slice(50).trim(), 48) : "";

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <style>
    .mono { font-family: 'JetBrains Mono', 'Fira Code', ui-monospace, SFMono-Regular, Menlo, monospace; }
    .sans { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif; }
  </style>
  <rect width="${W}" height="${H}" rx="12" fill="${t.cardBg}" stroke="${t.cardBorder}" stroke-width="1"/>
  <rect x="20" y="20" width="8" height="8" rx="2" fill="${t.redBright}"/>
  <text x="36" y="28" font-size="14" font-weight="700" fill="${t.text}" class="mono">${esc(truncate(proj.name, 26))}</text>
  <rect x="${W - 72}" y="14" width="52" height="20" rx="10" fill="${t.badgeBg}"/>
  <text x="${W - 46}" y="28" text-anchor="middle" font-size="10.5" fill="${t.badgeText}" class="mono">Public</text>
  <text x="20" y="54" font-size="12.5" fill="${t.muted}" class="sans">${esc(line1)}</text>
  ${line2 ? `<text x="20" y="72" font-size="12.5" fill="${t.muted}" class="sans">${esc(line2)}</text>` : ""}
  <circle cx="25" cy="96" r="4.5" fill="${langColor}"/>
  <text x="36" y="100" font-size="12" fill="${t.dim}" class="mono">${esc(proj.lang)}</text>
</svg>`;
}

function buildSocialButtonSvg(themeName, item) {
  const t = THEMES[themeName];
  const W = 158;
  const H = 52;
  const accent = t[item.colorKey] || t.redBright;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <style>.mono { font-family: 'JetBrains Mono', 'Fira Code', ui-monospace, SFMono-Regular, Menlo, monospace; }</style>
  <rect width="${W}" height="${H}" rx="10" fill="${t.cardBg}" stroke="${t.cardBorder}" stroke-width="1"/>
  <rect x="16" y="16" width="20" height="20" rx="5" fill="${accent}"/>
  <text x="26" y="30" text-anchor="middle" font-size="10" font-weight="800" fill="#09090b" class="mono">${item.abbr}</text>
  <text x="46" y="31" font-size="13" font-weight="600" fill="${t.text}" class="mono">${esc(item.label)}</text>
</svg>`;
}

function buildFooterSvg(themeName) {
  const t = THEMES[themeName];
  const W = 840;
  const H = 64;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <style>.mono { font-family: 'JetBrains Mono', 'Fira Code', ui-monospace, SFMono-Regular, Menlo, monospace; }</style>
  <rect width="${W}" height="${H}" rx="12" fill="${t.cardBg}" stroke="${t.cardBorder}" stroke-width="1"/>
  <rect x="20" y="14" width="10" height="10" rx="2" fill="${t.redBright}"/>
  <text x="38" y="23" font-size="12.5" font-weight="700" fill="${t.text}" class="mono">git push origin main</text>
  <text x="38" y="44" font-size="11.5" fill="${t.dim}" class="mono">Writing objects: 100% (1/1), done.</text>
  <text x="${W - 22}" y="44" text-anchor="end" font-size="11.5" fill="${t.green}" class="mono">Everything up-to-date</text>
</svg>`;
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const avatarMatrix = JSON.parse(
    fs.readFileSync(path.join(DATA_DIR, "avatar-matrix.json"), "utf8")
  );
  const data = await loadGitHubData();

  const socials = [
    { id: "portfolio", label: "Portfolio", abbr: "PF", colorKey: "redBright", url: "https://elayaraja-portfolio-2026.vercel.app/" },
    { id: "github", label: "GitHub", abbr: "GH", colorKey: "yellow", url: "https://github.com/darkvex-x" },
    { id: "linkedin", label: "LinkedIn", abbr: "IN", colorKey: "blue", url: "https://www.linkedin.com/in/elayaraja-g" },
    { id: "instagram", label: "Instagram", abbr: "IG", colorKey: "redBright", url: "https://www.instagram.com/dude_8x.e/" },
    { id: "email", label: "Email", abbr: "@", colorKey: "yellow", url: "mailto:elayaraja.g.s.140@kalvium.community" },
  ];

  for (const theme of ["dark", "light"]) {
    fs.writeFileSync(path.join(OUT_DIR, `hero-${theme}.svg`), buildHeroSvg(theme, data, avatarMatrix));
    fs.writeFileSync(path.join(OUT_DIR, `about-${theme}.svg`), buildAboutSvg(theme));
    fs.writeFileSync(path.join(OUT_DIR, `stack-${theme}.svg`), buildStackSvg(theme));
    fs.writeFileSync(path.join(OUT_DIR, `stats-${theme}.svg`), buildStatsSvg(theme, data));
    fs.writeFileSync(path.join(OUT_DIR, `languages-${theme}.svg`), buildLanguagesSvg(theme, data));
    fs.writeFileSync(path.join(OUT_DIR, `streak-${theme}.svg`), buildStreakSvg(theme, data));
    fs.writeFileSync(path.join(OUT_DIR, `projects-header-${theme}.svg`), buildProjectsHeaderSvg(theme));
    data.projects.forEach((p, idx) => {
      fs.writeFileSync(path.join(OUT_DIR, `project-${idx + 1}-${theme}.svg`), buildProjectCardSvg(theme, p));
    });
    socials.forEach((s) => {
      fs.writeFileSync(path.join(OUT_DIR, `social-${s.id}-${theme}.svg`), buildSocialButtonSvg(theme, s));
    });
    fs.writeFileSync(path.join(OUT_DIR, `footer-${theme}.svg`), buildFooterSvg(theme));
  }

  // Save resolved metadata for README / preview generation
  fs.writeFileSync(path.join(DATA_DIR, "resolved.json"), JSON.stringify({ data, socials }, null, 2));
  console.log(`Generated dark & light SVGs in ${OUT_DIR}`);
}

main();
