import esportsData from "../../data/esports_hub.json";

export const MANAGER_SAVE_KEY = "aov-manager-career:v2";

export const POSITIONS = [
  { key: "top", label: "Caesar" },
  { key: "jungle", label: "Jungle" },
  { key: "mid", label: "Mid" },
  { key: "adc", label: "AD" },
  { key: "support", label: "Support" },
];

export const TACTIC_STYLES = {
  early: [
    { id: "aggressive", label: "Đánh phủ đầu (Ép đường & Cướp rừng sớm)", early: 10, late: -4, fight: 4, macro: 0 },
    { id: "control", label: "Kiểm soát an toàn (Farm & Giữ trụ)", early: 2, late: 8, fight: 0, macro: 6 },
  ],
  mid: [
    { id: "objectives", label: "Ưu tiên mục tiêu lớn (Rồng & Caesar)", early: 0, late: 4, fight: 0, macro: 10 },
    { id: "skirmish", label: "Giao tranh liên tục & Đẩy lẻ", early: 4, late: 0, fight: 10, macro: 2 },
  ],
  late: [
    { id: "protect", label: "Bảo kê Xạ thủ chủ lực", early: -2, late: 12, fight: 4, macro: 4 },
    { id: "engage", label: "Mở giao tranh tổng & Bắt chủ lực địch", early: 2, late: 8, fight: 8, macro: 2 },
  ],
};

function buildPlayerObject(raw, teamId, isSub = false, idx = 0) {
  const ovr = raw.ovr || 78;
  const pot = raw.pot || Math.min(96, ovr + 4);
  const spread = (offset) => Math.max(55, Math.min(98, ovr + offset));
  return {
    id: `${teamId}_${isSub ? "sub" : "main"}_${idx}_${raw.name.replace(/\s+/g, "")}`,
    name: raw.name,
    pos: raw.pos,
    teamId,
    isStarter: !isSub,
    age: 19 + ((idx + ovr) % 6),
    ovr,
    pot,
    form: 80,
    stamina: 96,
    price: Math.round(ovr * 1.9),
    stats: {
      mechanics: spread(2),
      laning: spread(1),
      teamfight: spread(0),
      macro: spread(-1),
      consistency: spread(0),
      clutch: spread(1),
      heroPool: spread(-1),
    },
  };
}

