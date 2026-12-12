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
