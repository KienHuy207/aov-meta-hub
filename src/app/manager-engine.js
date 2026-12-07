import esportsData from "../../data/esports_hub.json";

export const MANAGER_SAVE_KEY = "aov-manager-career:v4";

export const POSITIONS = [
  { key: "top", label: "Caesar" },
  { key: "jungle", label: "Jungle" },
  { key: "mid", label: "Mid" },
  { key: "adc", label: "AD" },
  { key: "support", label: "Support" },
];

export const TACTIC_GROUPS = [
  {
    key: "style",
    title: "1. Lối chơi chủ đạo (Playstyle)",
    options: [
      { id: "snowball", label: "Tấn công tổng lực (Snowball)", bonus: 1.2 },
      { id: "macro", label: "Kiểm soát bản đồ (Macro)", bonus: 1.0 },
      { id: "scaling", label: "Phòng ngự phản công (Late Game)", bonus: 1.1 },
    ],
  },
  {
    key: "carry",
    title: "2. Trọng tâm dồn tài nguyên (Carry Focus)",
    options: [
      { id: "top_jg", label: "Dồn Rừng & Tà Thần", bonus: 0.8 },
      { id: "mid_jg", label: "Dồn Mid & Rừng kiểm soát", bonus: 0.9 },
      { id: "bot_protect", label: "Nuôi Xạ thủ chủ lực", bonus: 1.0 },
    ],
  },
  {
    key: "tempo",
    title: "3. Nhịp độ & Mức độ mạo hiểm",
    options: [
      { id: "aggressive", label: "Hổ báo (Giao tranh liên tục)", bonus: 0.7 },
      { id: "balanced", label: "Cân bằng (Chắc chắn)", bonus: 0.8 },
      { id: "safe", label: "An toàn (Hạn chế chết lẻ)", bonus: 0.6 },
    ],
  },
  {
    key: "objective",
    title: "4. Ưu tiên Mục tiêu lớn",
    options: [
      { id: "dragon", label: "Ép Rồng Ánh Sáng đầu trận", bonus: 0.7 },
      { id: "slayer", label: "Kiểm soát Caesar Bạo Chúa", bonus: 0.9 },
      { id: "split", label: "Đẩy lẻ 1-3-1 phá trụ", bonus: 0.8 },
    ],
  },
  {
    key: "draftFocus",
    title: "5. Triết lý Cấm/Chọn",
    options: [
      { id: "signature", label: "Ưu tiên Tướng tủ tuyển thủ", bonus: 1.0 },
      { id: "counter", label: "Khắc chế đội hình đối phương", bonus: 0.9 },
      { id: "meta", label: "Khóa chặt tướng Meta S+", bonus: 1.1 },
    ],
  },
];