export function recalcPlayerOvr(player) {
  const s = player.stats;
  return Math.round(
    (s.mechanics * 1.3 + s.laning * 1.2 + s.teamfight * 1.2 + s.macro * 1.1 + s.consistency + s.clutch * 1.1 + s.heroPool * 0.9) / 7.8
  );
}
export function createCareerState(selectedTeamId, customTeam = null) {
  const teams = esportsData.teams.map((t) => ({
    id: t.id,
    name: t.name,
    short: t.short,
    region: t.region,
    league: t.league,
    color: t.color,
    budget: t.budget,
    wins: 0,
    losses: 0,
    points: 0,
  }));

  let players = esportsData.teams.flatMap((t) => [
    ...t.main.map((p, idx) => buildPlayerObject(p, t.id, false, idx)),
    ...t.subs.map((p, idx) => buildPlayerObject(p, t.id, true, idx)),
  ]);

  let userTeamId = selectedTeamId;
  if (customTeam) {
    userTeamId = "custom_club";
    teams.unshift({
      id: userTeamId,
      name: customTeam.name || "Vietnam All-Stars",
      short: (customTeam.short || "VNA").toUpperCase().slice(0, 4),
      region: customTeam.region || "VN",
      league: customTeam.region === "TH" ? "RPL" : customTeam.region === "TW" ? "GCS" : "AOG",
      color: customTeam.color || "#10b981",
      budget: 600,
      wins: 0,
      losses: 0,
      points: 0,
    });
    const starterNames = ["Rookie Top", "Rookie Jungle", "Rookie Mid", "Rookie AD", "Rookie Sup"];
    POSITIONS.forEach((pos, idx) => {
      players.push(buildPlayerObject({ name: starterNames[idx], pos: pos.key, ovr: 79, pot: 88 }, userTeamId, false, idx));
    });
  }

  players.push(
    buildPlayerObject({ name: "ADC (Huyền thoại)", pos: "top", ovr: 86, pot: 88 }, "free", true, 1),
    buildPlayerObject({ name: "XB (Huyền thoại)", pos: "mid", ovr: 86, pot: 88 }, "free", true, 2),
    buildPlayerObject({ name: "Elly (Tự do)", pos: "adc", ovr: 84, pot: 87 }, "free", true, 3),
    buildPlayerObject({ name: "Young Prodigy", pos: "jungle", ovr: 76, pot: 91 }, "free", true, 4)
  );

  const userTeam = teams.find((t) => t.id === userTeamId);
  const leagueTeams = teams.filter((t) => t.league === userTeam.league);
  const schedule = [];
  let round = 1;
  for (let i = 0; i < leagueTeams.length; i++) {
    for (let j = i + 1; j < leagueTeams.length; j++) {
      schedule.push({
        id: `m_${round}_${leagueTeams[i].id}_${leagueTeams[j].id}`,
        round: round++,
        stage: `Vòng bảng ${userTeam.league} 2026`,
        homeId: leagueTeams[i].id,
        awayId: leagueTeams[j].id,
        played: false,
        homeScore: 0,
        awayScore: 0,
        mvp: "",
      });
    }
  }

  return {
    seasonYear: 2026,
    stage: "DOMESTIC",
    userTeamId,
    teams,
    players,
    schedule,
    tactics: { early: "aggressive", mid: "objectives", late: "engage" },
    history: [],
  };
}

export function simulateMatchResult(state, match, draftBonus = 0, tacticalChoiceBonus = 0) {
  const getPower = (teamId, extraBonus = 0) => {
    const roster = state.players.filter((p) => p.teamId === teamId && p.isStarter);
    const avgOvr = roster.length ? roster.reduce((sum, p) => sum + p.ovr + (p.form - 75) * 0.2, 0) / roster.length : 75;
    return avgOvr + extraBonus + (Math.random() * 8 - 4);
  };

  const isUserHome = match.homeId === state.userTeamId;
  const isUserAway = match.awayId === state.userTeamId;
  const userBonus = draftBonus + tacticalChoiceBonus;

  const homePower = getPower(match.homeId, isUserHome ? userBonus : 0);
  const awayPower = getPower(match.awayId, isUserAway ? userBonus : 0);

  const homeWins = homePower >= awayPower;
  const homeScore = homeWins ? 3 : Math.random() > 0.45 ? 1 : 2;
  const awayScore = !homeWins ? 3 : Math.random() > 0.45 ? 1 : 2;

  const winnerId = homeWins ? match.homeId : match.awayId;
  const winnerRoster = state.players.filter((p) => p.teamId === winnerId && p.isStarter);
  const mvpPlayer = winnerRoster.sort((a, b) => b.ovr - a.ovr)[0];

  const events = [
    `Phút 02:30 — Hai đội tranh chấp quyết liệt hang Rồng Ánh Sáng đầu tiên.`,
    `Phút 08:15 — ${homeWins ? "Đội Xanh" : "Đội Đỏ"} tổ chức bắt lẻ thành công và lấy trụ đầu đường Rồng.`,
    `Phút 14:40 — Giao tranh bùng nổ tại hang Caesar Bạo Chúa, ${mvpPlayer?.name || "Chủ lực"} tỏa sáng với cú Triple Kill!`,
    `Phút 18:20 — Quét sạch đội hình đối phương và phá hủy nhà chính, ấn định tỷ số ${homeScore}-${awayScore}.`,
  ];

  return { homeScore, awayScore, winnerId, mvp: mvpPlayer?.name || "MVP", events };
}
