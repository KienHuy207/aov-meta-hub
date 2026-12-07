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
import esportsData from "../../data/esports_hub.json";

export const MANAGER_SAVE_KEY = "aov-manager-career:v3";

export const POSITIONS = [
  { key: "top", label: "Caesar" },
  { key: "jungle", label: "Jungle" },
  { key: "mid", label: "Mid" },
  { key: "adc", label: "AD" },
  { key: "support", label: "Support" },
];

export const TACTIC_STYLES = {
  early: [
    { id: "aggressive", label: "Đánh phủ đầu (Ép đường & Cướp rừng sớm)", early: 10, late: -4 },
    { id: "control", label: "Kiểm soát an toàn (Farm & Giữ trụ)", early: 2, late: 8 },
  ],
  mid: [
    { id: "objectives", label: "Ưu tiên mục tiêu lớn (Rồng & Caesar)", early: 0, late: 4 },
    { id: "skirmish", label: "Giao tranh liên tục & Đẩy lẻ", early: 4, late: 0 },
  ],
  late: [
    { id: "protect", label: "Bảo kê Xạ thủ chủ lực", early: -2, late: 12 },
    { id: "engage", label: "Mở giao tranh tổng & Bắt chủ lực địch", early: 2, late: 8 },
  ],
};

function buildPlayer(raw, teamId, isSub = false, idx = 0) {
  const ovr = raw.ovr || 78;
  const pot = raw.pot || Math.min(96, ovr + 5);
  const spread = (o) => Math.max(55, Math.min(98, ovr + o));
  return {
    id: `${teamId}_${isSub ? "sub" : "main"}_${idx}_${raw.name.replace(/\s+/g, "")}`,
    name: raw.name,
    pos: raw.pos,
    teamId,
    isStarter: !isSub,
    age: raw.age || 19 + ((idx + ovr) % 6),
    ovr,
    pot,
    form: 82,
    price: Math.round(ovr * 2.1),
    scouted: teamId !== "soloq",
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

export function recalcPlayerOvr(p) {
  const s = p.stats;
  return Math.round((s.mechanics * 1.3 + s.laning * 1.2 + s.teamfight * 1.2 + s.macro * 1.1 + s.consistency + s.clutch * 1.1 + s.heroPool * 0.9) / 7.8);
}

const PREFIXES = ["VN", "TH", "TW", "09", "08", "Pro", "God", "King", "Lil", "Xiao", "Jom", "Dr", "Mr", "No1"];
const CORES = ["Kira", "Long", "Minh", "Huy", "Khang", "Tuan", "Nhat", "Phat", "Bao", "An", "Zed", "Kai", "Ryu", "Sora", "Zero", "Ace", "Kuro", "Faye", "Petch", "Bank", "Wei", "Lin", "Chen", "Hao"];
const SUFFIXES = ["", "99", "2k8", "2k9", "Pro", "Jr", "X", "TV", "GG", "07", "Star", "Kid", "One"];

export function generateSoloQueue(count = 20) {
  const used = new Set();
  const list = [];
  const posList = ["top", "jungle", "mid", "adc", "support"];
  while (list.length < count) {
    const pre = PREFIXES[Math.floor(Math.random() * PREFIXES.length)];
    const core = CORES[Math.floor(Math.random() * CORES.length)];
    const suf = SUFFIXES[Math.floor(Math.random() * SUFFIXES.length)];
    const name = `${Math.random() > 0.45 ? pre + "_" : ""}${core}${suf}`;
    if (used.has(name)) continue;
    used.add(name);
    const pos = posList[list.length % 5];
    const age = 16 + Math.floor(Math.random() * 4);
    const ovr = 70 + Math.floor(Math.random() * 11);
    const pot = Math.min(96, ovr + 6 + Math.floor(Math.random() * 12));
    const stars = 280 - list.length * 7 + Math.floor(Math.random() * 5);
    list.push({
      ...buildPlayer({ name, pos, age, ovr, pot }, "soloq", true, list.length),
      rankStars: stars,
      price: Math.round(ovr * 1.1),
    });
  }
  return list.sort((a, b) => b.rankStars - a.rankStars);
}
export function createCareerState(selectedTeamId, customTeam = null) {
  const teams = esportsData.teams.map((t) => ({
    id: t.id, name: t.name, short: t.short, region: t.region, league: t.league,
    color: t.color, budget: t.budget, wins: 0, losses: 0, points: 0,
  }));

  let players = [
    ...esportsData.teams.flatMap((t) => [
      ...t.main.map((p, idx) => buildPlayer(p, t.id, false, idx)),
      ...t.subs.map((p, idx) => buildPlayer(p, t.id, true, idx)),
    ]),
    ...generateSoloQueue(20),
    buildPlayer({ name: "ADC (Huyền thoại)", pos: "top", ovr: 86, pot: 88, age: 25 }, "free", true, 1),
    buildPlayer({ name: "XB (Huyền thoại)", pos: "mid", ovr: 86, pot: 88, age: 26 }, "free", true, 2),
    buildPlayer({ name: "Elly (Tự do)", pos: "adc", ovr: 84, pot: 87, age: 24 }, "free", true, 3),
  ];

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
      budget: 650, wins: 0, losses: 0, points: 0,
    });
    ["Rookie Top", "Rookie Jungle", "Rookie Mid", "Rookie AD", "Rookie Sup"].forEach((n, idx) => {
      players.push(buildPlayer({ name: n, pos: POSITIONS[idx].key, ovr: 79, pot: 89, age: 19 }, userTeamId, false, idx));
    });
  }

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
        played: false, homeScore: 0, awayScore: 0, mvp: "",
      });
    }
  }

  return {
    seasonYear: 2026, stage: "DOMESTIC", userTeamId, teams, players, schedule,
    tactics: { early: "aggressive", mid: "objectives", late: "engage" },
    news: [`Mùa giải ${userTeam.league} 2026 chính thức khởi tranh với ${leagueTeams.length} đội tuyển tranh tài!`],
  };
}

