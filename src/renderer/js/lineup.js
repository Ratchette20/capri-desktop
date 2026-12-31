// "Trouve-moi des lineups sur Bind avec Viper, une smoke en attaque" -> a YouTube search for exactly that,
// and the best-matching video plays (the same path as "mets-moi la dernière vidéo de…"). Valorant by default.

const AGENTS = ['Astra', 'Breach', 'Brimstone', 'Chamber', 'Clove', 'Cypher', 'Deadlock', 'Fade', 'Gekko', 'Harbor', 'Iso', 'Jett', 'KAY/O', 'Killjoy', 'Neon', 'Omen', 'Phoenix', 'Raze', 'Reyna', 'Sage', 'Skye', 'Sova', 'Tejo', 'Veto', 'Viper', 'Vyse', 'Waylay', 'Yoru'];
const MAPS = ['Abyss', 'Ascent', 'Bind', 'Breeze', 'Corrode', 'Fracture', 'Haven', 'Icebox', 'Lotus', 'Pearl', 'Split', 'Sunset'];
// what you ask for -> what video titles say
const ABILITIES = [
  [/\b(?:smokes?|fum[ée]es?|fumig[èe]nes?|humo|fuma[çc]a)\b/i, 'smoke'],
  [/\b(?:molly|mollys|molotovs?|incendiaire|incendiary|snake ?bite|incendio)\b/i, 'molly'],
  [/\b(?:murs?|walls?|toxic screen|pared)\b/i, 'wall'],
  [/\b(?:flash(?:es|s)?|flashbang)\b/i, 'flash'],
  [/\b(?:recon|drones?|fl[èe]che de reconnaissance|dart)\b/i, 'recon dart'],
  [/\b(?:shock ?darts?|fl[èe]che (?:de )?choc)\b/i, 'shock dart'],
  [/\b(?:nades?|grenades?|frag)\b/i, 'nade'],
  [/\b(?:ult(?:imate|ime)?s?)\b/i, 'ult'],
];

function parseLineup(text) {
  const raw = String(text || '').trim();
  if (!raw || !/\b(?:line-?ups?|lineups?)\b/i.test(raw)) return null;
  const found = (list) => list.find((name) => new RegExp(`(?<![\\p{L}])${name.replace('/', '[/ ]?')}(?![\\p{L}])`, 'iu').test(raw));
  const agent = found(AGENTS);
  const map = found(MAPS);
  const ability = ABILITIES.find(([re]) => re.test(raw))?.[1];
  const side = /\b(?:attaque|attaquant|attack(?:ing)?|attacker|ataque|ataca|атак\w*)\b/i.test(raw) ? 'attack'
    : /\b(?:d[ée]fense|d[ée]fenseur|defen[cs]e|defending|defender|defensa|защит\w*)\b/i.test(raw) ? 'defense' : '';
  const site = /\b(?:site|spot|bombsite)\s+([abc])\b/i.exec(raw)?.[1]?.toUpperCase();
  const post = /\b(?:post[- ]?plant|apr[èe]s (?:la )?pose|apr[èe]s plant)\b/i.test(raw) ? 'post plant' : '';
  if (!agent && !map && !ability) return null; // "lineup" alone: nothing to look for
  const query = ['valorant', agent, map, site && `site ${site}`, ability, 'lineup', side, post].filter(Boolean).join(' ');
  return { query, agent: agent || '', map: map || '', ability: ability || '', side };
}

export { parseLineup };
