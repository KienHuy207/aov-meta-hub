"use client";

import { useState } from "react";
import { ArrowDownRight, Crosshair, Flame, Layers3, NotebookPen, Shield, Sparkles, Swords, Timer, Trophy, Waves, Zap, Users } from "lucide-react";
import { Asset, AiBadge, Empty, Matchup, HeroDialog, Notes, Trends, LANE, REGION, rowKey } from "./panels";
import Esports from "./esports";
import { TeamBuilder } from "./team-builder";
import { AiTools } from "./ai-tools";
import { DomesticEsportsHub } from "./domestic-esports";
import { AovManager } from "./manager";


import { compareMetric, ESPORTS_EMPTY, HotBadge, METRICS, percent, rankMetrics, StatBars, StatSort } from "./esports-metrics";

const LANE_ICONS = { top: Shield, jungle: Swords, mid: Sparkles, adc: Crosshair, support: Waves };
const TIERS = ["S+", "S", "A", "B"];
const TABS = [
  ["tiers", "Bảng tier & Meta", Layers3],
  ["builder", "Team Builder & AI Coach", Users],
  ["trending", "Giáo án dị", Flame],
  ["esports", "Số liệu Giải đấu (Esports Analytics)", Trophy],
  ["notes", "Ghi chú đội", NotebookPen],
  ["manager", "AOV Manager (HLV)", Trophy],
];