export function simulateBroadcastMatch(state, match, userPicks = [], enemyPicks = [], rows = [], tacticalBonus = 0) {
  const getRoster = (tid) => {
    const list = state.players.filter((p) => p.teamId === tid && p.isStarter);
    return POSITIONS.map((pos, idx) => list.find((p) => p.pos === pos.key) || list[idx] || { name: `Player ${idx + 1}`, pos: pos.key, ovr: 75 });
  };

  const homeRoster = getRoster(match.homeId);
  const awayRoster = getRoster(match.awayId);
  const isUserHome = match.homeId === state.userTeamId;
  const isUserAway = match.awayId === state.userTeamId;

  const homePower = homeRoster.reduce((s, p) => s + p.ovr, 0) / 5 + (isUserHome ? tacticalBonus : 0) + (Math.random() * 6 - 3);
  const awayPower = awayRoster.reduce((s, p) => s + p.ovr, 0) / 5 + (isUserAway ? tacticalBonus : 0) + (Math.random() * 6 - 3);
  const homeWins = homePower >= awayPower;

  const homeScore = homeWins ? 3 : Math.random() > 0.45 ? 1 : 2;
  const awayScore = !homeWins ? 3 : Math.random() > 0.45 ? 1 : 2;
  const gameMinutes = 17 + Math.floor(Math.random() * 8);
  const gameSecs = String(Math.floor(Math.random() * 60)).padStart(2, "0");

  const fallbackHeroes = ["florentino", "nakroth", "liliana", "hayate", "thane", "omen", "aoi", "tulen", "violet", "zip"];
  const pickPool = rows.length ? rows.map((r) => r.hero_id) : fallbackHeroes;
  const getItems = (heroId) => rows.find((r) => r.hero_id === heroId)?.builds?.standard?.items?.slice(0, 6) || [];

  const buildBoxScore = (roster, picks, won) =>
    roster.map((p, idx) => {
      const heroId = picks[idx] || pickPool[(idx * 7 + (won ? 1 : 3)) % pickPool.length];
      const k = won ? 2 + Math.floor(Math.random() * 6) : Math.floor(Math.random() * 4);
      const d = won ? 1 + Math.floor(Math.random() * 3) : 2 + Math.floor(Math.random() * 5);
      const a = won ? 4 + Math.floor(Math.random() * 8) : 2 + Math.floor(Math.random() * 6);
      const dmgDealt = idx === 4 ? 32 + Math.floor(Math.random() * 25) : 75 + Math.floor(Math.random() * 115);
      const dmgTaken = idx === 0 || idx === 4 ? 110 + Math.floor(Math.random() * 85) : 45 + Math.floor(Math.random() * 65);
      return { name: p.name, pos: p.pos, heroId, k, d, a, dmgDealt, dmgTaken, items: getItems(heroId) };
    });

  const homeHeroes = isUserHome && userPicks.length === 5 ? userPicks : !isUserHome && enemyPicks.length === 5 ? enemyPicks : [];
  const awayHeroes = isUserAway && userPicks.length === 5 ? userPicks : !isUserAway && enemyPicks.length === 5 ? enemyPicks : [];

  const homeBox = buildBoxScore(homeRoster, homeHeroes, homeWins);
  const awayBox = buildBoxScore(awayRoster, awayHeroes, !homeWins);
  const sumKDA = (box) => `${box.reduce((s, x) => s + x.k, 0)}/${box.reduce((s, x) => s + x.d, 0)}/${box.reduce((s, x) => s + x.a, 0)}`;

  const winBox = homeWins ? homeBox : awayBox;
  const mvp = [...winBox].sort((a, b) => b.k + b.a - b.d - (a.k + a.a - a.d))[0]?.name || "MVP";

  return {
    homeScore, awayScore, winnerId: homeWins ? match.homeId : match.awayId, mvp,
    gameTime: `${gameMinutes}:${gameSecs}`,
    homeKDA: sumKDA(homeBox), awayKDA: sumKDA(awayBox),
    homeGold: (homeWins ? 72000 : 63000) + Math.floor(Math.random() * 6000),
    awayGold: (!homeWins ? 72000 : 63000) + Math.floor(Math.random() * 6000),
    homeTowers: homeWins ? 7 + Math.floor(Math.random() * 3) : 2 + Math.floor(Math.random() * 4),
    awayTowers: !homeWins ? 7 + Math.floor(Math.random() * 3) : 2 + Math.floor(Math.random() * 4),
    homeDragons: homeWins ? 3 : 1, awayDragons: !homeWins ? 3 : 1,
    homeSlayers: homeWins ? 3 : 1, awaySlayers: !homeWins ? 3 : 1,
    goldCurve: [0, homeWins ? 1200 : -900, homeWins ? 2800 : -2100, homeWins ? 5400 : -4600, homeWins ? 8900 : -7800],
    homeBox, awayBox,
  };
}

