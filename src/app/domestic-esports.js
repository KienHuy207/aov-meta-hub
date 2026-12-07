"use client";

import { useState } from "react";
import { Award, Search, Shield, Trophy, Users } from "lucide-react";
import esportsData from "../../data/esports_hub.json";

const POS_LABEL = {
  top: "Caesar",
  jungle: "Jungle",
  mid: "Mid",
  adc: "AD",
  support: "Support",
};

const REGION_LABEL = {
  all: "Tất cả khu vực",
  VN: "Việt Nam (AOG)",
  TH: "Thái Lan (RPL)",
  TW: "Đài Bắc Trung Hoa (GCS)",
};

export function DomesticEsportsHub() {
  const [regionFilter, setRegionFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [selectedTeamId, setSelectedTeamId] = useState(esportsData.teams[2]?.id || esportsData.teams[0]?.id);

  const filteredTeams = esportsData.teams.filter((team) => {
    if (regionFilter !== "all" && team.region !== regionFilter) return false;
    if (!query.trim()) return true;
    const q = query.toLowerCase().trim();
    const matchTeam = team.name.toLowerCase().includes(q) || team.short.toLowerCase().includes(q);
    const matchPlayer = [...team.main, ...team.subs, ...team.coaches].some((p) => p.name.toLowerCase().includes(q));
    return matchTeam || matchPlayer;
  });

  const activeTeam = filteredTeams.find((t) => t.id === selectedTeamId) || filteredTeams[0] || null;
  return (
    <section aria-labelledby="domestic-esports-heading" className="space-y-6 mt-6">
      <div className="section-head">
        <div>
          <p className="eyebrow">
            <Trophy size={15} /> DOMESTIC ESPORTS DATABASE · 25 CÂU LẠC BỘ
          </p>
          <h2 id="domestic-esports-heading">Hồ sơ Đội tuyển & Đội hình Mùa giải 2026</h2>
          <p>
            Tra cứu đội hình chính, dự bị và ban huấn luyện của 25 câu lạc bộ thuộc AOG Winter 2026 (VN), RPL Winter 2026 (TH) và GCS Summer 2026 (TW).
          </p>
        </div>
      </div>

      {/* Bộ lọc khu vực & Tìm kiếm */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-slate-900/80 border border-slate-800">
        <div className="flex flex-wrap gap-2">
          {Object.entries(REGION_LABEL).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setRegionFilter(key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                regionFilter === key ? "bg-emerald-600 text-white" : "bg-slate-800 text-slate-300 hover:bg-slate-700"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-72">
          <Search size={14} className="absolute left-3 top-2.5 text-slate-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm tên đội (SGP, BRU...) hoặc tuyển thủ..."
            className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Cột trái: Danh sách 25 đội */}
        <div className="lg:col-span-5 space-y-2 max-h-[540px] overflow-y-auto pr-1">
          {filteredTeams.length ? (
            filteredTeams.map((team) => (
              <button
                key={team.id}
                type="button"
                onClick={() => setSelectedTeamId(team.id)}
                className={`w-full flex items-center justify-between p-3 rounded-xl border text-left transition-all ${
                  activeTeam?.id === team.id
                    ? "bg-slate-800/90 border-emerald-500 shadow-lg"
                    : "bg-slate-900/70 border-slate-800 hover:bg-slate-800/50"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className="w-9 h-9 rounded-lg flex items-center justify-center text-xs font-black text-white shrink-0"
                    style={{ backgroundColor: team.color }}
                  >
                    {team.short}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-slate-100">{team.name}</p>
                    <p className="text-[11px] text-slate-400">
                      {team.region} · {team.league} · {team.season}
                    </p>
                  </div>
                </div>
                <span className="text-[11px] px-2 py-0.5 rounded bg-slate-950 text-slate-400">
                  {team.main.length + team.subs.length} thành viên
                </span>
              </button>
            ))
          ) : (
            <p className="p-4 text-xs text-slate-400 bg-slate-900 rounded-xl border border-slate-800">Không tìm thấy đội tuyển hoặc tuyển thủ phù hợp.</p>
          )}
        </div>

        {/* Cột phải: Thẻ Roster Snapshot chi tiết */}
        <div className="lg:col-span-7">
          {activeTeam ? (
            <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800">
                <div className="flex items-center gap-3.5">
                  <span
                    className="w-12 h-12 rounded-xl flex items-center justify-center text-base font-black text-white"
                    style={{ backgroundColor: activeTeam.color }}
                  >
                    {activeTeam.short}
                  </span>
                  <div>
                    <h3 className="text-lg font-bold text-slate-100">{activeTeam.name}</h3>
                    <p className="text-xs text-emerald-400 font-medium">
                      {REGION_LABEL[activeTeam.region]} · {activeTeam.season} · Roster Snapshot
                    </p>
                  </div>
                </div>
                <span className="text-[11px] px-2.5 py-1 rounded-full bg-slate-950 border border-slate-700 text-slate-300">
                  Nguồn: {activeTeam.source}
                </span>
              </div>

              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5 flex items-center gap-1.5">
                  <Users size={14} className="text-emerald-400" /> Đội hình chính (5 vị trí)
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {activeTeam.main.map((player, idx) => (
                    <div key={idx} className="flex items-center justify-between p-2.5 rounded-lg bg-slate-950 border border-slate-800/90">
                      <span className="text-xs font-semibold text-amber-400">{POS_LABEL[player.pos] || player.pos}</span>
                      <span className="text-sm font-bold text-slate-100">{player.name}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
                    <Shield size={14} className="text-sky-400" /> Tuyển thủ dự bị
                  </h4>
                  {activeTeam.subs.length ? (
                    <ul className="space-y-1.5">
                      {activeTeam.subs.map((sub, idx) => (
                        <li key={idx} className="flex justify-between text-xs px-3 py-1.5 rounded bg-slate-950 border border-slate-800/70">
                          <span className="text-slate-200 font-medium">{sub.name}</span>
                          <span className="text-slate-400">{POS_LABEL[sub.pos] || sub.pos}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-slate-500">Không công bố dự bị trong danh sách mùa giải.</p>
                  )}
                </div>

                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
                    <Award size={14} className="text-purple-400" /> Ban huấn luyện
                  </h4>
                  {activeTeam.coaches.length ? (
                    <ul className="space-y-1.5">
                      {activeTeam.coaches.map((coach, idx) => (
                        <li key={idx} className="flex justify-between text-xs px-3 py-1.5 rounded bg-slate-950 border border-slate-800/70">
                          <span className="text-slate-200 font-medium">{coach.name}</span>
                          <span className="text-slate-400">{coach.role}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-slate-500">Chưa liệt kê HLV trong công bố đội hình.</p>
                  )}
                </div>
              </div>

              <p className="text-[11px] text-slate-400 italic pt-3 border-t border-slate-800/80">
                * Đây là đội hình được công bố cho {activeTeam.league} {activeTeam.season} (cập nhật {esportsData.updated_at}), không mặc định là đội hình ra sân của mọi trận đấu.
              </p>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
