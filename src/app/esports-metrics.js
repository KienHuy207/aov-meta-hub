export const ESPORTS_EMPTY = "Chưa có số liệu giải đấu có nguồn";
export const METRICS = [
  ["win_rate", "Tỷ lệ Thắng", "Thắng", "win"],
  ["ban_rate", "Tỷ lệ Cấm", "Cấm", "ban"],
  ["pick_rate", "Tỷ lệ Chọn", "Chọn", "pick"],
];

export function percent(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 100 ? value : null;
}

export function rankMetrics(hero, region) {
  const stats = region === "all" || region === "TH" ? hero.regional_stats?.TH : null;
  if (!stats) return null;
  return Object.fromEntries(METRICS.map(([key, , , short]) => [
    key, /^\d+(?:\.\d+)?%$/.test(stats[short]) ? percent(Number(stats[short].slice(0, -1))) : null,
  ]));
}

export function compareMetric(a, b, key, direction = "desc") {
  const first = percent(a?.[key]);
  const second = percent(b?.[key]);
  if (first === null || second === null) return Number(first === null) - Number(second === null);
  return direction === "asc" ? first - second : second - first;
}

export function Metric({ metric, value }) {
  const [, label, short, color] = metric;
  const score = percent(value);
  const text = score === null ? "—" : `${score.toLocaleString("vi-VN")}%`;
  return <span className={`stat-meter stat-${color}`}>
    <span><span>{short}</span><strong>{text}</strong></span>
    {score === null ? <span className="stat-track" aria-label={`${label}: chưa có dữ liệu`} /> :
      <span className="stat-track" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={score}><span style={{ width: `${score}%` }} /></span>}
  </span>;
}

export function StatBars({ stats }) {
  return <span className="stat-bars">{METRICS.map(metric => <Metric key={metric[0]} metric={metric} value={stats?.[metric[0]]} />)}</span>;
}

export function HotBadge({ stats }) {
  return percent(stats?.pro_presence) > 50 ? <span className="hot-esports">Hot Giải Đấu</span> : null;
}

export function StatSort({ field, direction, setField, setDirection, defaultLabel }) {
  return <>
    <label>Sắp xếp<select aria-label="Sắp xếp theo chỉ số" value={field} onChange={event => setField(event.target.value)}>
      {defaultLabel && <option value="default">{defaultLabel}</option>}
      {METRICS.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
    </select></label>
    <button type="button" className="stat-direction" disabled={field === "default"} onClick={() => setDirection(direction === "asc" ? "desc" : "asc")}>
      {direction === "asc" ? "↑ Tăng dần" : "↓ Giảm dần"}
    </button>
  </>;
}
