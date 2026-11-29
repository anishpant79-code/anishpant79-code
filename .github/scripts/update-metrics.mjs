import fs from "node:fs";

const username = process.env.GITHUB_OWNER || "anishpant79-code";
const token = process.env.GITHUB_TOKEN || "";

const apiHeaders = {
  "User-Agent": "profile-metrics-updater",
  Accept: "application/vnd.github+json",
  ...(token ? { Authorization: `Bearer ${token}` } : {}),
};

async function fetchContributions() {
  const res = await fetch(`https://github.com/users/${username}/contributions`, {
    headers: { "User-Agent": "profile-metrics-updater" },
  });
  if (!res.ok) throw new Error(`Contributions HTTP ${res.status}`);
  const html = await res.text();
  const match = html.match(/([\d,]+)\s+contributions?\s+in\s+the\s+last\s+year/i);
  if (match) return match[1].replace(/,/g, "");
  return null;
}

async function fetchUserAndPRs() {
  const [userRes, prRes] = await Promise.all([
    fetch(`https://api.github.com/users/${username}`, { headers: apiHeaders }),
    fetch(`https://api.github.com/search/issues?q=author:${username}+type:pr`, { headers: apiHeaders }),
  ]);
  const user = userRes.ok ? await userRes.json() : null;
  const prs = prRes.ok ? await prRes.json() : null;
  return {
    repos: user?.public_repos ?? null,
    prs: prs?.total_count ?? null,
  };
}

function renderMetricsSvg({ theme, contributions, repos, prs }) {
  const dark = theme === "dark";
  const cardFill = dark ? "#1d2024" : "#f2f0ea";
  const cardStroke = dark ? "#2d3239" : "#e0ddd4";
  const accent = dark ? "#7ec296" : "#3f6b4e";
  const lblFill = dark ? "#faf8f3" : "#1c1917";
  const subFill = dark ? "#c4c4cc" : "#57534e";

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 108" width="840" height="108">
  <defs>
    <style>
      .num { font-family: ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; font-size: 30px; font-weight: 700; fill: ${accent}; }
      .lbl { font-family: ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; font-size: 14.5px; font-weight: 600; fill: ${lblFill}; }
      .sub { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12.5px; fill: ${subFill}; }
    </style>
  </defs>
  <rect x="1" y="2" width="198" height="102" rx="10" fill="${cardFill}" stroke="${cardStroke}" />
  <path d="M1 12 A10 10 0 0 1 11 2 H189 A10 10 0 0 1 199 12 V5 H1 Z" fill="${accent}" />
  <text x="18" y="43" class="num">${contributions}</text>
  <text x="18" y="67" class="lbl">Contributions</text>
  <text x="18" y="87" class="sub">last 12 months</text>

  <rect x="214" y="2" width="198" height="102" rx="10" fill="${cardFill}" stroke="${cardStroke}" />
  <path d="M214 12 A10 10 0 0 1 224 2 H402 A10 10 0 0 1 412 12 V5 H214 Z" fill="${accent}" />
  <text x="231" y="43" class="num">${repos}</text>
  <text x="231" y="67" class="lbl">Public Repos</text>
  <text x="231" y="87" class="sub">active builds</text>

  <rect x="427" y="2" width="198" height="102" rx="10" fill="${cardFill}" stroke="${cardStroke}" />
  <path d="M427 12 A10 10 0 0 1 437 2 H615 A10 10 0 0 1 625 12 V5 H427 Z" fill="${accent}" />
  <text x="444" y="43" class="num">${prs}</text>
  <text x="444" y="67" class="lbl">Pull Requests</text>
  <text x="444" y="87" class="sub">open source</text>

  <rect x="640" y="2" width="198" height="102" rx="10" fill="${cardFill}" stroke="${cardStroke}" />
  <path d="M640 12 A10 10 0 0 1 650 2 H828 A10 10 0 0 1 838 12 V5 H640 Z" fill="${accent}" />
  <text x="657" y="43" class="num">2</text>
  <text x="657" y="67" class="lbl">Achievements</text>
  <text x="657" y="87" class="sub">Pull Shark · YOLO</text>
</svg>
`;
}

const existingDark = fs.existsSync("assets/metrics-dark.svg")
  ? fs.readFileSync("assets/metrics-dark.svg", "utf8")
  : "";
const fallback = [...existingDark.matchAll(/class="num">([^<]+)</g)].map((m) => m[1]);

const contrib = (await fetchContributions().catch(() => null)) ?? fallback[0] ?? "54";
const { repos, prs } = await fetchUserAndPRs().catch(() => ({ repos: null, prs: null }));

const stats = {
  contributions: contrib,
  repos: repos ?? fallback[1] ?? "6",
  prs: prs ?? fallback[2] ?? "4",
};

fs.writeFileSync("assets/metrics-dark.svg", renderMetricsSvg({ theme: "dark", ...stats }));
fs.writeFileSync("assets/metrics-light.svg", renderMetricsSvg({ theme: "light", ...stats }));
console.log("Updated metrics:", stats);
