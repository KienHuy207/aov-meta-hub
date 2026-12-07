"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ExternalLink, Flame, NotebookPen, Search, Shield, Swords, Trash2, X, Zap } from "lucide-react";
import { ESPORTS_EMPTY } from "./esports-metrics";

export const LANE = { top: "Tà Thần", jungle: "Rừng", mid: "Đường Giữa", adc: "Đường Rồng", support: "Trợ Thủ" };
export const REGION = { all: "Tất cả", VN: "Việt Nam", TH: "Thái Lan", TW: "Đài Loan" };
export const rowKey = (hero) => `${hero.hero_id}:${hero.lane ?? "patch"}`;
const NOTE_KEY = "aov-meta-hub:team-notes:v1";

function normalizeText(str = "") {
  return str.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase().trim();
}

export function Asset({ group, id, size = 40, catalog }) {
  const name = catalog[group]?.[id];
  if (!name) return null;
  return (
    <span className={group === "heroes" ? "asset portrait" : "asset"} style={{ width: size, height: size }}>
      <Image className="object-cover w-full h-full" src={`/assets/${group}/${id}.png`} title={name} alt="" width={size} height={size} loading={group === "items" ? "eager" : undefined} />
    </span>
  );
}

export function Empty({ children }) {
  return <p className="empty"><Shield size={17} />{children}</p>;
}

export function Sources({ links = [] }) {
  if (!links.length) return null;
  return <div className="source-links">{links.map((url) => <a key={url} href={url} target="_blank" rel="noreferrer"><ExternalLink size={13} /> {new URL(url).hostname.replace(/^www\./, "")}</a>)}</div>;
}

export function AiBadge({ active, fromSources }) {
  return active ? <span className="ai-badge">{fromSources ? "AI tổng hợp từ nguồn" : "AI tổng hợp"}</span> : null;
}

function Provenance({ hero, fields }) {
  return (
    <>
      <AiBadge active={fields.some((field) => hero.provenance?.[field] === "ai")} fromSources />
      <Sources links={[...new Set(fields.flatMap((field) => hero.links[field] ?? []))]} />
    </>
  );
}

function Item({ group = "items", id, catalog }) {
  if (!catalog[group]?.[id]) return null;
  return <span className="item"><Asset group={group} id={id} catalog={catalog} /><span>{catalog[group][id]}</span></span>;
}

