"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, Search, Shield, Sparkles, Users, X } from "lucide-react";
import { Asset, LANE } from "./panels";

const LANES_ORDER = ["top", "jungle", "mid", "adc", "support"];

const HERO_ARCHETYPE = {
  top: { tank: 2, cc: 1, magic: 0, physical: 2 },
  jungle: { tank: 0.5, cc: 1, magic: 0.5, physical: 2.5 },
  mid: { tank: 0, cc: 2, magic: 3, physical: 0 },
  adc: { tank: 0, cc: 0, magic: 0, physical: 3 },
  support: { tank: 2.5, cc: 2.5, magic: 0.5, physical: 0 },
};

function normalizeText(str = "") {
  return str.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase().trim();
}

function SlotPicker({ lane, rows, selectedId, onSelect, catalog }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const uniqueHeroes = Array.from(new Map(rows.map((r) => [r.hero_id, r])).values());
  const current = uniqueHeroes.find((r) => r.hero_id === selectedId);
  const filtered = uniqueHeroes
    .filter((r) => !query.trim() || normalizeText(catalog.heroes[r.hero_id] || "").includes(normalizeText(query)))
    .sort((a, b) => (a.lane === lane ? -1 : b.lane === lane ? 1 : 0));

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
            placeholder={`Gõ tên tướng (${LANE[lane]})...`}
            onFocus={() => setOpen(true)}
            onBlur={() => setTimeout(() => setOpen(false), 180)}
            onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
            className="w-full pl-8 pr-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
          {open && (
            <div className="absolute z-50 left-0 right-0 mt-1 max-h-52 overflow-y-auto rounded-lg bg-slate-900 border border-slate-700 shadow-2xl divide-y divide-slate-800">
              {filtered.map((r) => (
                <button key={`${lane}:${r.hero_id}`} type="button" onMouseDown={() => { onSelect(r.hero_id); setQuery(""); setOpen(false); }} className="w-full flex items-center justify-between px-2.5 py-1.5 text-left hover:bg-slate-800">
                  <span className="flex items-center gap-2"><Asset group="heroes" id={r.hero_id} size={24} catalog={catalog} /><span className="text-xs text-slate-100">{catalog.heroes[r.hero_id]}</span></span>
                  <span className="text-[11px] text-slate-400">{LANE[r.lane]} · {r.tier || "B"}</span>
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

  const uniqueHeroes = Array.from(new Map(rows.map((r) => [r.hero_id, r])).values());
  const selectedEntries = LANES_ORDER.map((lane) => ({
    lane,
    hero: uniqueHeroes.find((r) => r.hero_id === team[lane]),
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
    ? uniqueHeroes
        .filter((r) => r.lane === targetLane && !Object.values(team).includes(r.hero_id))
        .map((r) => {
          const counterCount = enemies.filter((eId) => r.matchups?.favorable_against?.includes(eId)).length;
          const tierWeight = r.tier === "S+" ? 4 : r.tier === "S" ? 3 : r.tier === "A" ? 2 : 1;
          return { ...r, score: tierWeight + counterCount * 2, counterCount };
        })
        .sort((a, b) => b.score - a.score)
        .slice(0, 4)
    : [];

  const filteredEnemies = uniqueHeroes.filter(
    (r) => !enemies.includes(r.hero_id) && (!enemyQuery.trim() || normalizeText(catalog.heroes[r.hero_id] || "").includes(normalizeText(enemyQuery)))
  );
