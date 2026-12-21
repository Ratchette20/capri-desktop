// "Baisse le son de Spotify", "monte le volume de Discord", "mets le son de ma musique à 30" : the volume
// of ONE app (Windows' mixer), never the whole PC. Without an app, "baisse le son" is about her music: Spotify.

const WORD = /\b(?:son|volume|sound|volumen|som)\b|звук|громкост\w*/iu;
const DOWN = /\b(?:baisse|baisser|diminue|diminuer|r[ée]duis|r[ée]duire|lower|reduce|decrease|baja|bajar|reduce|abaixa|abaixar|diminui|diminuir)\b|moins fort|quieter|убав\w*|тише|\bturn (?:it )?down\b/iu;
const UP = /\b(?:monte|monter|augmente|augmenter|[ée]l[èe]ve|raise|increase|sube|subir|aumenta|aumentar|aumente)\b|plus fort|louder|увелич\w*|громче|\bturn (?:it )?up\b/iu;
const MUSIC = /^(?:musiques?|music|chansons?|songs?|m[uú]sicas?|canciones|музык\w*|песн\w*|lecteur|player)$/iu;
const SYSTEM = /^(?:ordinateur|ordi|pc|windows|syst[èe]me|system|computer|ordenador|computador|компьютер\w*)$/iu;
const ARTICLES = /^(?:(?:la|le|les|ma|mon|mes|the|my|el|los|las|mi|a|o|meu|minha|мо[йяе]|эт\w+)\s+|l['’])/iu;

// { app, delta?, level?, mute?, generic? } or null. app is what you named; generic: you named none (music = Spotify)
function parseAppVolume(text) {
  const raw = String(text || '').trim();
  if (!raw || !WORD.test(raw)) return null;
  const down = DOWN.test(raw);
  const up = UP.test(raw) && !down;
  const level = /(\d{1,3})\s*(?:%|pour ?cent|percent|por ?ciento|por ?cento|процент\w*)/iu.exec(raw)?.[1] ?? /\b(?:à|a|to|at|al|на)\s+(\d{1,3})\b/iu.exec(raw)?.[1];
  const mute = /\b(?:coupe|couper|mute|silencia|silenciar|mudo)\b|выключи/iu.test(raw) ? true
    : /\b(?:remets|remet|r[ée]active|unmute|reactiva|reativa)\b/iu.test(raw) ? false : null;

  let target = null;
  const m = new RegExp(`(?:${WORD.source})\\s+(?:de la|de l['’]|des|du|de|d['’]|of the|of|on|for|del|da|do|dos|das|у|от)\\s*(.+)$`, 'iu').exec(raw);
  if (m) {
    target = m[1]
      .replace(/(?:\s+|^)(?:à|a|to|at|al|на)?\s*\d{1,3}\s*(?:%|pour ?cent|percent|por ?ciento|por ?cento)?.*$/iu, '')
      .replace(/\b(?:un peu|s['’]il (?:te|vous) pla[iî]t|please|por favor|plus|moins|fort|a little|bit)\b.*$/iu, '')
      .replace(/[\s.!?,]+$/u, '')
      .replace(ARTICLES, '')
      .trim();
    if (!target) target = null;
  }
  if (target && (SYSTEM.test(target) || target.split(/\s+/).length > 3 || target.length > 30)) return null; // the whole PC, or not a name
  const generic = !target;
  if (generic && !(down || up) ) return null; // "mets le son à 30" alone is Windows' own volume
  const app = target && MUSIC.test(target) ? 'Spotify' : target || 'Spotify';
  if (generic && (level != null || mute !== null)) return null; // same: the PC
  const out = { app, generic: generic || (target ? MUSIC.test(target) : false) };
  if (level != null && Number(level) <= 100) out.level = Number(level);
  else if (mute !== null && target) out.mute = mute;
  else if (down) out.delta = -10;
  else if (up) out.delta = 10;
  else return null;
  return out;
}

export { parseAppVolume };