function HeroSelect({ label, rows, value, setValue, catalog, disabled }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const selected = rows.find((r) => rowKey(r) === value);
  const filtered = rows.filter((r) => {
    if (!query.trim()) return true;
    const q = normalizeText(query);
    return normalizeText(catalog.heroes[r.hero_id] || "").includes(q) || normalizeText(LANE[r.lane] || "").includes(q);
  });

  return (
    <div className="hero-select relative">
      <span>{label}</span>
      <div className="relative flex items-center">
        <Search size={15} className="absolute left-3 text-slate-400 pointer-events-none" />
        <input
          type="text"
          disabled={disabled}
          value={open ? query : selected ? `${catalog.heroes[selected.hero_id]} · ${LANE[selected.lane]}` : query}
          placeholder={disabled ? "Chọn tướng của bạn trước..." : "Gõ tên tướng (vd: flo, nak, murad)..."}
          onFocus={() => { if (!disabled) { setQuery(""); setOpen(true); } }}
          onBlur={() => setTimeout(() => setOpen(false), 180)}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
          className="w-full pl-9 pr-8 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500 disabled:opacity-50"
        />
        {value && !disabled && (
          <button type="button" aria-label="Xóa" onClick={() => { setValue(""); setQuery(""); setOpen(false); }} className="absolute right-2.5 text-slate-400 hover:text-white">
            <X size={14} />
          </button>
        )}
      </div>
      {open && !disabled && (
        <div className="absolute z-50 left-0 right-0 mt-1 max-h-60 overflow-y-auto rounded-lg bg-slate-900 border border-slate-700 shadow-2xl divide-y divide-slate-800">
          {filtered.length ? filtered.map((row) => (
            <button key={rowKey(row)} type="button" onMouseDown={() => { setValue(rowKey(row)); setQuery(""); setOpen(false); }} className="w-full flex items-center justify-between px-3 py-2 text-left hover:bg-slate-800">
              <span className="flex items-center gap-2"><Asset group="heroes" id={row.hero_id} size={26} catalog={catalog} /><span className="text-sm text-slate-100">{catalog.heroes[row.hero_id]}</span></span>
              <small className="text-slate-400">{LANE[row.lane]}</small>
            </button>
          )) : <p className="p-3 text-sm text-slate-400">Không tìm thấy tướng.</p>}
        </div>
      )}
    </div>
  );
}
export function Matchup({ rows, catalog }) {
  const [ally, setAlly] = useState("");
  const [enemy, setEnemy] = useState("");
  const own = rows.find((row) => rowKey(row) === ally);
  const foe = rows.find((row) => rowKey(row) === enemy);
  const opponents = own ? rows.filter((row) => row.lane === own.lane && row.hero_id !== own.hero_id) : [];
  const guide = own?.matchups.lane_guides.find((entry) => entry.enemy_id === foe?.hero_id);
  const tips = guide?.laning_phase?.length ? guide.laning_phase : own?.lane_tips ?? [];
  const spell = own?.spells[0]?.spell_id;
  const first = guide?.early_item_priority[0] ?? own?.builds.standard.items[0];
  const counterSwap = own?.builds?.situational?.[0];

  return (
    <section className="quick" aria-labelledby="quick-heading">
      <div className="quick-head"><span className="quick-icon"><Swords size={24} /></span><div><p className="eyebrow">TRA CỨU TRƯỚC TRẬN</p><h2 id="quick-heading">Tra cứu nhanh lúc Cấm/Chọn</h2></div><span className="quick-badge"><Zap size={14} /> TÓM TẮT 15 GIÂY</span></div>
      <div className="match-selects">
        <HeroSelect label="Chọn tướng của bạn" rows={rows} value={ally} setValue={(key) => { setAlly(key); setEnemy(""); }} catalog={catalog} />
        <span className="versus">VS</span>
        <HeroSelect label="Chọn tướng địch cùng đường" rows={opponents} value={enemy} setValue={setEnemy} catalog={catalog} disabled={!own || !opponents.length} />
      </div>
      {own && foe ? (
        <div className="match-result" aria-live="polite">
          <div className="flex items-center gap-3"><Asset group="heroes" id={own.hero_id} size={37} catalog={catalog} /><h3>{catalog.heroes[own.hero_id]} vs {catalog.heroes[foe.hero_id]}</h3><Asset group="heroes" id={foe.hero_id} size={37} catalog={catalog} /></div>
          <div className="recommendations">
            <div><p>Phép bổ trợ khuyên dùng</p>{spell ? <Item id={spell} group="spells" catalog={catalog} /> : <span>Chưa có dữ liệu</span>}<Provenance hero={own} fields={["spells"]} /></div>
            <div><p>Món đầu ưu tiên lên</p>{first ? <Item id={first} catalog={catalog} /> : <span>Chưa có dữ liệu</span>}<Provenance hero={own} fields={[guide?.early_item_priority.length ? "matchups.lane_guides" : "builds.standard.items"]} /></div>
            {counterSwap && <div><p>Đồ khắc chế tình huống</p><Item id={counterSwap.with_item} catalog={catalog} /><small className="block text-slate-400 mt-1">{counterSwap.condition}</small></div>}
          </div>
          <h4>{guide ? "Chiến thuật đối đầu trực tiếp" : "Mẹo đi đường & Giữ nhịp trận đấu"}</h4>
          {tips.length ? <ul className="bullets">{tips.slice(0, 4).map((tip, index) => <li key={index}>{tip}</li>)}</ul> : <Empty>Chưa có hướng dẫn đi đường.</Empty>}
          <Provenance hero={own} fields={[guide ? "matchups.lane_guides" : "lane_tips"]} />
        </div>
      ) : (
        <p className="quick-hint">{own && !opponents.length ? "Chưa có đối thủ cùng đường trong khu vực này." : "Gõ tên tướng của bạn và tướng địch cùng đường để xem phép bổ trợ, đồ lên đầu tiên và mẹo đi lane."}</p>
      )}
    </section>
  );
}