function buildPlayer(raw, teamId, isSub = false, idx = 0) {
  const ovr = raw.ovr || 78;
  const pot = raw.pot || Math.min(96, ovr + 5);
  const spread = (o) => Math.max(55, Math.min(98, ovr + o));
  return {
    id: `${teamId}_${isSub ? "sub" : "main"}_${idx}_${raw.name.replace(/\s+/g, "")}`,
    name: raw.name, pos: raw.pos, teamId, isStarter: !isSub,
    age: raw.age || 19 + ((idx + ovr) % 6), ovr, pot, form: 82,
    price: raw.price || Math.round(ovr * 2.1),
    scouted: teamId !== "soloq",
    rankTier: raw.rankTier || "",
    rankStars: raw.rankStars || 0,
    stats: {
      mechanics: spread(2), laning: spread(1), teamfight: spread(0),
      macro: spread(-1), consistency: spread(0), clutch: spread(1), heroPool: spread(-1),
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

export function generateSoloQueue(count = 50) {
  const used = new Set();
  const list = [];
  const posList = ["top", "jungle", "mid", "adc", "support"];
  while (list.length < count) {
    const pre = PREFIXES[Math.floor(Math.random() * PREFIXES.length)];
    const core = CORES[Math.floor(Math.random() * CORES.length)];
    const suf = SUFFIXES[Math.floor(Math.random() * SUFFIXES.length)];
    const name = `${Math.random() > 0.4 ? pre + "_" : ""}${core}${suf}`;
    if (used.has(name)) continue;
    used.add(name);
    const idx = list.length;
    const rankTier = idx < 10 ? "challenger" : idx < 30 ? "grandmaster" : "master";
    const stars = rankTier === "challenger" ? 340 - idx * 8 : rankTier === "grandmaster" ? 245 - (idx - 10) * 4 : 145 - (idx - 30) * 4;
    const ovr = rankTier === "challenger" ? 78 + Math.floor(Math.random() * 6) : rankTier === "grandmaster" ? 73 + Math.floor(Math.random() * 6) : 67 + Math.floor(Math.random() * 6);
    const pot = Math.min(96, ovr + 8 + Math.floor(Math.random() * 11));
    const price = rankTier === "challenger" ? 95 + Math.floor(Math.random() * 35) : rankTier === "grandmaster" ? 55 + Math.floor(Math.random() * 25) : 25 + Math.floor(Math.random() * 20);
    list.push(buildPlayer({ name, pos: posList[idx % 5], age: 16 + (idx % 4), ovr, pot, rankTier, rankStars: stars, price }, "soloq", true, idx));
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
    ...generateSoloQueue(50),
    buildPlayer({ name: "ADC (Huyền thoại)", pos: "top", ovr: 86, pot: 88, age: 25 }, "free", true, 1),
    buildPlayer({ name: "XB (Huyền thoại)", pos: "mid", ovr: 86, pot: 88, age: 26 }, "free", true, 2),
    buildPlayer({ name: "Elly (Tự do)", pos: "adc", ovr: 84, pot: 87, age: 24 }, "free", true, 3),
  ];

  let userTeamId = selectedTeamId;
  if (customTeam) {
    userTeamId = "custom_club";
    teams.unshift({
      id: userTeamId, name: customTeam.name || "Vietnam All-Stars",
      short: (customTeam.short || "VNA").toUpperCase().slice(0, 4),
      region: customTeam.region || "VN",
      league: customTeam.region === "TH" ? "RPL" : customTeam.region === "TW" ? "GCS" : "AOG",
      color: customTeam.color || "#10b981", budget: 650, wins: 0, losses: 0, points: 0,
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
        id: `m_${round}_${leagueTeams[i].id}_${leagueTeams[j].id}`, round: round++,
        stage: `Vòng bảng ${userTeam.league} 2026`, homeId: leagueTeams[i].id, awayId: leagueTeams[j].id,
        played: false, homeScore: 0, awayScore: 0, mvp: "",
      });
    }
  }

  return {
    seasonYear: 2026, userTeamId, teams, players, schedule,
    tactics: { style: "snowball", carry: "mid_jg", tempo: "balanced", objective: "slayer", draftFocus: "signature" },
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

  const tacticSum = Object.entries(state.tactics || {}).reduce((acc, [gKey, optId]) => {
    const grp = TACTIC_GROUPS.find((g) => g.key === gKey);
    return acc + (grp?.options.find((o) => o.id === optId)?.bonus || 0);
  }, 0) * 0.35;

  const homePower = homeRoster.reduce((s, p) => s + p.ovr, 0) / 5 + (isUserHome ? tacticalBonus + tacticSum : 0) + (Math.random() * 6 - 3);
  const awayPower = awayRoster.reduce((s, p) => s + p.ovr, 0) / 5 + (isUserAway ? tacticalBonus + tacticSum : 0) + (Math.random() * 6 - 3);
  const homeWins = homePower >= awayPower;

  const homeScore = homeWins ? 3 : Math.random() > 0.45 ? 1 : 2;
  const awayScore = !homeWins ? 3 : Math.random() > 0.45 ? 1 : 2;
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

  const homeBox = buildBoxScore(homeRoster, isUserHome && userPicks.length === 5 ? userPicks : !isUserHome && enemyPicks.length === 5 ? enemyPicks : [], homeWins);
  const awayBox = buildBoxScore(awayRoster, isUserAway && userPicks.length === 5 ? userPicks : !isUserAway && enemyPicks.length === 5 ? enemyPicks : [], !homeWins);
  const sumKDA = (box) => `${box.reduce((s, x) => s + x.k, 0)}/${box.reduce((s, x) => s + x.d, 0)}/${box.reduce((s, x) => s + x.a, 0)}`;
  const winBox = homeWins ? homeBox : awayBox;
  const mvp = [...winBox].sort((a, b) => b.k + b.a - b.d - (a.k + a.a - a.d))[0]?.name || "MVP";

  const timeline = [
    { min: "02:15", lane: "Rồng", blueGold: 6200, redGold: 6000, blueKills: 1, redKills: 0, text: `${homeBox[1].name} gank đường Rồng lấy Chiến Công Đầu!` },
    { min: "05:30", lane: "Mid", blueGold: homeWins ? 16800 : 15100, redGold: homeWins ? 15200 : 16900, blueKills: homeWins ? 4 : 2, redKills: homeWins ? 2 : 4, text: `Giao tranh Rồng Ánh Sáng đầu tiên, ${homeWins ? homeBox[2].name : awayBox[2].name} xả sát thương cực rát!` },
    { min: "09:45", lane: "Caesar", blueGold: homeWins ? 31500 : 28400, redGold: homeWins ? 28600 : 31900, blueKills: homeWins ? 8 : 5, redKills: homeWins ? 5 : 8, text: `Ép trụ đường Tà Thần thành công, mở rộng tầm nhìn khu vực hang Caesar.` },
    { min: "14:20", lane: "Caesar", blueGold: homeWins ? 51200 : 45800, redGold: homeWins ? 46100 : 51700, blueKills: homeWins ? 14 : 9, redKills: homeWins ? 9 : 14, text: `Giao tranh tổng hang Caesar Bạo Chúa! ${mvp} tỏa sáng rực rỡ mang về bùa lợi quyết định.` },
    { min: "18:50", lane: "Mid", blueGold: homeWins ? 73400 : 64100, redGold: homeWins ? 64500 : 73800, blueKills: homeBox.reduce((s, x) => s + x.k, 0), redKills: awayBox.reduce((s, x) => s + x.k, 0), text: `Đẩy thẳng đường giữa cùng Caesar Tiên Phong, phá hủy nhà chính ấn định tỷ số ${homeScore}-${awayScore}!` },
  ];

  return {
    homeScore, awayScore, winnerId: homeWins ? match.homeId : match.awayId, mvp,
    gameTime: `${17 + Math.floor(Math.random() * 6)}:${String(Math.floor(Math.random() * 60)).padStart(2, "0")}`,
    homeKDA: sumKDA(homeBox), awayKDA: sumKDA(awayBox),
    homeGold: timeline[4].blueGold, awayGold: timeline[4].redGold,
    homeTowers: homeWins ? 8 : 3, awayTowers: !homeWins ? 8 : 3,
    homeDragons: homeWins ? 3 : 1, awayDragons: !homeWins ? 3 : 1,
    homeSlayers: homeWins ? 3 : 1, awaySlayers: !homeWins ? 3 : 1,
    homeBox, awayBox, timeline,
  };
}
