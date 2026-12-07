"use client";

import { useEffect, useState } from "react";
import { Award, Download, Dumbbell, Edit3, Play, PlusCircle, RotateCcw, Shield, Swords, Trophy, Upload, Users, Zap } from "lucide-react";
import esportsData from "../../data/esports_hub.json";
import { Asset } from "./panels";
import { createCareerState, MANAGER_SAVE_KEY, POSITIONS, recalcPlayerOvr, simulateMatchResult, TACTIC_STYLES } from "./manager-engine";

export function AovManager({ rows, catalog }) {
  const [career, setCareer] = useState(null);
  const [subTab, setSubTab] = useState("overview");
  const [newClubName, setNewClubName] = useState("");
  const [newClubShort, setNewClubShort] = useState("");
  const [newClubRegion, setNewClubRegion] = useState("VN");
  const [draftMatch, setDraftMatch] = useState(null);
  const [userPicks, setUserPicks] = useState([]);
  const [enemyPicks, setEnemyPicks] = useState([]);
  const [heroSearch, setHeroSearch] = useState("");
  const [tacticalBoost, setTacticalBoost] = useState(0);
  const [lastMatchReport, setLastMatchReport] = useState(null);
  const [editPlayerId, setEditPlayerId] = useState("");

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(MANAGER_SAVE_KEY) || "null");
      if (saved?.userTeamId) setCareer(saved);
    } catch {}
  }, []);

  function updateCareer(next) {
    setCareer(next);
    try {
      localStorage.setItem(MANAGER_SAVE_KEY, JSON.stringify(next));
    } catch {}
  }

  function exportSave() {
    if (!career) return;
    const blob = new Blob([JSON.stringify(career, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `aov-manager-${career.userTeamId}-2026.json`;
    a.click();
  }

  function importSave(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ""));
        if (parsed?.userTeamId && parsed?.teams) updateCareer(parsed);
      } catch {}
    };
    reader.readAsText(file);
  }
  if (!career) {
    return (
      <section className="space-y-6">
        <div className="section-head">
          <div>
            <p className="eyebrow"><Trophy size={15} /> CAREER MODE · THE ROAD TO AIC 2026</p>
            <h2>AOV Manager – Khởi đầu Sự nghiệp Huấn Luyện Viên</h2>
            <p>Tiếp quản một trong 25 câu lạc bộ thuộc AOG, RPL, GCS hoặc thành lập đội tuyển mới của riêng bạn.</p>
          </div>
          <label className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 cursor-pointer flex items-center gap-1.5">
            <Upload size={14} /> Tải file Save (.json)
            <input type="file" accept=".json" onChange={importSave} className="hidden" />
          </label>
        </div>

        <div className="p-4 rounded-xl bg-slate-900 border border-emerald-800/60 space-y-3">
          <h3 className="text-sm font-bold text-emerald-400 flex items-center gap-2"><PlusCircle size={16} /> Thành lập Đội tuyển Mới</h3>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input type="text" value={newClubName} onChange={(e) => setNewClubName(e.target.value)} placeholder="Tên đội (VD: Saigon Young Stars)..." className="sm:col-span-2 px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100" />
            <input type="text" value={newClubShort} onChange={(e) => setNewClubShort(e.target.value)} placeholder="Viết tắt (VD: SYS)" maxLength={4} className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100 uppercase" />
            <select value={newClubRegion} onChange={(e) => setNewClubRegion(e.target.value)} className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100">
              <option value="VN">Giải Việt Nam (AOG)</option>
              <option value="TH">Giải Thái Lan (RPL)</option>
              <option value="TW">Giải Đài Bắc Trung Hoa (GCS)</option>
            </select>
          </div>
          <button type="button" onClick={() => updateCareer(createCareerState("custom", { name: newClubName, short: newClubShort, region: newClubRegion }))} className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white">
            Bắt đầu sự nghiệp với Đội Mới →
          </button>
        </div>

        <div>
          <h3 className="text-sm font-bold text-slate-200 mb-3">Hoặc tiếp quản một Câu lạc bộ có sẵn (25 đội):</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {esportsData.teams.map((t) => {
              const avg = Math.round(t.main.reduce((s, p) => s + p.ovr, 0) / t.main.length);
              return (
                <button key={t.id} type="button" onClick={() => updateCareer(createCareerState(t.id))} className="p-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-left transition-all flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="w-9 h-9 rounded-lg flex items-center justify-center text-xs font-black text-white shrink-0" style={{ backgroundColor: t.color }}>{t.short}</span>
                    <div>
                      <p className="text-xs font-bold text-slate-100">{t.name}</p>
                      <p className="text-[11px] text-slate-400">{t.league} · {t.region}</p>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-amber-400">OVR {avg}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    );
  }

  const userTeam = career.teams.find((t) => t.id === career.userTeamId);
  const myPlayers = career.players.filter((p) => p.teamId === career.userTeamId);
  const freeAgents = career.players.filter((p) => p.teamId === "free");
  const leagueTeams = career.teams.filter((t) => t.league === userTeam.league).sort((a, b) => b.points - a.points || b.wins - a.wins);
  const nextMatch = career.schedule.find((m) => !m.played && (m.homeId === career.userTeamId || m.awayId === career.userTeamId));

  function playMatch(match, quick = true) {
    const draftBonus = quick ? 0 : userPicks.reduce((acc, hId) => {
      const h = rows.find((r) => r.hero_id === hId);
      return acc + (h?.tier === "S+" ? 1.5 : h?.tier === "S" ? 1 : 0.4);
    }, 0) - 2.5;

    const res = simulateMatchResult(career, match, draftBonus, quick ? 0 : tacticalBoost);
    const nextTeams = career.teams.map((t) => {
      if (t.id !== match.homeId && t.id !== match.awayId) return t;
      const won = t.id === res.winnerId;
      return { ...t, wins: t.wins + (won ? 1 : 0), losses: t.losses + (won ? 0 : 1), points: t.points + (won ? 3 : 0), budget: t.id === career.userTeamId ? t.budget + (won ? 35 : 10) : t.budget };
    });

    const otherUnplayed = career.schedule.filter((m) => !m.played && m.id !== match.id && m.homeId !== career.userTeamId && m.awayId !== career.userTeamId).slice(0, 3);
    const simIds = new Map([[match.id, res]]);
    otherUnplayed.forEach((m) => {
      const aiRes = simulateMatchResult(career, m, 0, 0);
      simIds.set(m.id, aiRes);
      nextTeams.forEach((t) => {
        if (t.id === m.homeId || t.id === m.awayId) {
          const won = t.id === aiRes.winnerId;
          t.wins += won ? 1 : 0;
          t.losses += won ? 0 : 1;
          t.points += won ? 3 : 0;
        }
      });
    });

    const nextSchedule = career.schedule.map((m) => {
      const r = simIds.get(m.id);
      return r ? { ...m, played: true, homeScore: r.homeScore, awayScore: r.awayScore, mvp: r.mvp } : m;
    });

    const homeTeam = career.teams.find((t) => t.id === match.homeId);
    const awayTeam = career.teams.find((t) => t.id === match.awayId);
    setLastMatchReport({ ...res, homeName: homeTeam?.name, awayName: awayTeam?.name });
    setDraftMatch(null);
    setUserPicks([]);
    setEnemyPicks([]);
    setTacticalBoost(0);
    updateCareer({ ...career, teams: nextTeams, schedule: nextSchedule });
  }
  return (
    <section className="space-y-6">
      {/* Header Đội tuyển */}
      <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <span className="w-12 h-12 rounded-xl flex items-center justify-center text-base font-black text-white" style={{ backgroundColor: userTeam.color }}>{userTeam.short}</span>
          <div>
            <p className="text-xs text-emerald-400 font-bold uppercase">{userTeam.league} · Mùa giải {career.seasonYear}</p>
            <h2 className="text-lg font-bold text-slate-100">{userTeam.name}</h2>
            <p className="text-xs text-slate-400">Ngân sách: <strong className="text-amber-400">{userTeam.budget} Tỷ</strong> · Thành tích: <strong className="text-slate-200">{userTeam.wins}T - {userTeam.losses}B</strong></p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={exportSave} className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 flex items-center gap-1.5"><Download size={14} /> Xuất Save</button>
          <button type="button" onClick={() => { localStorage.removeItem(MANAGER_SAVE_KEY); setCareer(null); }} className="px-3 py-1.5 rounded-lg bg-rose-950/70 hover:bg-rose-900 text-xs text-rose-200 flex items-center gap-1.5"><RotateCcw size={14} /> Đổi đội</button>
        </div>
      </div>

      {/* Màn hình Live Ban/Pick 5v5 & Tactical Sim */}
      {draftMatch && (
        <div className="p-5 rounded-2xl bg-slate-900 border-2 border-emerald-500/60 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold text-emerald-400 flex items-center gap-2"><Swords size={18} /> Phòng Cấm/Chọn 5v5 & Chỉ đạo Trận đấu</h3>
            <button type="button" onClick={() => setDraftMatch(null)} className="text-xs text-slate-400 hover:text-white">Hủy bỏ</button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-3 rounded-xl bg-slate-950 border border-emerald-800/50">
              <p className="text-xs font-bold text-emerald-400 mb-2">Đội hình của bạn ({userPicks.length}/5 tướng):</p>
              <div className="flex flex-wrap gap-2 min-h-[44px]">
                {userPicks.map((id) => <button key={id} type="button" onClick={() => setUserPicks(userPicks.filter((x) => x !== id))} className="flex items-center gap-1.5 px-2 py-1 rounded bg-slate-800 text-xs text-slate-100"><Asset group="heroes" id={id} size={24} catalog={catalog} />{catalog.heroes[id]} ×</button>)}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-rose-800/50">
              <p className="text-xs font-bold text-rose-400 mb-2">HLV Đối thủ chọn ({enemyPicks.length}/5 tướng):</p>
              <div className="flex flex-wrap gap-2 min-h-[44px]">
                {enemyPicks.map((id) => <span key={id} className="flex items-center gap-1.5 px-2 py-1 rounded bg-slate-900 text-xs text-slate-300"><Asset group="heroes" id={id} size={24} catalog={catalog} />{catalog.heroes[id]}</span>)}
              </div>
            </div>
          </div>

          {userPicks.length < 5 ? (
            <div className="space-y-2">
              <input type="text" value={heroSearch} onChange={(e) => setHeroSearch(e.target.value)} placeholder="Gõ tên tướng để pick (VD: florentino, nakroth, hayate)..." className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100" />
              <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto p-2 bg-slate-950 rounded-lg">
                {rows.filter((r) => !userPicks.includes(r.hero_id) && !enemyPicks.includes(r.hero_id) && (!heroSearch.trim() || (catalog.heroes[r.hero_id] || "").toLowerCase().includes(heroSearch.toLowerCase()))).slice(0, 24).map((r) => (
                  <button key={r.hero_id} type="button" onClick={() => {
                    const nextUser = [...userPicks, r.hero_id];
                    setUserPicks(nextUser);
                    const pool = rows.filter((x) => !nextUser.includes(x.hero_id) && !enemyPicks.includes(x.hero_id));
                    if (pool.length && enemyPicks.length < 5) {
                      const aiPick = pool[Math.floor(Math.random() * Math.min(15, pool.length))].hero_id;
                      setEnemyPicks([...enemyPicks, aiPick]);
                    }
                  }} className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs text-slate-200">
                    <Asset group="heroes" id={r.hero_id} size={22} catalog={catalog} />{catalog.heroes[r.hero_id]}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="p-3 rounded-xl bg-slate-950 border border-amber-700/50 space-y-2">
              <p className="text-xs font-bold text-amber-400">Chỉ đạo bước ngoặt phút 15 (Tactical Decision):</p>
              <div className="flex flex-wrap gap-2">
                {[["Ép giao tranh Caesar Bạo Chúa (+1.5)", 1.5], ["Chia người đẩy lẻ 2 cánh (+1.0)", 1.0], ["Phòng thủ chờ Xạ thủ đủ đồ (+0.8)", 0.8]].map(([label, val]) => (
                  <button key={label} type="button" onClick={() => setTacticalBoost(val)} className={`px-3 py-1.5 rounded-lg text-xs ${tacticalBoost === val ? "bg-amber-600 text-white font-bold" : "bg-slate-800 text-slate-300"}`}>{label}</button>
                ))}
              </div>
              <button type="button" onClick={() => playMatch(draftMatch, false)} className="mt-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white flex items-center gap-1.5"><Play size={14} /> Bắt đầu thi đấu ngay!</button>
            </div>
          )}
        </div>
      )}

      {/* Báo cáo sau trận */}
      {lastMatchReport && (
        <div className="p-4 rounded-xl bg-slate-900 border border-amber-500/50 space-y-2">
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-bold text-amber-400">Kết quả: {lastMatchReport.homeName} {lastMatchReport.homeScore} - {lastMatchReport.awayScore} {lastMatchReport.awayName} (MVP: {lastMatchReport.mvp})</h3>
            <button type="button" onClick={() => setLastMatchReport(null)} className="text-xs text-slate-400">Đóng</button>
          </div>
          <ul className="text-xs text-slate-300 space-y-1 list-disc pl-4">
            {lastMatchReport.events.map((ev, i) => <li key={i}>{ev}</li>)}
          </ul>
        </div>
      )}

      {/* Thanh điều hướng con */}
      <div className="flex flex-wrap gap-2">
        {[["overview", "Lịch đấu & BXH", Trophy], ["squad", "Đội hình & Tập luyện", Users], ["market", "Chuyển nhượng", Award], ["tactics", "Chiến thuật", Shield], ["editor", "Editor Tùy chỉnh", Edit3]].map(([key, label, Icon]) => (
          <button key={key} type="button" onClick={() => setSubTab(key)} className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 ${subTab === key ? "bg-emerald-600 text-white" : "bg-slate-900 text-slate-300 border border-slate-800"}`}>
            <Icon size={14} /> {label}
          </button>
        ))}
      </div>

      {subTab === "overview" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
            <h3 className="text-sm font-bold text-slate-100">Trận đấu tiếp theo</h3>
            {nextMatch ? (
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                <p className="text-xs text-emerald-400">{nextMatch.stage} · Vòng {nextMatch.round}</p>
                <p className="text-base font-bold text-slate-100">
                  {career.teams.find((t) => t.id === nextMatch.homeId)?.name} <span className="text-slate-500">vs</span> {career.teams.find((t) => t.id === nextMatch.awayId)?.name}
                </p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => { setDraftMatch(nextMatch); setUserPicks([]); setEnemyPicks([]); }} className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white flex items-center gap-1.5"><Swords size={14} /> Cấm/Chọn & Đấu chiến thuật</button>
                  <button type="button" onClick={() => playMatch(nextMatch, true)} className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 flex items-center gap-1.5"><Zap size={14} /> Mô phỏng nhanh</button>
                </div>
              </div>
            ) : <p className="text-xs text-emerald-400">Đã hoàn thành toàn bộ vòng bảng mùa giải!</p>}
          </div>

          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
            <h3 className="text-sm font-bold text-slate-100">Bảng xếp hạng {userTeam.league} 2026</h3>
            <div className="space-y-1.5">
              {leagueTeams.map((t, idx) => (
                <div key={t.id} className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs ${t.id === userTeam.id ? "bg-emerald-950/60 border border-emerald-700/60 font-bold text-emerald-300" : "bg-slate-950 text-slate-300"}`}>
                  <span>#{idx + 1} · {t.name}</span>
                  <span>{t.wins}T - {t.losses}B ({t.points}đ)</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {subTab === "squad" && (
        <div className="space-y-3">
          {myPlayers.map((p) => (
            <div key={p.id} className="p-4 rounded-xl bg-slate-900 border border-slate-800 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-slate-800 text-[11px] font-bold text-amber-400">{POSITIONS.find((x) => x.key === p.pos)?.label}</span>
                  <h4 className="text-sm font-bold text-slate-100">{p.name}</h4>
                  <span className="text-xs text-emerald-400 font-bold">OVR {p.ovr} · POT {p.pot}</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Mechanics {p.stats.mechanics} · Laning {p.stats.laning} · Teamfight {p.stats.teamfight} · Macro {p.stats.macro} · Clutch {p.stats.clutch}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => {
                  if (userTeam.budget < 15) return;
                  const nextPlayers = career.players.map((pl) => {
                    if (pl.id !== p.id) return pl;
                    const upgraded = { ...pl, stats: { ...pl.stats, mechanics: Math.min(99, pl.stats.mechanics + 1), macro: Math.min(99, pl.stats.macro + 1) } };
                    return { ...upgraded, ovr: Math.min(pl.pot, recalcPlayerOvr(upgraded)), form: Math.min(99, pl.form + 4) };
                  });
                  const nextTeams = career.teams.map((t) => t.id === userTeam.id ? { ...t, budget: t.budget - 15 } : t);
                  updateCareer({ ...career, players: nextPlayers, teams: nextTeams });
                }} className="px-3 py-1.5 rounded-lg bg-emerald-600/80 hover:bg-emerald-600 text-xs font-medium text-white flex items-center gap-1">
                  <Dumbbell size={13} /> Tập luyện (-15 Tỷ)
                </button>
                <button type="button" onClick={() => {
                  const nextPlayers = career.players.map((pl) => {
                    if (pl.teamId !== userTeam.id) return pl;
                    if (pl.id === p.id) return { ...pl, isStarter: true };
                    if (pl.pos === p.pos) return { ...pl, isStarter: false };
                    return pl;
                  });
                  updateCareer({ ...career, players: nextPlayers });
                }} className={`px-3 py-1.5 rounded-lg text-xs font-medium ${p.isStarter ? "bg-amber-600 text-white" : "bg-slate-800 text-slate-300"}`}>
                  {p.isStarter ? "Đội hình chính" : "Đưa lên chính"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {subTab === "market" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {freeAgents.map((fa) => (
            <div key={fa.id} className="p-4 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-slate-100">{fa.name} <span className="text-xs text-amber-400">({POSITIONS.find((x) => x.key === fa.pos)?.label})</span></p>
                <p className="text-xs text-slate-400">OVR {fa.ovr} · POT {fa.pot} · Phí chuyển nhượng: <strong className="text-emerald-400">{fa.price} Tỷ</strong></p>
              </div>
              <button type="button" disabled={userTeam.budget < fa.price} onClick={() => {
                const nextPlayers = career.players.map((pl) => pl.id === fa.id ? { ...pl, teamId: userTeam.id, isStarter: false } : pl);
                const nextTeams = career.teams.map((t) => t.id === userTeam.id ? { ...t, budget: t.budget - fa.price } : t);
                updateCareer({ ...career, players: nextPlayers, teams: nextTeams });
              }} className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-xs font-bold text-white">
                Chiêu mộ
              </button>
            </div>
          ))}
        </div>
      )}

      {subTab === "tactics" && (
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-4">
          <h3 className="text-sm font-bold text-slate-100">Thiết lập Giáo án Chiến thuật Đội tuyển</h3>
          {Object.entries(TACTIC_STYLES).map(([phase, opts]) => (
            <div key={phase} className="space-y-1.5">
              <p className="text-xs font-semibold text-emerald-400 uppercase">{phase === "early" ? "Đầu trận (Early Game)" : phase === "mid" ? "Giữa trận (Mid Game)" : "Cuối trận (Late Game)"}</p>
              <div className="flex flex-wrap gap-2">
                {opts.map((opt) => (
                  <button key={opt.id} type="button" onClick={() => updateCareer({ ...career, tactics: { ...career.tactics, [phase]: opt.id } })} className={`px-3 py-2 rounded-lg text-xs border ${career.tactics[phase] === opt.id ? "bg-emerald-950/70 border-emerald-500 text-emerald-200 font-bold" : "bg-slate-950 border-slate-800 text-slate-400"}`}>
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {subTab === "editor" && (
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-4">
          <h3 className="text-sm font-bold text-amber-400">Editor Thế Giới (Chỉnh sửa Tên đội, Tuyển thủ & Chỉ số)</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input type="text" value={userTeam.name} onChange={(e) => updateCareer({ ...career, teams: career.teams.map((t) => t.id === userTeam.id ? { ...t, name: e.target.value } : t) })} placeholder="Tên đội tuyển..." className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100" />
            <input type="number" value={userTeam.budget} onChange={(e) => updateCareer({ ...career, teams: career.teams.map((t) => t.id === userTeam.id ? { ...t, budget: Number(e.target.value) || 0 } : t) })} placeholder="Ngân sách (Tỷ)..." className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100" />
          </div>
          <select value={editPlayerId} onChange={(e) => setEditPlayerId(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100">
            <option value="">-- Chọn tuyển thủ để chỉnh sửa tên / OVR --</option>
            {myPlayers.map((p) => <option key={p.id} value={p.id}>{p.name} ({POSITIONS.find((x) => x.key === p.pos)?.label} - OVR {p.ovr})</option>)}
          </select>
          {editPlayerId && (() => {
            const target = myPlayers.find((p) => p.id === editPlayerId);
            if (!target) return null;
            return (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 rounded-lg bg-slate-950 border border-slate-800">
                <input type="text" value={target.name} onChange={(e) => updateCareer({ ...career, players: career.players.map((p) => p.id === target.id ? { ...p, name: e.target.value } : p) })} className="px-3 py-1.5 rounded bg-slate-900 border border-slate-700 text-xs text-slate-100" />
                <input type="number" min={60} max={99} value={target.ovr} onChange={(e) => updateCareer({ ...career, players: career.players.map((p) => p.id === target.id ? { ...p, ovr: Math.min(99, Math.max(60, Number(e.target.value) || 75)) } : p) })} className="px-3 py-1.5 rounded bg-slate-900 border border-slate-700 text-xs text-slate-100" />
                <input type="number" min={60} max={99} value={target.pot} onChange={(e) => updateCareer({ ...career, players: career.players.map((p) => p.id === target.id ? { ...p, pot: Math.min(99, Math.max(60, Number(e.target.value) || 80)) } : p) })} className="px-3 py-1.5 rounded bg-slate-900 border border-slate-700 text-xs text-slate-100" />
              </div>
            );
          })()}
        </div>
      )}
    </section>
  );
}