export function ProBuilds({ builds, catalog }) {
  const verified = (builds ?? []).filter((build) => /^https?:\/\//i.test(build.source_url ?? "") && build.item_ids?.length && build.item_ids.every((id) => catalog.items[id]));
  if (!verified.length) return <Empty>{ESPORTS_EMPTY}</Empty>;
  return (
    <ul className="detail-list pro-builds">
      {[...verified].sort((a, b) => (b.played_at ?? "").localeCompare(a.played_at ?? "")).map((build, index) => (
        <li key={index}>
          <strong>{[build.player, build.team].filter(Boolean).join(" · ") || "Bộ đồ ghi nhận tại giải"}</strong>
          <p className="muted">{[catalog.heroes[build.hero_id], build.tournament, build.played_at?.slice(0, 10), build.game].filter(Boolean).join(" · ")}</p>
          <div className="equipment">{build.item_ids.map((id, position) => <Item key={`${id}-${position}`} id={id} catalog={catalog} />)}</div>
          <Sources links={[build.source_url]} />
        </li>
      ))}
    </ul>
  );
}

function Lists({ hero, catalog }) {
  const { standard, situational } = hero.builds;
  return (
    <>
      <div className="build-comparison">
        <section className="esports-panel">
          <h3>Đồ chuẩn Leo Rank</h3>
          {standard.items.length ? <div className="equipment">{standard.items.map((id, index) => <Item key={`${id}-${index}`} id={id} catalog={catalog} />)}</div> : <Empty>Chưa có bộ trang bị đủ sáu món.</Empty>}
          {standard.emblem && <p className="muted mt-2"><strong>Phù hiệu:</strong> {standard.emblem}</p>}
          {hero.arcana && <p className="muted mt-1"><strong>Bảng ngọc:</strong> {hero.arcana}</p>}
          <Provenance hero={hero} fields={["builds.standard.items", "builds.standard.emblem"]} />
        </section>
        <section className="esports-panel">
          <h3>Đồ Tuyển Thủ Dùng Tại Giải</h3>
          <ProBuilds builds={hero.esports_stats?.pro_builds} catalog={catalog} />
        </section>
      </div>
      <h3>Đổi đồ tình huống theo đội hình địch</h3>
      {situational.length ? <ul className="detail-list">{situational.map((entry, index) => <li key={index}><strong>{entry.condition}</strong><div className="flex flex-wrap items-center gap-2"><Item id={entry.replace_item} catalog={catalog} /><ArrowRight size={16} /><Item id={entry.with_item} catalog={catalog} /></div><p>{entry.reason}</p></li>)}</ul> : <Empty>Chưa có gợi ý đổi đồ đã xác minh.</Empty>}
      <Provenance hero={hero} fields={["builds.situational"]} />
      <h3>Phép bổ trợ theo lối chơi</h3>
      {hero.spells.length ? <div className="equipment">{hero.spells.map((spell) => <div key={spell.spell_id}><Item id={spell.spell_id} group="spells" catalog={catalog} />{(spell.playstyle || spell.when_to_pick) && <p className="muted">{[spell.playstyle, spell.when_to_pick].filter(Boolean).join(" · ")}</p>}</div>)}</div> : <Empty>Chưa có phép bổ trợ được dẫn nguồn.</Empty>}
      <Provenance hero={hero} fields={["spells"]} />
    </>
  );
}
function CounterPanel({ hero, catalog }) {
  const { hard_counters, favorable_against, lane_guides } = hero.matchups;
  return (
    <>
      <h3>Bị khắc chế bởi</h3>
      {hard_counters.length ? <div className="equipment">{hard_counters.map((id) => <Item key={id} id={id} group="heroes" catalog={catalog} />)}</div> : <Empty>Chưa có danh sách tướng khắc chế.</Empty>}
      <Provenance hero={hero} fields={["matchups.hard_counters"]} />
      <h3>Có lợi thế trước</h3>
      {favorable_against.length ? <div className="equipment">{favorable_against.map((id) => <Item key={id} id={id} group="heroes" catalog={catalog} />)}</div> : <Empty>Chưa có kèo thuận lợi được dẫn nguồn.</Empty>}
      <Sources links={hero.links["matchups.favorable_against"]} />
      <h3>Tư duy đi đường & Giai đoạn trận đấu</h3>
      {hero.lane_tips.length ? <ul className="bullets">{hero.lane_tips.map((tip, index) => <li key={index}>{tip}</li>)}</ul> : <Empty>Chưa có hướng dẫn đi đường chung.</Empty>}
      <Provenance hero={hero} fields={["lane_tips"]} />
      <h3>Hướng dẫn chi tiết từng đối thủ</h3>
      {lane_guides.length ? <ul className="detail-list">{lane_guides.map((entry) => <li key={entry.enemy_id}><strong>Gặp {catalog.heroes[entry.enemy_id]}</strong><ul className="bullets">{entry.laning_phase.map((tip, index) => <li key={index}>{tip}</li>)}</ul></li>)}</ul> : <Empty>Chưa có mẹo theo đối thủ.</Empty>}
      <Provenance hero={hero} fields={["matchups.lane_guides"]} />
    </>
  );
}

function ProPanel({ hero }) {
  return (
    <>
      <h3>Giáo án nâng cao, Combo & Mẹo Pro</h3>
      {hero.pro_tips.length ? <ul className="detail-list">{hero.pro_tips.map((entry, index) => <li key={index}>{entry.region && <strong>{REGION[entry.region]}</strong>}{" "}<AiBadge active={entry.provenance === "ai"} fromSources /><p>{entry.tip}</p><Sources links={entry.citations?.map((source) => source.source_url) ?? (entry.evidence ? [entry.evidence.source_url] : [])} /></li>)}</ul> : <Empty>Chưa có mẹo nâng cao đủ căn cứ.</Empty>}
      <h3>Biến động sức mạnh (Patch Notes)</h3>
      {hero.patch_notes?.length ? <ul className="detail-list">{hero.patch_notes.map((entry, index) => <li key={index}><strong>{REGION[entry.region]}</strong><p>{entry.text}</p><Sources links={[entry.evidence.source_url]} /></li>)}</ul> : <Empty>Chưa có điều chỉnh mới được ghi nhận cho tướng này.</Empty>}
      {hero.regional_stats?.TH && <><h3>Thống kê máy chủ thực chiến</h3><p className="muted">Thắng {hero.regional_stats.TH.win} · Chọn {hero.regional_stats.TH.pick} · Cấm {hero.regional_stats.TH.ban}</p><Sources links={hero.links.regional_stats} /></>}
    </>
  );
}

export function HeroDialog({ hero, region, catalog, onClose }) {
  const [tab, setTab] = useState(0);
  const dialog = useRef(null);
  useEffect(() => { dialog.current.showModal(); }, []);
  return (
    <dialog className="hero-dialog" ref={dialog} aria-labelledby="modal-title" onClose={onClose} onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
      <div className="dialog-inner">
        <header className="dialog-head"><Asset group="heroes" id={hero.hero_id} size={64} catalog={catalog} /><div><p className="eyebrow">{LANE[hero.lane] ?? "GHI CHÚ CÂN BẰNG"} {hero.tier && `· TIER ${hero.tier}`}</p><h2 id="modal-title">{catalog.heroes[hero.hero_id]}</h2></div><button type="button" className="close" onClick={() => dialog.current.close()}><X size={17} /> Đóng</button></header>
        <div className="dialog-tabs" role="group" aria-label="Nội dung hướng dẫn">
          {["Trang bị & Phép", "Khắc chế & Đi đường", "Giáo án Pro & Combo"].map((label, index) => <button key={label} type="button" aria-pressed={tab === index} onClick={() => setTab(index)}>{label}</button>)}
        </div>
        <div className="dialog-body">
          <Provenance hero={hero} fields={["tier"]} />
          {hero.source_tier && hero.source_tier !== hero.tier && <p className="muted">Tier gốc {hero.source_tier} được gom vào bậc B trên thang bốn bậc.</p>}
          {region !== "all" && hero.regions?.[region]?.source_url && <Sources links={[hero.regions[region].source_url]} />}
          {tab === 0 ? <Lists hero={hero} catalog={catalog} /> : tab === 1 ? <CounterPanel hero={hero} catalog={catalog} /> : <ProPanel hero={hero} />}
        </div>
      </div>
    </dialog>
  );
}

export function Trends({ rows, region, catalog }) {
  const [now] = useState(() => Date.now());
  const visible = rows.filter((row) => {
    const age = now - Date.parse(row.published_at);
    return row.kind !== "build_advice" && (region === "all" || row.region === region) && age >= 0 && age <= (row.kind === "synthesized" ? 14 * 24 : 72) * 3600 * 1000;
  });
  return (
    <section aria-labelledby="trends-heading">
      <div className="section-head"><div><p className="eyebrow"><Flame size={15} /> BÀI DỊ & ĐỘT PHÁ META</p><h2 id="trends-heading">Bắt bài giáo án dị (Off-Meta & Sáng tạo)</h2><p>Tổng hợp các lối đánh trái vị trí, lên đồ đột phá và chiến thuật mới lạ từ stream tuyển thủ & cộng đồng Thái Lan, Đài Loan, Việt Nam (đã loại bỏ các bài lên đồ cơ bản).</p></div></div>
      {visible.length ? <div className="trend-grid">{visible.map((row) => <article className="trend-card" key={`${row.region}:${row.hero_id}:${row.lane}`}>
        <Asset group="heroes" id={row.hero_id} size={76} catalog={catalog} /><div><p className="eyebrow">{REGION[row.region]} · {row.kind === "synthesized" ? "GIÁO ÁN DỊ TỔNG HỢP" : "ĐỔI ĐƯỜNG THỰC CHIẾN"}</p><h3>{catalog.heroes[row.hero_id]} đi {LANE[row.lane]}</h3>
          <AiBadge active={row.provenance === "ai"} fromSources />
          {row.kind === "synthesized" ? <><p>{row.idea}</p><p><strong>Cách khắc chế:</strong> {row.counter}</p></> : <p>Vị trí sở trường: {LANE[row.usual_lane]}. Được ghi nhận mang sang đi {LANE[row.lane]} trong các trận đấu gần đây.</p>}
          <Sources links={row.citations?.map((source) => source.source_url) ?? (row.evidence ? [row.evidence.source_url] : [])} /></div>
      </article>)}</div> : <Empty>Chưa có giáo án dị mới đủ căn cứ cho khu vực này (hệ thống sẽ tự bổ sung ở đợt quét tiếp theo).</Empty>}
    </section>
  );
}

function loadNotes() {
  try {
    const saved = JSON.parse(localStorage.getItem(NOTE_KEY) ?? "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

export function Notes({ rows, catalog }) {
  const [notes, setNotes] = useState(loadNotes);
  const [hero, setHero] = useState("");
  const [text, setText] = useState("");
  const [status, setStatus] = useState("");
  function save(next, message) {
    try {
      localStorage.setItem(NOTE_KEY, JSON.stringify(next));
      setNotes(next);
      setStatus(message);
      return true;
    } catch {
      setStatus("Không thể lưu vào trình duyệt này.");
      return false;
    }
  }
  function submit(event) {
    event.preventDefault();
    if (!text.trim()) return;
    if (save([{ id: crypto.randomUUID(), hero, text: text.trim() }, ...notes], "Đã lưu ghi chú.")) {
      setText("");
      setHero("");
    }
  }
  return (
    <section aria-labelledby="notes-heading">
      <div className="section-head"><div><p className="eyebrow"><NotebookPen size={15} /> SỔ TAY CHIẾN THUẬT</p><h2 id="notes-heading">Ghi chú nội bộ</h2><p>Ghi chú lưu trên trình duyệt này để hội bạn tự note kèo đấu hoặc tủ tướng.</p></div></div>
      <div className="notes-grid">
        <form className="note-form" onSubmit={submit}>
          <HeroSelect label="Tướng liên quan (không bắt buộc)" rows={rows} value={hero} setValue={setHero} catalog={catalog} />
          <label>Nội dung ghi chú<textarea value={text} onChange={(event) => setText(event.target.value)} maxLength={1000} required placeholder="Ví dụ: mốc sức mạnh, món đồ hoặc cách xử lý một kèo đấu…" /></label>
          <button className="primary-button" type="submit" disabled={!text.trim()}><NotebookPen size={16} /> Lưu ghi chú</button>
          <p aria-live="polite" className="muted">{status}</p>
        </form>
        <div className="saved-notes"><h3>Ghi chú đã lưu <span>{notes.length}</span></h3>{notes.length ? <ul className="detail-list">{notes.map((note) => <li key={note.id}><div className="note-heading"><strong>{catalog.heroes[note.hero.split(":")[0]] ?? "Ghi chú chung"}</strong><button type="button" onClick={() => save(notes.filter(({ id }) => id !== note.id), "Đã xóa ghi chú.")}><Trash2 size={15} /> Xóa</button></div><p>{note.text}</p></li>)}</ul> : <Empty>Chưa có ghi chú nào.</Empty>}</div>
      </div>
    </section>
  );
}
