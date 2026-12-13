#!/usr/bin/env node
// 每日由 GitHub Actions 调用：拉真实数据，重生成 assets/achievements.svg。
// 数字不再写死，避免「截至某日」越放越不准。
import { writeFileSync } from 'node:fs';

const USER = 'OldBulls';
const TOKEN = process.env.GITHUB_TOKEN || '';
const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'achievements-card' };
if (TOKEN) headers.Authorization = `Bearer ${TOKEN}`;

const q = (s) => `https://api.github.com${s}`;

async function j(url) {
  const r = await fetch(url, { headers });
  if (!r.ok) throw new Error(`${url} -> ${r.status}`);
  return r.json();
}

const [user, repos] = await Promise.all([
  j(q(`/graphql`)).catch(() => null), // 占位，下面用 REST 兜底
  j(q(`/users/${USER}/repos?per_page=100&type=owner`)),
]);

const stars = repos.reduce((s, r) => s + (r.stargazers_count || 0), 0);
const publicRepos = repos.length;
const langs = [...new Set(repos.map((r) => r.language).filter(Boolean))].length;
const updated = repos
  .slice()
  .sort((a, b) => new Date(b.pushed_at) - new Date(a.pushed_at))
  .slice(0, 1)[0];

// 近一年提交：用 search commits 近似（公开仓库）
let commits = null;
try {
  const since = new Date(Date.now() - 365 * 864e5).toISOString().slice(0, 10);
  const res = await j(q(`/search/commits?q=author:${USER}+author-date:>=${since}&per_page=1`));
  commits = res.total_count ?? null;
} catch { /* 忽略：搜索接口偶发限流 */ }

const today = new Date().toISOString().slice(0, 10);
const n = (v) => (v == null ? '—' : String(v));

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="240" viewBox="0 0 1200 240" role="img" aria-label="OldBulls 成就卡">
  <defs><linearGradient id="abg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#FFFFFF"/><stop offset="100%" stop-color="#FBF3EF"/></linearGradient></defs>
  <rect x="0.5" y="0.5" width="1199" height="239" rx="20" fill="url(#abg)" stroke="#EADFD6"/>
  <text x="40" y="46" font-family="PingFang SC, Microsoft YaHei, Noto Sans SC, sans-serif" font-size="20" font-weight="800" fill="#1A1512">🏆 成就卡</text>
  <text x="1160" y="46" text-anchor="end" font-family="PingFang SC, Microsoft YaHei, Noto Sans SC, sans-serif" font-size="14" fill="#9A9189">每日自动更新 · ${today}</text>
  <g font-family="PingFang SC, Microsoft YaHei, Noto Sans SC, sans-serif">
    <g transform="translate(40,80)"><text y="44" font-size="44" font-weight="800" fill="#CC463C">${n(stars)}</text><text y="72" font-size="14" fill="#8A8078">累计 Stars</text></g>
    <g transform="translate(300,80)"><text y="44" font-size="44" font-weight="800" fill="#5663DC">${n(publicRepos)}</text><text y="72" font-size="14" fill="#8A8078">公开仓库</text></g>
    <g transform="translate(560,80)"><text y="44" font-size="44" font-weight="800" fill="#2F6B3B">${n(langs)}</text><text y="72" font-size="14" fill="#8A8078">语言</text></g>
    <g transform="translate(820,80)"><text y="44" font-size="44" font-weight="800" fill="#8A6220">${n(commits)}</text><text y="72" font-size="14" fill="#8A8078">近一年提交</text></g>
  </g>
  <line x1="40" y1="190" x2="1160" y2="190" stroke="#EFE5DC"/>
  <g font-family="PingFang SC, Microsoft YaHei, Noto Sans SC, sans-serif" font-size="14" fill="#5A5148">
    <text x="40" y="218">🐝 开源项目在持续维护</text>
    <text x="330" y="218">📚 实战教程与文档</text>
    <text x="600" y="218">🧪 单测驱动的交付习惯</text>
    <text x="880" y="218">🌏 Windows / macOS / Linux</text>
  </g>
</svg>
`;
writeFileSync('assets/achievements.svg', svg);
console.log(`achievements.svg 已更新：stars=${stars} repos=${publicRepos} langs=${langs} commits=${commits} latest=${updated?.name}`);
