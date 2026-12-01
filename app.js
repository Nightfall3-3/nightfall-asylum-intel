const API = "https://nightfall-asylum-intel-api.nightf4ll.workers.dev";
const $ = (id) => document.getElementById(id);
let members = [], filtered = [], sort = { key: "power", dir: -1 };
const fmt = (n) => n == null ? "—" : Number(n).toLocaleString();
const compact = (n) => n == null ? "—" : Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 2 }).format(Number(n));
const ago = (value) => {
  if (!value) return "unknown";
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 60000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  return hours < 48 ? `${hours}h ago` : `${Math.floor(hours / 24)}d ago`;
};
const escapeHtml = (v) => String(v).replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function render() {
  const q = $("search").value.trim().toLowerCase(), rank = $("rankFilter").value, status = $("statusFilter").value;
  filtered = members.filter((m) => (!q || `${m.name || ""} ${m.uid}`.toLowerCase().includes(q)) && (!rank || m.rankLabel === rank) && (!status || (status === "online") === (m.online === true)));
  filtered.sort((a, b) => {
    const av = a[sort.key], bv = b[sort.key];
    if (av == null) return 1; if (bv == null) return -1;
    return (typeof av === "string" ? av.localeCompare(bv) : Number(av) - Number(bv)) * sort.dir;
  });
  $("resultCount").textContent = `${filtered.length} of ${members.length} members · click a heading to sort`;
  $("rosterBody").innerHTML = filtered.length ? filtered.map((m, i) => `<tr>
    <td><div class="player"><span class="rank-no">${i + 1}</span><span><b>${escapeHtml(m.name || "Unknown")}</b><small>${escapeHtml(m.uid)}</small></span></div></td>
    <td><span class="rank-pill">${escapeHtml(m.rankLabel || "—")}</span></td>
    <td class="num power" title="${fmt(m.power)}">${compact(m.power)}</td>
    <td class="num">${m.sanctuaryLevel ?? "—"}</td>
    <td class="num" title="${fmt(m.kills)}">${compact(m.kills)}</td>
    <td><span class="activity ${m.online === true ? "online" : m.online === false ? "offline" : "unknown"}"><i></i>${m.online === true ? "Online" : m.online === false ? "Offline" : "Unknown"}</span>${m.lastOnlineAt && m.online !== true ? `<small class="last-seen">${ago(m.lastOnlineAt)}</small>` : ""}</td>
  </tr>`).join("") : `<tr><td colspan="6" class="empty">No members match those filters.</td></tr>`;
}
async function load() {
  try {
    const [statsResponse, rosterResponse] = await Promise.all([fetch(`${API}/api/stats`), fetch(`${API}/api/roster`)]);
    if (!statsResponse.ok || !rosterResponse.ok) throw new Error("API unavailable");
    const stats = await statsResponse.json(), roster = await rosterResponse.json(), s = stats.snapshot || {};
    members = (roster.members || []).map((m) => ({...m, power: m.power == null ? null : Number(m.power), kills: m.kills == null ? null : Number(m.kills)}));
    $("allianceTag").textContent = `[${s.allianceTag || "TATO"}]`; $("allianceName").textContent = s.allianceName || "Potato Party";
    $("totalPower").textContent = compact(s.totalPower); $("memberCount").textContent = fmt(members.length || s.memberCount);
    $("averagePower").textContent = s.totalPower && members.length ? `${compact(Number(s.totalPower) / members.length)} average` : "— average";
    const online = members.filter((m) => m.online === true).length, known = members.filter((m) => m.online != null).length;
    $("onlineCount").textContent = known ? fmt(online) : "—"; $("onlineShare").textContent = known ? `${Math.round(online / known * 100)}% of known status` : "status not reported";
    const levelKnown = members.filter((m) => m.sanctuaryLevel != null), s30 = levelKnown.filter((m) => m.sanctuaryLevel >= 30).length;
    $("s30Count").textContent = levelKnown.length ? fmt(s30) : "—"; $("s30Share").textContent = levelKnown.length ? `${Math.round(s30 / levelKnown.length * 100)}% of known levels` : "level not reported";
    $("rosterState").textContent = `${s.memberCount || members.length} provider-reported`;
    const observed = s.observedAt || members[0]?.observedAt;
    $("observedAt").textContent = `Observed ${ago(observed)} · ${observed ? new Date(observed).toLocaleString() : "unknown"}`; $("footerFreshness").textContent = `Snapshot ${ago(observed)}`;
    $("apiStatus").innerHTML = "<i></i>Live data"; $("apiStatus").classList.add("online");
    const ranks = [...new Set(members.map((m) => m.rankLabel).filter(Boolean))].sort();
    $("rankFilter").innerHTML += ranks.map((r) => `<option>${escapeHtml(r)}</option>`).join("");
    render();
  } catch {
    $("apiStatus").innerHTML = "<i></i>Data unavailable"; $("apiStatus").classList.add("error");
    $("rosterBody").innerHTML = '<tr><td colspan="6" class="empty">Could not load the roster. The cached page remains safe; try again shortly.</td></tr>';
  }
}
["search", "rankFilter", "statusFilter"].forEach((id) => $(id).addEventListener(id === "search" ? "input" : "change", render));
document.querySelectorAll("th[data-sort]").forEach((th) => th.addEventListener("click", () => { const key = th.dataset.sort; sort = { key, dir: sort.key === key ? -sort.dir : key === "name" ? 1 : -1 }; render(); }));
$("themeButton").addEventListener("click", () => document.documentElement.classList.toggle("light"));
load();
