const API = "https://nightfall-asylum-intel-api.nightf4ll.workers.dev";
const $ = id => document.getElementById(id);
const fmt = value => value == null ? "—" : new Intl.NumberFormat().format(Number(value));
const relative = value => {
  if (!value) return "—";
  const seconds = Math.round((new Date(value).getTime() - Date.now()) / 1000);
  const abs = Math.abs(seconds);
  const [amount, unit] = abs < 60 ? [seconds,"second"] : abs < 3600 ? [Math.round(seconds/60),"minute"] : abs < 86400 ? [Math.round(seconds/3600),"hour"] : [Math.round(seconds/86400),"day"];
  return new Intl.RelativeTimeFormat(undefined,{numeric:"auto"}).format(amount,unit);
};

async function boot(){
  try{
    const [health,stats]=await Promise.all([fetch(`${API}/api/health`),fetch(`${API}/api/stats`)]);
    if(!health.ok||!stats.ok)throw new Error("API unavailable");
    const data=await stats.json();
    $("status").textContent="API + database online"; $("status").className="status online";
    if(!data.snapshot)return;
    const s=data.snapshot;
    $("alliance").textContent=`K${s.kingdomId} · ${s.allianceTag}`;
    $("allianceName").textContent=s.allianceName||"Alliance";
    $("members").textContent=fmt(s.memberCount);
    $("power").textContent=fmt(s.totalPower);
    $("freshness").textContent=relative(s.observedAt);
    $("observed").textContent=new Date(s.observedAt).toLocaleString();
  }catch(error){
    $("status").textContent="API unavailable"; $("status").className="status offline";
    $("observed").textContent="The status service could not be reached";
  }
}
boot();

