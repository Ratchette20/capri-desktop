// "va chercher Bob Lennon sur YouTube", "cherche un casque sur Amazon": which site and what to look for,
// read off your message in the five languages. The site can come from earlier in the talk ("on YouTube")
// and a vague "look for something" makes her ask what.
// Returns { key, name, query } (query '' = she asks) or null.

export const SITES = [
  ['maps', /google ?maps?|\bmaps\b/i, 'Google Maps'],
  ['youtube', /\b(?:you ?tube|youtub\w*|yt)\b/i, 'YouTube'],
  ['amazon', /\bamazon\b/i, 'Amazon'],
  ['google', /\bgoogle\b/i, 'Google'],
  ['wikipedia', /\bwikip[ée]dia\b/i, 'Wikipédia'],
  ['twitch', /\btwitch\b/i, 'Twitch'],
  ['reddit', /\breddit\b/i, 'Reddit'],
  ['ebay', /\bebay\b/i, 'eBay'],
  ['leboncoin', /\bleboncoin\b|\ble bon coin\b/i, 'leboncoin'],
  ['steam', /\bsteam\b/i, 'Steam'],
  ['spotify', /\bspotify\b/i, 'Spotify'],
  ['imdb', /\bimdb\b/i, 'IMDb'],
  ['github', /\bgithub\b/i, 'GitHub'],
  ['tiktok', /\btik ?tok\b/i, 'TikTok'],
  ['pinterest', /\bpinterest\b/i, 'Pinterest'],
  ['aliexpress', /\bali ?express\b/i, 'AliExpress'],
  ['fnac', /\bfnac\b/i, 'Fnac'],
  ['cdiscount', /\bcdiscount\b/i, 'Cdiscount'],
  ['deezer', /\bdeezer\b/i, 'Deezer'],
  ['soundcloud', /\bsound ?cloud\b/i, 'SoundCloud'],
  ['netflix', /\bnetflix\b/i, 'Netflix'],
  ['x', /\btwitter\b/i, 'X'],
];

const SEARCH = /(?:\bcherch\w*|\brecherch\w*|\btrouv\w*|\bsearch\w*|\bfind\b|\blook(?:ing)? (?:for|up)\b|\bbusc\w*|\bencuentr\w*|\bprocur\w*|\bpesquis\w*|\bachar\b|\bнайд\w*|\bищ\w*|\bпоищ\w*)/gi;
const THEN = /[,;.]?\s*(?:et |puis |then |and |y |e |и )?(?:lance|lancer|mets?|mettre|joue|jouer|ouvre|ouvrir|clique|cliquer|play|open|click|regarde|watch|reproduce|abre|pon|toca|abra|включи|открой)\b.*$/i;
const VAGUE = /^(?:quelque chose|quelquechose|something|un truc|des trucs|ça|ca|algo|alguma coisa|что-нибудь|что нибудь|truc|chose|stuff)$/i;
// a search of THIS PC's files is another thing (files.js): unless a site is named, these words say so
const ON_PC = /\b(?:dossier|bureau|desktop|t[ée]l[ée]chargements?|downloads?|fichiers?|files?|documents?|sur mon (?:pc|ordi\w*)|on my (?:pc|computer)|mon ordinateur|carpeta|arquivo|файл\w*)\b/i;
const FILLER = /^(?:[\s,:;-]+|for\b|pour\b|moi\b|me\b|nous\b|s['’]il te pla[iî]t\b|stp\b|please\b|une?\b|des\b|du\b|de la\b|de l['’]|le\b|la\b|les\b|l['’]|the\b|an?\b|some\b|algo de\b|un poco de\b|vid[ée]os?\b(?: de| du| d['’]| of| by| from)?|clips?\b(?: de| du| d['’])?|videos?\b(?: of| by| from)?)\s*/i;

export const siteIn = (text) => SITES.find(([, re]) => re.test(text)) || null;

export function parseSiteSearch(text, last) {
  const s = String(text || '').trim();
  SEARCH.lastIndex = 0;
  const hits = [...s.matchAll(SEARCH)];
  if (!hits.length || s.split(/\s+/).length > 60) return null;
  let site = siteIn(s);
  if (!site && last && Date.now() < last.until) site = SITES.find(([k]) => k === last.key) || null; // "on YouTube", said before
  if (!site && !ON_PC.test(s) && /vid[ée]o|[ée]pisode|episode|clip\b/i.test(s)) site = SITES.find(([k]) => k === 'youtube');
  if (!site) return null;

  const last_ = hits.at(-1);
  let q = s.slice(last_.index + last_[0].length);
  for (const [, re] of SITES) q = q.replace(new RegExp(`\\s*(?:sur|on|dans|in|en|no|na|на|chez|at)?\\s*(?:le site |the site |site )?${re.source}`, re.flags.replace('g', '') + 'g'), ' ');
  q = q.replace(THEN, '');
  for (let i = 0; i < 4; i++) q = q.replace(FILLER, '');
  q = q.replace(/[,;]+/g, ' ').replace(/[\s.!?]+$/g, '').replace(/\s+/g, ' ').trim();
  return { key: site[0], name: site[2], query: q.length < 2 || VAGUE.test(q) ? '' : q.slice(0, 200) };
}
