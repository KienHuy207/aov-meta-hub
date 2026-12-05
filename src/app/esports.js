"use client";

import { useState } from "react";
import { Trophy } from "lucide-react";
import { Asset, Empty, ProBuilds, Sources } from "./panels";
import { compareMetric, ESPORTS_EMPTY, HotBadge, METRICS, Metric, percent, StatSort } from "./esports-metrics";

export default function Esports({ heroes, tournaments, catalog, onSelect }) {
  const [event, setEvent] = useState("all");
  const [sort, setSort] = useState("ban_rate");
  const [direction, setDirection] = useState("desc");
  const rows = heroes.map(hero => ({
    hero,
    stats: event === "all" ? hero.esports_stats : hero.esports_stats?.tournaments?.find(row => row.tournament_id === event),
  }));
  const recorded = rows.filter(({ stats }) => METRICS.some(([key]) => percent(stats?.[key]) !== null));
  const ordered = [...recorded].sort((a, b) => compareMetric(a.stats, b.stats, sort, direction));
  const builds = rows.flatMap(({ hero }) => (hero.esports_stats?.pro_builds ?? []).filter(build =>
    event === "all" || build.tournament_id === event).map(build => ({ ...build, hero_id: hero.hero_id })));
  const sourceLinks = event === "all" ? tournaments.map(row => row.source_url) :
    tournaments.filter(row => row.id === event).map(row => row.source_url);

  function leaders(field) {
    return recorded.filter(({ stats }) => percent(stats[field]) !== null)
      .sort((a, b) => compareMetric(a.stats, b.stats, field)).slice(0, 5);
  }

  return <section aria-labelledby="esports-heading">
    <div className="section-head">
      <div><p className="eyebrow"><Trophy size={15} /> CẤM CHỌN & TRANG BỊ</p><h2 id="esports-heading">Số liệu Giải đấu (Esports Analytics)</h2>
        <p>Theo dõi AIC 2026, AOG, RPL và GCS khi có nguồn. Tỷ lệ thắng chỉ tính các ván tướng được chọn.</p></div>
      <div className="filters esports-filters">
        <label>Giải đấu<select aria-label="Lọc theo giải đấu" value={event} onChange={e => setEvent(e.target.value)}>
          <option value="all">Tất cả giải có số liệu</option>
          {tournaments.map(row => <option key={row.id} value={row.id}>{row.name}{row.games != null ? ` · ${row.games} ván` : ""}</option>)}
        </select></label>
        <StatSort field={sort} direction={direction} setField={setSort} setDirection={setDirection} />
      </div>
    </div>
    {tournaments.length > 0 && <Sources links={[...new Set(sourceLinks.filter(Boolean))]} />}
    {recorded.length === 0 && <Empty>{ESPORTS_EMPTY}</Empty>}
    <div className="esports-overview">
      {[["ban_rate", "Top tướng bị cấm"], ["win_rate", "Top tỷ lệ thắng"]].map(([field, title]) => {
        const top = leaders(field);
        return <article className="esports-panel" key={field}>
          <h3>{title}</h3>
          {!top.length ? <p className="muted">Chưa có bảng xếp hạng.</p> : <ol className="esports-leaders">{top.map(({ hero, stats }) => <li key={hero.hero_id}>
            <button type="button" onClick={() => onSelect(hero)}><Asset group="heroes" id={hero.hero_id} size={30} catalog={catalog} />{catalog.heroes[hero.hero_id]}</button>
            <Metric metric={METRICS.find(metric => metric[0] === field)} value={stats[field]} />
          </li>)}</ol>}
        </article>;
      })}
    </div>
    {ordered.length > 0 && <div className="esports-table-wrap"><table className="esports-table">
      <caption>Bảng cấm chọn theo tướng</caption>
      <thead><tr><th scope="col">Tướng</th>{METRICS.map(([key, label]) => <th key={key} scope="col" aria-sort={sort === key ? direction === "asc" ? "ascending" : "descending" : undefined}>{label}</th>)}<th scope="col">Hiện diện</th><th scope="col">Mẫu</th></tr></thead>
      <tbody>{ordered.map(({ hero, stats }) => <tr key={hero.hero_id}>
        <th scope="row"><button type="button" onClick={() => onSelect(hero)}><Asset group="heroes" id={hero.hero_id} size={32} catalog={catalog} />{catalog.heroes[hero.hero_id]}</button></th>
        {METRICS.map(metric => <td key={metric[0]}><Metric metric={metric} value={stats[metric[0]]} /></td>)}
        <td>{percent(stats.pro_presence) === null ? "—" : `${stats.pro_presence.toLocaleString("vi-VN")}%`} <HotBadge stats={stats} /></td>
        <td>{stats.sample_games != null ? `${stats.sample_games} ván` : "—"}</td>
      </tr>)}</tbody>
    </table></div>}
    <article className="esports-panel"><h3>Lịch sử lên đồ thực chiến</h3><ProBuilds builds={builds} catalog={catalog} /></article>
  </section>;
}