export default function Hub({ catalog, heroes, trending, updatedAt, tournaments }) {
  const [mode, setMode] = useState("rank");
  const [sort, setSort] = useState("default");
  const [direction, setDirection] = useState("desc");
  const [region, setRegion] = useState("all");
  const [tab, setTab] = useState("tiers");
  const [lane, setLane] = useState("all");
  const [tier, setTier] = useState("all");
  const [selected, setSelected] = useState(null);
  const [view, setView] = useState(0);
  const rows = heroes.filter((row) => region === "all" || row.regions?.[region]).map((row) => {
    const regionalTier = row.regions?.[region];
    return regionalTier?.tier ? { ...row, tier: regionalTier.tier, source_tier: regionalTier.source_tier,
      tier_method: "regional", provenance: { ...row.provenance, tier: "source" },
      links: { ...row.links, tier: [...new Set(regionalTier.evidence.map(entry => entry.source_url))] } } : row;
  });
  const ranked = rows.filter((row) => row.lane).sort((a, b) =>
    (a.tier ? TIERS.indexOf(a.tier) : TIERS.length) - (b.tier ? TIERS.indexOf(b.tier) : TIERS.length) ||
    (a.rank ?? Infinity) - (b.rank ?? Infinity));
  const pro = mode === "esports";
  const statsFor = hero => pro ? hero.esports_stats : rankMetrics(hero, region);
  const hasProStats = ranked.some(hero => METRICS.some(([key]) => percent(hero.esports_stats?.[key]) !== null)
    || percent(hero.esports_stats?.pro_presence) !== null);
  const leaderboard = [...ranked].sort((a, b) => {
    const statsA = statsFor(a), statsB = statsFor(b);
    const byMetric = sort === "default" ? 0 : compareMetric(statsA, statsB, sort, direction);
    return byMetric || (pro ? compareMetric(statsA, statsB, "pro_presence") ||
      compareMetric(statsA, statsB, "win_rate") || catalog.heroes[a.hero_id].localeCompare(catalog.heroes[b.hero_id], "vi") : 0);
  });
  const filtered = leaderboard.filter((row) => (lane === "all" || row.lane === lane) && (pro || tier === "all" || row.tier === tier));
  const patchOnly = rows.filter((row) => !row.lane);
  const date = updatedAt && new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh", dateStyle: "short", timeStyle: "short",
  }).format(new Date(updatedAt));

  function reset(nextTab) {
    setTab(nextTab);
    setLane("all");
    setTier("all");
    setSort("default");
    setDirection("desc");
    setSelected(null);
    setView((value) => value + 1);
  }

  function changeRegion(nextRegion) {
    setRegion(nextRegion);
    reset("tiers");
  }

  function changeFilter(setFilter, value) {
    setFilter(value);
    setSelected(null);
    setView((index) => index + 1);
  }

  return (
    <>
      <header className="topbar">
        <div className="shell topbar-inner">
          <div className="brand"><span className="brand-icon"><Swords size={22} /></span><div>AOV <span>META HUB</span><small>CẨM NANG LIÊN QUÂN MOBILE</small></div></div>
          <div className="header-controls">
            <span className="date-label"><i />{date ? <time dateTime={updatedAt}>Cập nhật {date}</time> : "Chưa cập nhật"}</span>
            <div className="regions mode-switch" aria-label="Chế độ dữ liệu" role="group">
              {[["rank", "Meta Leo Rank"], ["esports", "Meta Giải Đấu (AIC 2026 / Pro)"]].map(([key, label]) =>
                <button key={key} type="button" aria-pressed={mode === key} onClick={() => { if (mode !== key) { setMode(key); reset("tiers"); } }}>{label}</button>)}
            </div>
            <div className="regions" aria-label="Khu vực" role="group">
              {Object.entries(REGION).map(([key, label]) => <button key={key} type="button" aria-pressed={region === key} onClick={() => region !== key && changeRegion(key)}>{label}</button>)}
            </div>
          </div>
        </div>
      </header>
      <main className="shell pb-12">
        <section className="intro">
          <div className="intro-copy">
            <p className="eyebrow"><span className="live-dot" /> CẨM NANG META ĐA KHU VỰC</p>
            <h1>Đọc meta.<br /><em>Thắng từ cấm chọn.</em></h1>
            <p className="intro-description">Bảng tier, giáo án và kèo đấu Liên Quân Mobile, tổng hợp từ các nguồn có dẫn chứng.</p>
            <div className="intro-tags"><span><Swords size={14} /> 5 đường</span><span><Layers3 size={14} /> {heroes.length} hồ sơ tướng</span><span><Shield size={14} /> Có dẫn nguồn</span></div>
          </div>
          <div className="intro-art" aria-hidden="true"><div className="scope"><Crosshair size={82} strokeWidth={.8} /></div><span className="art-label">BẢN ĐỒ CHIẾN THUẬT <ArrowDownRight size={15} /></span></div>
        </section>

        <Matchup key={view} rows={ranked} catalog={catalog} />

        <nav className="tabbar" aria-label="Chuyên mục">
          {TABS.map(([key, label, Icon]) => <button type="button" key={key} aria-pressed={tab === key} onClick={() => tab !== key && reset(key)}><Icon size={18} />{label}</button>)}
        </nav>

        {tab === "tiers" && <section aria-labelledby="tier-heading">
          <div className="section-head">
            <div><p className="eyebrow"><Zap size={13} /> {pro ? "META CHUYÊN NGHIỆP" : "BẢNG PHÂN BẬC"}</p>
              <h2 id="tier-heading">{pro ? "Xếp hạng giải đấu theo đường" : "Bảng tier theo đường"}</h2>
              <p>{pro ? "Ưu tiên tỷ lệ Cấm/Chọn, sau đó là tỷ lệ thắng. Chỉ số gộp các giải có nguồn, không phải số liệu riêng theo khu vực." :
                region === "all" ? "Chọn tướng để xem trang bị, khắc chế và hướng dẫn thực chiến." : region === "TH" ? "Ưu tiên tier RoV Thái Lan; dùng bảng chung khi thiếu dữ liệu." : `Bảng tham chiếu chung · ${REGION[region]}. Không phải bảng xếp hạng riêng của máy chủ.`}</p>
              {!pro && (region === "all" || region === "TH") && <p>Chỉ số leo rank: máy chủ Thái Lan · Nguồn RoVGuide.</p>}
            </div>
            <div className="filters tier-filters">
              <label>Đường<select aria-label="Lọc theo đường" value={lane} onChange={(event) => changeFilter(setLane, event.target.value)}><option value="all">Tất cả đường</option>{Object.entries(LANE).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
              {!pro && <label>Bậc<select aria-label="Lọc theo bậc" value={tier} onChange={(event) => changeFilter(setTier, event.target.value)}><option value="all">Tất cả bậc</option>{TIERS.map((value) => <option key={value}>{value}</option>)}</select></label>}
              <StatSort field={sort} direction={direction} setField={setSort} setDirection={setDirection} defaultLabel={pro ? "Hiện diện / Thắng" : "Bậc leo rank"} />
            </div>
          </div>
          {pro && !hasProStats && <Empty>{ESPORTS_EMPTY}</Empty>}
          {filtered.length === 0 ? <Empty>Chưa có tướng phù hợp với bộ lọc này.</Empty> : (
            <div className={lane === "all" ? "lane-grid" : "lane-grid one-lane"}>
              {Object.entries(LANE).filter(([key]) => lane === "all" || lane === key).map(([key, label]) => {
                const entries = filtered.filter((row) => row.lane === key);
                const Icon = LANE_ICONS[key];
                return <div className="lane-panel" key={key}>
                  <header className="lane-heading"><span className={`lane-icon lane-${key}`}><Icon size={17} /></span><h3>{label}</h3><small>{entries.length}</small></header>
                  {entries.length ? entries.map((hero) => {
                    const stats = statsFor(hero);
                    const presence = percent(stats?.pro_presence);
                    return <button className="hero-card hero-card-stats" key={rowKey(hero)} type="button" aria-label={`Xem ${catalog.heroes[hero.hero_id]} · ${label}`} onClick={() => setSelected(hero)}>
                    <span className="hero-card-heading"><Asset group="heroes" id={hero.hero_id} size={44} catalog={catalog} /><span className="hero-card-label"><strong>{catalog.heroes[hero.hero_id]}</strong>
                      {pro ? <><small>{presence === null ? "Chưa có tỷ lệ hiện diện" : `Hiện diện ${presence.toLocaleString("vi-VN")}%`}</small><HotBadge stats={stats} /></> :
                        <><small>{hero.rank ? `Hạng ${hero.rank}` : "Không có hạng TierLQ"}</small><AiBadge active={hero.provenance?.tier === "ai"} /></>}</span>
                      {!pro && <span className={`tier-badge tier-${hero.tier === "S+" ? "splus" : hero.tier?.toLowerCase()}`}>{hero.tier ?? "—"}</span>}</span>
                    <StatBars stats={stats} />
                  </button>; }) : <p className="lane-empty">Chưa có dữ liệu.</p>}
                </div>;
              })}
            </div>
          )}
          {patchOnly.length > 0 && lane === "all" && tier === "all" && <div className="patch-strip"><span><Timer size={16} /> Có ghi chú cân bằng, chưa xếp hạng</span>{patchOnly.map((hero) => <button key={rowKey(hero)} type="button" onClick={() => setSelected(hero)}>{catalog.heroes[hero.hero_id]}</button>)}</div>}
        </section>}
        {tab === "trending" && <Trends rows={trending} region={region} catalog={catalog} />}
        {tab === "builder" && <><TeamBuilder rows={ranked} catalog={catalog} /><AiTools /></>}
        {tab === "esports" && <><DomesticEsportsHub /><Esports heroes={rows} tournaments={tournaments} catalog={catalog} onSelect={setSelected} /></>}
        {tab === "manager" && <AovManager rows={ranked} catalog={catalog} />}
        {tab === "notes" && <Notes catalog={catalog} rows={ranked} />}
        <footer className="footer"><span><Swords size={15} /> AOV META HUB</span><span>Dữ liệu cộng đồng · Không phải trang chính thức của Garena</span></footer>
      </main>
      {selected && <HeroDialog key={rowKey(selected)} hero={selected} region={region} catalog={catalog} onClose={() => setSelected(null)} />}
    </>
  );
}
