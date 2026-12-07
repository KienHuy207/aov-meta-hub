"use client";

import { useEffect, useState } from "react";
import { Award, Download, Dumbbell, Edit3, Eye, Play, PlusCircle, RefreshCw, RotateCcw, Shield, Swords, Trophy, Upload, Users, Zap } from "lucide-react";
import esportsData from "../../data/esports_hub.json";
import { Asset } from "./panels";
import { createCareerState, generateSoloQueue, MANAGER_SAVE_KEY, POSITIONS, recalcPlayerOvr, simulateBroadcastMatch, TACTIC_STYLES } from "./manager-engine";

export function AovManager({ rows, catalog }) {
  const [career, setCareer] = useState(null);
  const [subTab, setSubTab] = useState("overview");
  const [marketTab, setMarketTab] = useState("soloq");
  const [newClubName, setNewClubName] = useState("");
  const [newClubShort, setNewClubShort] = useState("");
  const [newClubRegion, setNewClubRegion] = useState("VN");

  const [draftMatch, setDraftMatch] = useState(null);
  const [draftPhase, setDraftPhase] = useState("ban");
  const [userBans, setUserBans] = useState([]);
  const [enemyBans, setEnemyBans] = useState([]);
  const [userPicks, setUserPicks] = useState(["", "", "", "", ""]);
  const [enemyPicks, setEnemyPicks] = useState([]);
  const [heroSearch, setHeroSearch] = useState("");
  const [tacticalBoost, setTacticalBoost] = useState(0);
  const [lastReport, setLastReport] = useState(null);
  const [editPlayerId, setEditPlayerId] = useState("");

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(MANAGER_SAVE_KEY) || "null");
      if (saved?.userTeamId) setCareer(saved);
    } catch {}
  }, []);

  function updateCareer(next) {
    setCareer(next);
    try { localStorage.setItem(MANAGER_SAVE_KEY, JSON.stringify(next)); } catch {}
  }

  function exportSave() {
    if (!career) return;
    const blob = new Blob([JSON.stringify(career, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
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
      </section>
    );
  }

  const userTeam = career.teams.find((t) => t.id === career.userTeamId);
  const myStarters = POSITIONS.map((pos, idx) => career.players.find((p) => p.teamId === career.userTeamId && p.isStarter && p.pos === pos.key) || career.players.filter((p) => p.teamId === career.userTeamId && p.isStarter)[idx]);
  const myPlayers = career.players.filter((p) => p.teamId === career.userTeamId);
  const leagueTeams = career.teams.filter((t) => t.league === userTeam.league).sort((a, b) => b.points - a.points || b.wins - a.wins);
  const nextMatch = career.schedule.find((m) => !m.played && (m.homeId === career.userTeamId || m.awayId === career.userTeamId));
  const uniqueHeroes = Array.from(new Map(rows.map((r) => [r.hero_id, r])).values());

  function startDraft(match) {
    setDraftMatch(match);
    setDraftPhase("ban");
    setUserBans([]);
    setEnemyBans([]);
    setUserPicks(["", "", "", "", ""]);
    setEnemyPicks([]);
    setTacticalBoost(0);
    setHeroSearch("");
  }

  function handleDraftHeroClick(heroId) {
    const unavailable = new Set([...userBans, ...enemyBans, ...userPicks.filter(Boolean), ...enemyPicks]);
    if (unavailable.has(heroId)) return;

    if (draftPhase === "ban") {
      const nextUserBans = [...userBans, heroId];
      setUserBans(nextUserBans);
      const pool = uniqueHeroes.filter((h) => !unavailable.has(h.hero_id) && h.hero_id !== heroId && !enemyBans.includes(h.hero_id));
      const aiBan = pool[Math.floor(Math.random() * Math.min(12, pool.length))]?.hero_id;
      if (aiBan && enemyBans.length < 4) setEnemyBans([...enemyBans, aiBan]);
      if (nextUserBans.length >= 4) setDraftPhase("pick");
      return;
    }

    const emptySlot = userPicks.findIndex((x) => !x);
    if (emptySlot === -1) return;
    const nextPicks = [...userPicks];
    nextPicks[emptySlot] = heroId;
    setUserPicks(nextPicks);

    const pool = uniqueHeroes.filter((h) => !unavailable.has(h.hero_id) && h.hero_id !== heroId);
    if (pool.length && enemyPicks.length < 5) {
      const aiPick = pool[Math.floor(Math.random() * Math.min(15, pool.length))].hero_id;
      setEnemyPicks([...enemyPicks, aiPick]);
    }
  }

  function finishMatch(match, quick = true) {
    const cleanUserPicks = quick ? [] : userPicks.filter(Boolean);
    const draftBonus = quick ? 0 : cleanUserPicks.reduce((acc, hId) => {
      const h = uniqueHeroes.find((r) => r.hero_id === hId);
      return acc + (h?.tier === "S+" ? 1.4 : h?.tier === "S" ? 0.9 : 0.3);
    }, 0) - 2.2;

    const report = simulateBroadcastMatch(career, match, cleanUserPicks, enemyPicks, uniqueHeroes, quick ? 0 : draftBonus + tacticalBoost);
    const nextTeams = career.teams.map((t) => {
      if (t.id !== match.homeId && t.id !== match.awayId) return t;
      const won = t.id === report.winnerId;
      return { ...t, wins: t.wins + (won ? 1 : 0), losses: t.losses + (won ? 0 : 1), points: t.points + (won ? 3 : 0), budget: t.id === career.userTeamId ? t.budget + (won ? 40 : 15) : t.budget };
    });

    const otherMatches = career.schedule.filter((m) => !m.played && m.id !== match.id && m.homeId !== career.userTeamId && m.awayId !== career.userTeamId).slice(0, 3);
    const simMap = new Map([[match.id, report]]);
    otherMatches.forEach((m) => {
      const aiRep = simulateBroadcastMatch(career, m, [], [], uniqueHeroes, 0);
      simMap.set(m.id, aiRep);
      nextTeams.forEach((t) => {
        if (t.id === m.homeId || t.id === m.awayId) {
          const won = t.id === aiRep.winnerId;
          t.wins += won ? 1 : 0; t.losses += won ? 0 : 1; t.points += won ? 3 : 0;
        }
      });
    });

    const nextSchedule = career.schedule.map((m) => {
      const r = simMap.get(m.id);
      return r ? { ...m, played: true, homeScore: r.homeScore, awayScore: r.awayScore, mvp: r.mvp } : m;
    });

    const homeTeam = career.teams.find((t) => t.id === match.homeId);
    const awayTeam = career.teams.find((t) => t.id === match.awayId);
    setLastReport({ ...report, homeTeam, awayTeam });
    setDraftMatch(null);
    updateCareer({ ...career, teams: nextTeams, schedule: nextSchedule });
  }

  const foeTeam = draftMatch ? career.teams.find((t) => t.id === (draftMatch.homeId === career.userTeamId ? draftMatch.awayId : draftMatch.homeId)) : null;
  const foeStarters = foeTeam ? POSITIONS.map((pos, idx) => career.players.find((p) => p.teamId === foeTeam.id && p.isStarter && p.pos === pos.key) || career.players.filter((p) => p.teamId === foeTeam.id && p.isStarter)[idx]) : [];

  return (
    <section className="space-y-6">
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

      {draftMatch && foeTeam && (
        <div className="p-5 rounded-2xl bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 border-2 border-amber-500/60 space-y-5 shadow-2xl">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <span className="text-xs font-black uppercase tracking-widest text-amber-400">BROADCAST BAN / PICK · {draftMatch.stage}</span>
            <span className="px-3 py-1 rounded-full bg-emerald-950 border border-emerald-500/50 text-xs font-bold text-emerald-300">
              {draftPhase === "ban" ? `GIAI ĐOẠN CẤM (${userBans.length}/4 lượt)` : `GIAI ĐOẠN CHỌN TƯỚNG (${userPicks.filter(Boolean).length}/5 vị trí)`}
            </span>
            <button type="button" onClick={() => setDraftMatch(null)} className="text-xs text-slate-400 hover:text-white">Thoát phòng</button>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-blue-950/40 border border-blue-800/50 px-3 py-2 rounded-xl">
              <span className="text-xs font-black text-blue-300 uppercase">{userTeam.name} (BLUE)</span>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-bold text-rose-400 mr-1">BAN:</span>
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="w-8 h-8 rounded bg-slate-950 border border-slate-700 flex items-center justify-center overflow-hidden grayscale">
                    {userBans[i] ? <Asset group="heroes" id={userBans[i]} size={32} catalog={catalog} /> : <span className="text-[10px] text-slate-600">{i + 1}</span>}
                  </div>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-5 gap-2">
              {POSITIONS.map((pos, idx) => (
                <div key={pos.key} className="rounded-xl bg-slate-950 border border-blue-900/60 overflow-hidden flex flex-col items-center">
                  <div className="w-full h-20 bg-slate-900 flex items-center justify-center relative">
                    {userPicks[idx] ? <Asset group="heroes" id={userPicks[idx]} size={64} catalog={catalog} /> : <span className="text-[11px] text-slate-600">{pos.label}</span>}
                    {userPicks[idx] && <button type="button" onClick={() => { const next = [...userPicks]; next[idx] = ""; setUserPicks(next); }} className="absolute top-1 right-1 bg-black/70 text-white text-[10px] px-1 rounded">×</button>}
                  </div>
                  <div className="w-full bg-blue-950/80 py-1 text-center">
                    <p className="text-[11px] font-black text-white truncate px-1">{myStarters[idx]?.name || pos.label}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-rose-950/40 border border-rose-800/50 px-3 py-2 rounded-xl">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-bold text-rose-400 mr-1">BAN:</span>
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="w-8 h-8 rounded bg-slate-950 border border-slate-700 flex items-center justify-center overflow-hidden grayscale">
                    {enemyBans[i] ? <Asset group="heroes" id={enemyBans[i]} size={32} catalog={catalog} /> : <span className="text-[10px] text-slate-600">{i + 1}</span>}
                  </div>
                ))}
              </div>
              <span className="text-xs font-black text-rose-300 uppercase">{foeTeam.name} (RED)</span>
            </div>
            <div className="grid grid-cols-5 gap-2">
              {POSITIONS.map((pos, idx) => (
                <div key={pos.key} className="rounded-xl bg-slate-950 border border-rose-900/60 overflow-hidden flex flex-col items-center">
                  <div className="w-full h-20 bg-slate-900 flex items-center justify-center">
                    {enemyPicks[idx] ? <Asset group="heroes" id={enemyPicks[idx]} size={64} catalog={catalog} /> : <span className="text-[11px] text-slate-600">{pos.label}</span>}
                  </div>
                  <div className="w-full bg-rose-950/80 py-1 text-center">
                    <p className="text-[11px] font-black text-white truncate px-1">{foeStarters[idx]?.name || pos.label}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {userPicks.filter(Boolean).length < 5 ? (
            <div className="space-y-2 pt-2 border-t border-slate-800">
              <input type="text" value={heroSearch} onChange={(e) => setHeroSearch(e.target.value)} placeholder={draftPhase === "ban" ? "Bấm chọn tướng muốn CẤM..." : "Bấm chọn tướng cho vị trí còn trống..."} className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100" />
              <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto p-2 bg-slate-950 rounded-lg">
                {uniqueHeroes.filter((r) => !heroSearch.trim() || (catalog.heroes[r.hero_id] || "").toLowerCase().includes(heroSearch.toLowerCase())).slice(0, 32).map((r) => {
                  const used = [...userBans, ...enemyBans, ...userPicks, ...enemyPicks].includes(r.hero_id);
                  return (
                    <button key={r.hero_id} type="button" disabled={used} onClick={() => handleDraftHeroClick(r.hero_id)} className={`flex items-center gap-1.5 px-2 py-1 rounded border text-xs ${used ? "opacity-30 border-slate-800" : draftPhase === "ban" ? "bg-rose-950/40 border-rose-800/60 hover:bg-rose-900/60 text-rose-200" : "bg-slate-900 border-slate-700 hover:bg-slate-800 text-slate-100"}`}>
                      <Asset group="heroes" id={r.hero_id} size={22} catalog={catalog} />{catalog.heroes[r.hero_id]}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="p-3.5 rounded-xl bg-slate-950 border border-amber-600/60 space-y-2.5">
              <p className="text-xs font-bold text-amber-400">Chỉ đạo chiến thuật trong trận (Tactical Call):</p>
              <div className="flex flex-wrap gap-2">
                {[["Ép giao tranh Caesar Bạo Chúa (+1.5)", 1.5], ["Chia người đẩy lẻ 2 cánh (+1.0)", 1.0], ["Đánh chậm bảo kê AD cuối game (+0.8)", 0.8]].map(([label, val]) => (
                  <button key={label} type="button" onClick={() => setTacticalBoost(val)} className={`px-3 py-1.5 rounded-lg text-xs ${tacticalBoost === val ? "bg-amber-600 text-white font-bold" : "bg-slate-800 text-slate-300"}`}>{label}</button>
                ))}
              </div>
              <button type="button" onClick={() => finishMatch(draftMatch, false)} className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white flex items-center gap-1.5"><Play size={14} /> Bắt đầu thi đấu ngay!</button>
            </div>
          )}
        </div>
      )}
      {lastReport && (
        <div className="p-5 rounded-2xl bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 border border-amber-500/50 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <span className="text-xs font-black text-emerald-400">{lastReport.winnerId === lastReport.homeTeam?.id ? "VICTORY" : "DEFEAT"} · {lastReport.homeTeam?.name}</span>
            <span className="px-3 py-1 rounded bg-slate-950 border border-slate-700 text-sm font-black text-white">{lastReport.homeScore} — {lastReport.gameTime} — {lastReport.awayScore}</span>
            <div className="flex items-center gap-3">
              <span className="text-xs font-black text-rose-400">{lastReport.awayTeam?.name} · {lastReport.winnerId === lastReport.awayTeam?.id ? "VICTORY" : "DEFEAT"}</span>
              <button type="button" onClick={() => setLastReport(null)} className="text-xs text-slate-400 hover:text-white">Đóng</button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
            <div className="lg:col-span-4 space-y-2">
              {lastReport.homeBox.map((p, i) => (
                <div key={i} className="p-2 rounded-lg bg-slate-950/90 border border-slate-800 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Asset group="heroes" id={p.heroId} size={34} catalog={catalog} />
                    <div>
                      <p className="text-xs font-bold text-slate-100">{p.name} <span className="text-amber-400">({p.k}/{p.d}/{p.a})</span></p>
                      <div className="flex gap-1 mt-0.5">{p.items.map((it, idx) => <Asset key={idx} group="items" id={it} size={16} catalog={catalog} />)}</div>
                    </div>
                  </div>
                  <div className="text-right text-[10px]">
                    <p className="text-slate-200 font-bold">Gây ST: {p.dmgDealt}k</p>
                    <p className="text-rose-400">Chịu ST: {p.dmgTaken}k</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="lg:col-span-4 p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5 text-center">
              <p className="text-xs font-black tracking-widest text-amber-400 uppercase">GAME STATS</p>
              <div className="flex justify-between text-xs border-b border-slate-800 pb-1"><span>{lastReport.homeKDA}</span><span className="text-slate-400">K / D / A</span><span>{lastReport.awayKDA}</span></div>
              <div className="flex justify-between text-xs border-b border-slate-800 pb-1"><span>{lastReport.homeGold}</span><span className="text-slate-400">GOLD</span><span>{lastReport.awayGold}</span></div>
              <div className="flex justify-between text-xs border-b border-slate-800 pb-1"><span>{lastReport.homeTowers}</span><span className="text-slate-400">TOWER</span><span>{lastReport.awayTowers}</span></div>
              <div className="flex justify-between text-xs border-b border-slate-800 pb-1"><span>{lastReport.homeDragons} / {lastReport.homeSlayers}</span><span className="text-slate-400">DRAGON / SLAYER</span><span>{lastReport.awayDragons} / {lastReport.awaySlayers}</span></div>
              <p className="text-xs font-bold text-emerald-400 pt-1">MVP TRẬN ĐẤU: {lastReport.mvp}</p>
            </div>

            <div className="lg:col-span-4 space-y-2">
              {lastReport.awayBox.map((p, i) => (
                <div key={i} className="p-2 rounded-lg bg-slate-950/90 border border-slate-800 flex items-center justify-between gap-2">
                  <div className="text-left text-[10px]">
                    <p className="text-slate-200 font-bold">Gây ST: {p.dmgDealt}k</p>
                    <p className="text-rose-400">Chịu ST: {p.dmgTaken}k</p>
                  </div>
                  <div className="flex items-center gap-2 text-right">
                    <div>
                      <p className="text-xs font-bold text-slate-100"><span className="text-amber-400">({p.k}/{p.d}/{p.a})</span> {p.name}</p>
                      <div className="flex justify-end gap-1 mt-0.5">{p.items.map((it, idx) => <Asset key={idx} group="items" id={it} size={16} catalog={catalog} />)}</div>
                    </div>
                    <Asset group="heroes" id={p.heroId} size={34} catalog={catalog} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {[["overview", "Lịch đấu & BXH", Trophy], ["squad", "Đội hình & Tập luyện", Users], ["market", "TTCN & Rank Thách Đấu", Award], ["tactics", "Chiến thuật", Shield], ["editor", "Editor Tùy chỉnh", Edit3]].map(([key, label, Icon]) => (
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
                <p className="text-base font-bold text-slate-100">{career.teams.find((t) => t.id === nextMatch.homeId)?.name} <span className="text-slate-500">vs</span> {career.teams.find((t) => t.id === nextMatch.awayId)?.name}</p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => startDraft(nextMatch)} className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white flex items-center gap-1.5"><Swords size={14} /> Broadcast Ban/Pick & Thi đấu</button>
                  <button type="button" onClick={() => finishMatch(nextMatch, true)} className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 flex items-center gap-1.5"><Zap size={14} /> Mô phỏng nhanh</button>
                </div>
              </div>
            ) : <p className="text-xs text-emerald-400">Đã hoàn thành toàn bộ vòng bảng mùa giải!</p>}
          </div>
          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
            <h3 className="text-sm font-bold text-slate-100">Bảng xếp hạng {userTeam.league} 2026</h3>
            <div className="space-y-1.5">
              {leagueTeams.map((t, idx) => (
                <div key={t.id} className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs ${t.id === userTeam.id ? "bg-emerald-950/60 border border-emerald-700/60 font-bold text-emerald-300" : "bg-slate-950 text-slate-300"}`}>
                  <span>#{idx + 1} · {t.name}</span><span>{t.wins}T - {t.losses}B ({t.points}đ)</span>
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
                <p className="text-[11px] text-slate-400 mt-1">Mechanics {p.stats.mechanics} · Laning {p.stats.laning} · Teamfight {p.stats.teamfight} · Macro {p.stats.macro} · Clutch {p.stats.clutch}</p>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => {
                  if (userTeam.budget < 15) return;
                  const nextPlayers = career.players.map((pl) => pl.id !== p.id ? pl : { ...pl, ovr: Math.min(pl.pot, pl.ovr + 1), form: Math.min(99, pl.form + 4) });
                  updateCareer({ ...career, players: nextPlayers, teams: career.teams.map((t) => t.id === userTeam.id ? { ...t, budget: t.budget - 15 } : t) });
                }} className="px-3 py-1.5 rounded-lg bg-emerald-600/80 hover:bg-emerald-600 text-xs font-medium text-white flex items-center gap-1"><Dumbbell size={13} /> Tập luyện (-15 Tỷ)</button>
                <button type="button" onClick={() => {
                  const nextPlayers = career.players.map((pl) => pl.teamId !== userTeam.id ? pl : pl.id === p.id ? { ...pl, isStarter: true } : pl.pos === p.pos ? { ...pl, isStarter: false } : pl);
                  updateCareer({ ...career, players: nextPlayers });
                }} className={`px-3 py-1.5 rounded-lg text-xs font-medium ${p.isStarter ? "bg-amber-600 text-white" : "bg-slate-800 text-slate-300"}`}>{p.isStarter ? "Đội hình chính" : "Đưa lên chính"}</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {subTab === "market" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-2">
              <button type="button" onClick={() => setMarketTab("soloq")} className={`px-3 py-1.5 rounded-lg text-xs font-bold ${marketTab === "soloq" ? "bg-amber-600 text-white" : "bg-slate-800 text-slate-300"}`}>BXH Thách Đấu (Solo Queue 20 Tài năng trẻ)</button>
              <button type="button" onClick={() => setMarketTab("clubs")} className={`px-3 py-1.5 rounded-lg text-xs font-bold ${marketTab === "clubs" ? "bg-emerald-600 text-white" : "bg-slate-800 text-slate-300"}`}>Mua Tuyển thủ từ 24 CLB & Tự do</button>
            </div>
            {marketTab === "soloq" && (
              <button type="button" onClick={() => {
                const others = career.players.filter((p) => p.teamId !== "soloq");
                updateCareer({ ...career, players: [...others, ...generateSoloQueue(20)] });
              }} className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-emerald-400 flex items-center gap-1.5"><RefreshCw size={13} /> Làm mới BXH Thách Đấu</button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {(marketTab === "soloq" ? career.players.filter((p) => p.teamId === "soloq") : career.players.filter((p) => p.teamId !== userTeam.id && p.teamId !== "soloq")).slice(0, 30).map((pl) => {
              const club = career.teams.find((t) => t.id === pl.teamId);
              return (
                <div key={pl.id} className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-slate-100">
                      {pl.rankStars ? <span className="text-amber-400 mr-1.5">★ {pl.rankStars} Sao</span> : null}
                      {pl.name} <span className="text-emerald-400">({POSITIONS.find((x) => x.key === pl.pos)?.label} · {pl.age}t)</span>
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {club ? `CLB: ${club.name}` : pl.teamId === "soloq" ? "Cao thủ Solo Queue" : "Tuyển thủ Tự do"} · {pl.scouted ? `OVR ${pl.ovr} · POT ${pl.pot}` : "Chưa Scout chỉ số"} · Giá: <strong className="text-amber-400">{pl.price} Tỷ</strong>
                    </p>
                  </div>
                  <div className="flex gap-1.5">
                    {!pl.scouted && (
                      <button type="button" onClick={() => {
                        if (userTeam.budget < 5) return;
                        updateCareer({ ...career, players: career.players.map((x) => x.id === pl.id ? { ...x, scouted: true } : x), teams: career.teams.map((t) => t.id === userTeam.id ? { ...t, budget: t.budget - 5 } : t) });
                      }} className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] text-sky-400 flex items-center gap-1"><Eye size={12} /> Scout (-5T)</button>
                    )}
                    <button type="button" disabled={userTeam.budget < pl.price} onClick={() => {
                      updateCareer({ ...career, players: career.players.map((x) => x.id === pl.id ? { ...x, teamId: userTeam.id, isStarter: false, scouted: true } : x), teams: career.teams.map((t) => t.id === userTeam.id ? { ...t, budget: t.budget - pl.price } : t) });
                    }} className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-xs font-bold text-white">Ký HĐ</button>
                  </div>
                </div>
              );
            })}
          </div>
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
                  <button key={opt.id} type="button" onClick={() => updateCareer({ ...career, tactics: { ...career.tactics, [phase]: opt.id } })} className={`px-3 py-2 rounded-lg text-xs border ${career.tactics[phase] === opt.id ? "bg-emerald-950/70 border-emerald-500 text-emerald-200 font-bold" : "bg-slate-950 border-slate-800 text-slate-400"}`}>{opt.label}</button>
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
            <input type="text" value={userTeam.name} onChange={(e) => updateCareer({ ...career, teams: career.teams.map((t) => t.id === userTeam.id ? { ...t, name: e.target.value } : t) })} className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100" />
            <input type="number" value={userTeam.budget} onChange={(e) => updateCareer({ ...career, teams: career.teams.map((t) => t.id === userTeam.id ? { ...t, budget: Number(e.target.value) || 0 } : t) })} className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100" />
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
