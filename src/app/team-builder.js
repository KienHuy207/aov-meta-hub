"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, Search, Shield, Sparkles, Swords, Users, X } from "lucide-react";
import { Asset, LANE } from "./panels";

const LANES_ORDER = ["top", "jungle", "mid", "adc", "support"];

const HERO_ARCHETYPE = {
  top: { damage: "Đấu sĩ / Đẩy lẻ", tank: 2, cc: 1, magic: 0, physical: 2, late: 2 },
  jungle: { damage: "Sát thủ / Cơ động", tank: 0.5, cc: 1, magic: 0.5, physical: 2.5, late: 1 },
  mid: { damage: "Pháp sư / Cấu rỉa", tank: 0, cc: 2, magic: 3, physical: 0, late: 2 },
  adc: { damage: "Xạ thủ Chủ lực", tank: 0, cc: 0, magic: 0, physical: 3, late: 3 },
  support: { damage: "Trợ thủ / Mở giao tranh", tank: 2.5, cc: 2.5, magic: 0.5, physical: 0, late: 1 },
};

function normalizeText(str = "") {
  return str.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase().trim();
}

function SlotPicker({ lane, rows, selectedId, onSelect, catalog }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const uniqueHeroes = Array.from(new Map(rows.map((r) => [r.hero_id, r])).values());
  const filtered = uniqueHeroes
    .filter((r) => !query.trim() || normalizeText(catalog.heroes[r.hero_id] || "").includes(normalizeText(query)))
    .sort((a, b) => (a.lane === lane ? -1 : b.lane === lane ? 1 : 0));
  const filtered = pool.filter((r) => !query.trim() || normalizeText(catalog.heroes[r.hero_id] || "").includes(normalizeText(query)));

  return (
    <div className="relative p-3 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">{LANE[lane]}</span>
        {current && (
          <button type="button" onClick={() => { onSelect(""); setQuery(""); }} className="text-xs text-slate-400 hover:text-rose-400 flex items-center gap-1">
            <X size={13} /> Bỏ chọn
          </button>
        )}
      </div>

      {current ? (
        <div className="flex items-center gap-3 py-1">
          <Asset group="heroes" id={current.hero_id} size={44} catalog={catalog} />
          <div>
            <p className="font-semibold text-slate-100 text-sm">{catalog.heroes[current.hero_id]}</p>
            <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-amber-400 font-medium">Tier {current.tier || "B"}</span>
          </div>
        </div>
      ) : (
        <div className="relative">
          <Search size={14} className="absolute left-2.5 top-2.5 text-slate-500" />
          <input
            type="text"
            value={query}
            placeholder={`Chọn ${LANE[lane]}...`}
            onFocus={() => setOpen(true)}
            onBlur={() => setTimeout(() => setOpen(false), 180)}
            onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
            className="w-full pl-8 pr-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
          {open && (
            <div className="absolute z-50 left-0 right-0 mt-1 max-h-52 overflow-y-auto rounded-lg bg-slate-900 border border-slate-700 shadow-2xl divide-y divide-slate-800">
              {filtered.map((r) => (
                <button
                  key={`${lane}:${r.hero_id}`}
                  type="button"
                  onMouseDown={() => { onSelect(r.hero_id); setQuery(""); setOpen(false); }}
                  className="w-full flex items-center justify-between px-2.5 py-1.5 text-left hover:bg-slate-800"
                >
                  <span className="flex items-center gap-2">
                    <Asset group="heroes" id={r.hero_id} size={24} catalog={catalog} />
                    <span className="text-xs text-slate-100">{catalog.heroes[r.hero_id]}</span>
                  </span>
                  <span className="text-[11px] text-amber-400">{r.tier || "B"}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
export function TeamBuilder({ rows, catalog }) {
  const [team, setTeam] = useState({ top: "", jungle: "", mid: "", adc: "", support: "" });
  const [enemies, setEnemies] = useState([]);
  const [enemyQuery, setEnemyQuery] = useState("");
  const [enemyOpen, setEnemyOpen] = useState(false);

  const selectedEntries = LANES_ORDER.map((lane) => ({
    lane,
    hero: rows.find((r) => r.hero_id === team[lane]),
  }));
  const filled = selectedEntries.filter((e) => e.hero);
  const missingLanes = selectedEntries.filter((e) => !e.hero).map((e) => e.lane);
  const raw = filled.reduce(
    (acc, { hero }) => {
  const trait = HERO_ARCHETYPE[hero.lane] || HERO_ARCHETYPE.top;
      acc.physical += trait.physical;
      acc.magic += trait.magic;
      acc.tank += trait.tank;
      acc.cc += trait.cc;
  return acc;
    },
    { physical: 0, magic: 0, tank: 0, cc: 0 }
  );
  const scores = {
    physical: Math.min(100, Math.round((raw.physical / 8.5) * 100)),
    magic: Math.min(100, Math.round((raw.magic / 6.5) * 100)),
    tank: Math.min(100, Math.round((raw.tank / 5.5) * 100)),
    cc: Math.min(100, Math.round((raw.cc / 6.0) * 100)),
  };
  const targetLane = missingLanes[0];
  const suggestions = targetLane
    ? rows
        .filter((r) => r.lane === targetLane && !Object.values(team).includes(r.hero_id))
        .map((r) => {
  const counterCount = enemies.filter((eId) => r.matchups?.favorable_against?.includes(eId)).length;
  const tierWeight = r.tier === "S+" ? 4 : r.tier === "S" ? 3 : r.tier === "A" ? 2 : 1;
  return { ...r, score: tierWeight + counterCount * 2, counterCount };
        })
        .sort((a, b) => b.score - a.score)
        .slice(0, 4)
    : [];

  const filteredEnemies = rows.filter(
    (r) =>
      !enemies.includes(r.hero_id) &&
      (!enemyQuery.trim() || normalizeText(catalog.heroes[r.hero_id] || "").includes(normalizeText(enemyQuery)))
  );
  return (
    <section aria-labelledby="builder-heading" className="space-y-6">
      <div className="section-head">
        <div>
          <p className="eyebrow">
            <Users size={15} /> PHÒNG PHÂN TÍCH ĐỘI HÌNH 5V5
          </p>
          <h2 id="builder-heading">Team Builder & Gợi ý Cấm/Chọn</h2>
          <p>Chọn đội hình 5 người của team bạn và tướng địch đã pick để chấm điểm cân bằng sát thương, chống chịu và gợi ý lượt chọn tối ưu.</p>
        </div>
        {filled.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setTeam({ top: "", jungle: "", mid: "", adc: "", support: "" });
              setEnemies([]);
            }}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-300"
          >
            Làm mới đội hình
          </button>
        )}
      </div>

      <div>
        <h3 className="text-sm font-semibold text-slate-200 mb-3">1. Đội hình của bạn ({filled.length}/5 vị trí)</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {LANES_ORDER.map((lane) => (
            <SlotPicker
              key={lane}
              lane={lane}
              rows={rows}
              selectedId={team[lane]}
              onSelect={(id) => setTeam((prev) => ({ ...prev, [lane]: id }))}
              catalog={catalog}
            />
          ))}
        </div>
      </div>

      <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800/80 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-200">2. Tướng địch đã chọn ({enemies.length}/5 - Tùy chọn tìm khắc chế)</h3>
          <div className="relative w-full sm:w-64">
            <Search size={14} className="absolute left-2.5 top-2.5 text-slate-500" />
            <input
              type="text"
              disabled={enemies.length >= 5}
              value={enemyQuery}
              placeholder="Thêm tướng địch..."
              onFocus={() => setEnemyOpen(true)}
              onBlur={() => setTimeout(() => setEnemyOpen(false), 180)}
              onChange={(e) => { setEnemyQuery(e.target.value); setEnemyOpen(true); }}
              className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100"
            />
            {enemyOpen && enemies.length < 5 && (
              <div className="absolute z-50 left-0 right-0 mt-1 max-h-48 overflow-y-auto rounded-lg bg-slate-900 border border-slate-700 shadow-2xl divide-y divide-slate-800">
                {filteredEnemies.slice(0, 15).map((r) => (
                  <button
                    key={`enemy:${r.hero_id}`}
                    type="button"
                    onMouseDown={() => {
                      setEnemies((prev) => [...prev, r.hero_id]);
                      setEnemyQuery("");
                      setEnemyOpen(false);
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 text-left hover:bg-slate-800 text-xs text-slate-100"
                  >
                    <Asset group="heroes" id={r.hero_id} size={22} catalog={catalog} />
                    <span>{catalog.heroes[r.hero_id]}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
        {enemies.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {enemies.map((eId) => (
              <span key={eId} className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-rose-950/50 border border-rose-800/50 text-xs text-rose-200">
                <Asset group="heroes" id={eId} size={22} catalog={catalog} />
                {catalog.heroes[eId]}
                <button type="button" onClick={() => setEnemies((prev) => prev.filter((id) => id !== eId))} className="hover:text-white">
                  <X size={13} />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>
      {filled.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
            <h3 className="text-sm font-semibold text-emerald-400 flex items-center gap-2">
              <Shield size={16} /> Phân tích chỉ số đội hình
            </h3>
                       <div className="space-y-2 text-xs">
              <div className="flex justify-between"><span>Sát thương Vật lý</span><span className="font-semibold text-amber-400">{scores.physical}%</span></div>
              <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden"><div className="h-full bg-amber-500" style={{ width: `${scores.physical}%` }} /></div>

              <div className="flex justify-between"><span>Sát thương Phép</span><span className="font-semibold text-indigo-400">{scores.magic}%</span></div>
              <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden"><div className="h-full bg-indigo-500" style={{ width: `${scores.magic}%` }} /></div>

              <div className="flex justify-between"><span>Chống chịu & Mở giao tranh</span><span className="font-semibold text-emerald-400">{scores.tank}%</span></div>
              <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden"><div className="h-full bg-emerald-500" style={{ width: `${scores.tank}%` }} /></div>

              <div className="flex justify-between"><span>Hiệu ứng khống chế (CC)</span><span className="font-semibold text-sky-400">{scores.cc}%</span></div>
              <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden"><div className="h-full bg-sky-500" style={{ width: `${scores.cc}%` }} /></div>
            </div>

            <div className="pt-2 border-t border-slate-800 space-y-1.5 text-xs">
              {scores.tank < 45 && <p className="text-amber-400 flex items-center gap-1.5"><AlertTriangle size={14} /> Đội hình mỏng, thiếu dàn chắn tuyến đầu để mở giao tranh hoặc che chủ lực.</p>}
              {scores.magic < 35 && <p className="text-amber-400 flex items-center gap-1.5"><AlertTriangle size={14} /> Quá thiên về sát thương vật lý, dễ bị team địch lên nhiều giáp khắc chế.</p>}
              {scores.physical < 35 && <p className="text-amber-400 flex items-center gap-1.5"><AlertTriangle size={14} /> Thiếu sát thương vật lý duy trì để ăn mục tiêu lớn (Caesar/Rồng) và đẩy trụ nhanh.</p>}
              {scores.cc < 40 && <p className="text-amber-400 flex items-center gap-1.5"><AlertTriangle size={14} /> Thiếu khống chế cứng, rất khó bắt chết các sát thủ cơ động bên địch.</p>}
              {scores.tank >= 45 && scores.magic >= 35 && scores.physical >= 35 && scores.cc >= 40 && filled.length === 5 && (
                <p className="text-emerald-400 flex items-center gap-1.5"><CheckCircle2 size={14} /> Đội hình công thủ toàn diện, sát thương hỗn hợp chuẩn bài đánh giải!</p>
              )}
            </div>
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
            <h3 className="text-sm font-semibold text-amber-400 flex items-center gap-2">
              <Sparkles size={16} /> {targetLane ? `Gợi ý chốt vị trí ${LANE[targetLane]}` : "Đội hình đã đủ 5 vị trí"}
            </h3>
            {targetLane ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {suggestions.map((s) => (
                  <button
                    key={s.hero_id}
                    type="button"
                    onClick={() => setTeam((prev) => ({ ...prev, [targetLane]: s.hero_id }))}
                    className="flex items-center gap-2.5 p-2.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-left transition-colors"
                  >
                    <Asset group="heroes" id={s.hero_id} size={36} catalog={catalog} />
                    <div>
                      <p className="text-xs font-semibold text-slate-100">{catalog.heroes[s.hero_id]}</p>
                      <span className="text-[11px] text-amber-400">
                        Tier {s.tier || "B"} {s.counterCount > 0 ? `· Khắc chế ${s.counterCount} địch` : ""}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-300 leading-relaxed">
                Bạn đã hoàn thiện đội hình 5 người. Hãy dùng thêm công cụ <strong>AI Coach & Phân tích ảnh</strong> bên dưới để nhờ AI mổ xẻ chiến thuật vận hành hoặc phân tích ảnh kết quả trận đấu!
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
