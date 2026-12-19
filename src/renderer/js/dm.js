// "send a message on Discord to Bill saying come play", "envoie un message à Wishcard": who and what,
// read off your message in the five languages. Returns { app: 'discord', name, text } (text is null when
// you didn't say what to write: she asks) or null (then it's her AI's tag, or nothing).

const VERB = /(?:envoie|envoi|envoyer|écris|ecris|écrit|écrire|send|text|write|tell|\bdis\b|dis-|envía|envia|manda|escribe|dile|díselo|escreve|diga|mande|отправь|напиши|скажи)/i;
const MESSAGE = /(?:message|\bmp\b|\bdm\b|\bmsg\b|mensaje|mensagem|сообщени)/i;
// another app than Discord: not hers to do
const OTHER_APP = /whatsapp|telegram|\bsms\b|snap|messenger|mail|signal|instagram|insta\b|skype|teams|slack/i;
// what comes right before the words to send
const SAYING = /\s*(?:,\s*)?(?:en disant|disant|pour dire|qui dit|et dis-lui|et dis|saying|that says|to say|and say|and tell (?:him|her|them)|diciendo|que diga|y dile|dizendo|que diz|e diz|со словами|с текстом|и скажи|:)\s*/i;
const NOT_NAMES = new Set(['discord', 'un', 'une', 'a', 'an', 'the', 'le', 'la', 'message', 'mp', 'dm', 'sur', 'on', 'en', 'in', 'mon', 'ma', 'my', 'mi', 'ami', 'friend', 'amigo', 'pote', 'copain', 'quelqu', 'quelqu’un', 'someone']);
const TO = /(?:^|[\s,])(?:à|a|to|para|для|@)\s*@?([\p{L}\p{N}_.-]{1,32})/giu;

export function parseSend(text) {
  const s = String(text || '').trim();
  const cut = SAYING.exec(s);
  const before = cut ? s.slice(0, cut.index) : s;
  if (OTHER_APP.test(before) || !VERB.test(before) || !(/discord/i.test(before) || MESSAGE.test(before))) return null;
  const message = cut ? s.slice(cut.index + cut[0].length).trim().replace(/^[«“"'‘]+|[»”"'’]+$/g, '').trim() : '';
  let name = null;
  for (const m of before.matchAll(TO)) if (!NOT_NAMES.has(m[1].toLowerCase())) name = m[1].replace(/[.,]+$/, '');
  return name ? { app: 'discord', name, text: message || null } : null;
}

// the tag a small model writes when it understood: [[send: discord | Bill | come play]]
export function parseSendTag(value) {
  const [app, name, ...rest] = String(value || '').split('|').map((p) => p.trim());
  const text = rest.join('|').trim();
  return app && name && text ? { app: app.toLowerCase(), name, text } : null;
}

// Your answer to "is it Bill6?" (said or typed): 'yes', 'no', or a place in the list ("le deuxième", "2"), else null
const YES = /^(?:oui|ouais|ouai|yep|yes|yeah|yup|ok|okay|d['’]accord|vas-y|go|c['’]est (?:lui|elle|ça|bon)|exact|affirmatif|envoie|sí|si|claro|dale|sim|pode|да|давай|конечно)\b/i;
const NO = /^(?:non|nan|nope|no|pas lui|pas elle|annule|annuler|stop|laisse|laisse tomber|cancel|nada|não|nao|нет|не надо)\b/i;
const ORDINAL = [[/\b(?:premier|première|first|primero|primeiro|1er|un|one|1)\b/i, 0], [/\b(?:deuxième|second|seconde|second|segundo|deux|two|2)\b/i, 1], [/\b(?:troisième|third|tercero|terceiro|trois|three|3)\b/i, 2]];
export function parseYesNo(text, names = []) {
  const s = String(text || '').trim().replace(/^[\s,.!?-]+/, '');
  if (!s) return null;
  const said = s.toLowerCase();
  // the name said (the longest wins: "Bill6" is not "Bill")
  let byName = -1;
  names.forEach((n, i) => { if (n && said.includes(String(n).toLowerCase()) && (byName < 0 || String(n).length > String(names[byName]).length)) byName = i; });
  if (byName >= 0) return { index: byName };
  if (NO.test(s)) return 'no';
  if (names.length > 1) {
    const place = ORDINAL.find(([re]) => re.test(s));
    if (place && place[1] < names.length) return { index: place[1] };
  }
  return YES.test(s) ? 'yes' : null;
}
