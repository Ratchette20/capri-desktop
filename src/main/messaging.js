'use strict';

// Sending a message for you in a chat app that is installed on this PC (Windows), when you ask her to
// and click the button: she brings the app to the front, opens the conversation with the app's own quick
// search (Discord: Ctrl+K, "@" for people only), checks in the window's title that it IS the person you
// named, types the message and presses Enter. Nothing is sent to anyone else:
//  - the title names them: it goes;
//  - it names someone close ("Bill" and "Billy_valo"): you are asked, with the name she sees;
//  - it names anyone else: she presses Escape and tells you.
//
// This is the "keyboard only" kind of thing (no screen reading), so it is there in her simple mode too.

const { typedProblem } = require('./pcsafety');
const { parseKeys } = require('./pcinput');

const RECIPES = {
  discord: { proc: 'Discord', launch: 'discord', search: 'ctrl+k', people: '@', title: /discord/i },
};

const MAX_TEXT = 500;

// lower case, no accents, words apart; "_" and "." stay (they are part of a username: "Bill_FR" is not "Bill")
const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}_.]+/gu, ' ').trim();

// The conversation's name in a window title: "@Bill - Discord", "(3) Bill | Discord" -> "bill"
function conversation(title) {
  return norm(String(title || '').replace(/discord/gi, '').replace(/\(\d+\)/g, ''));
}

// 'yes' (their name is in the title), 'close' (looks like them: a nickname, one letter off), or 'no'
function sameName(name, title) {
  const who = norm(name);
  const seen = conversation(title);
  if (!who || !seen) return 'no';
  const squash = (s) => s.replace(/ /g, '');
  if (` ${seen} `.includes(` ${who} `) || squash(seen) === squash(who)) return 'yes';
  if (squash(seen).includes(squash(who))) return 'close'; // "Bill" in "Billy_valo": maybe not him
  const first = who.split(' ')[0];
  if (first.length >= 3 && seen.split(' ').some((w) => w.startsWith(first.slice(0, 3)) || first.startsWith(w.slice(0, 3)) && w.length >= 3)) return 'close';
  return 'no';
}

// Why this message may not be sent (a short word), or null
function problem({ app, name, text }) {
  if (!RECIPES[app]) return 'unsupported';
  if (typeof name !== 'string' || !/^[\p{L}\p{N}_. -]{1,32}$/u.test(name.trim()) || /^(everyone|here)$/i.test(name.trim())) return 'name';
  if (typeof text !== 'string') return 'refused';
  const t = text.trim();
  if (!t || t.length > MAX_TEXT || /[\r\n\u0000-\u001f]/.test(t)) return 'refused';
  if (t.startsWith('/')) return 'refused';              // a slash command, not a message
  if (/@(everyone|here)\b|<@/i.test(t)) return 'refused'; // nobody gets pinged by her
  if (typedProblem(t)) return 'refused';                // nor a card number
  return null;
}

async function send({ app, name, text }, { input, launchApp, choose, log = () => {}, sleep = (ms) => new Promise((r) => setTimeout(r, ms)) }) {
  const bad = problem({ app, name, text });
  if (bad) return { ok: false, code: bad };
  const recipe = RECIPES[app];
  const who = name.trim();
  const message = text.trim();
  const fail = (code, title = '') => { log(`failed: ${code} (window: "${title}")`); return { ok: false, code, title }; };

  // the app in front: started first if it isn't running, started again if it only sits in the tray (its
  // window is gone, and starting it again shows it), and its window asked for twice
  const front = async () => {
    let found = (await input.focus(recipe.proc)).found;
    if (!found) {
      log('no window: starting it');
      await launchApp(recipe.launch);
      for (let i = 0; i < 40 && !found; i++) {
        await sleep(1000);
        found = (await input.focus(recipe.proc)).found;
      }
      if (!found) return false;
      await sleep(3000); // it has a window, not yet its conversations
    }
    await sleep(500);
    return recipe.title.test(await input.title());
  };
  let ready = await front();
  for (let i = 0; i < 2 && !ready; i++) {
    log('in front? no, trying again');
    await input.focus(recipe.proc);
    await sleep(900);
    ready = recipe.title.test(await input.title());
    if (!ready && i === 1) {
      await launchApp(recipe.launch); // starting it again brings its window up
      await sleep(2500);
      ready = recipe.title.test(await input.title());
    }
  }
  if (!ready) return fail((await input.focus(recipe.proc)).found ? 'focus' : 'noapp', await input.title());

  // the conversation: the app's quick search, "@" and the name (people only), the nth result
  const down = parseKeys('down');
  const open = async (people, nth) => {
    await input.keys(parseKeys(recipe.search));
    await sleep(700);
    await input.type(`${people ? recipe.people : ''}${who}`);
    await sleep(1200);
    for (let i = 0; i < nth; i++) { await input.keys(down); await sleep(200); }
    await input.keys([13]);
    await sleep(1200);
    return input.title();
  };
  const deliver = async (confirmed, seen) => {
    await input.type(message);
    await sleep(200);
    await input.keys([13]);
    await sleep(300);
    log('sent');
    return { ok: true, confirmed, seen };
  };

  // who is it? the window's title names the conversation. Whatever it is, YOU confirm the pseudo she
  // found (a click or "oui") before she types the message: she sees it, you decide.
  let title = await open(true, 0);
  const match = recipe.title.test(title) ? sameName(who, title) : 'no';
  log(`opened "${title}" for "${who}": ${match}`);
  const found = [];
  const seen = new Set();
  const add = (t, people, nth) => {
    const name = conversation(t);
    if (!recipe.title.test(t) || !name || seen.has(name)) return;
    seen.add(name);
    found.push({ title: t, conversation: name, people, nth });
  };
  if (match === 'yes') add(title, true, 0);
  else {
    // not exactly who you named: what the app's search offers (people, then channels)
    for (const people of [true, false]) {
      for (let nth = 0; nth < 3 && found.length < 3; nth++) add((people && nth === 0) ? title : await open(people, nth), people, nth);
      if (found.length) break;
    }
  }
  log(`candidates: ${found.map((f) => f.title).join(' | ') || 'none'}`);
  const pick = found.length && choose ? await choose(found, who, message, match === 'yes') : -1;
  if (pick < 0 || !found[pick]) {
    await front();       // she was clicked meanwhile: Escape must reach Discord
    await input.keys([27]);
    return fail('wrong', found[0]?.title || title);
  }

  // back to Discord (you clicked her, not it), to the conversation you picked, and the message
  const chosen = found[pick];
  if (!(await front())) return fail('focus', await input.title());
  title = await open(chosen.people, chosen.nth);
  if (conversation(title) !== chosen.conversation) {
    await input.keys([27]);
    return fail('wrong', title);
  }
  await input.type(message);
  await sleep(200);
  await input.keys([13]);
  await sleep(300);
  log('sent');
  return { ok: true, confirmed: match !== 'yes', seen: chosen.conversation };
}

module.exports = { send, problem, sameName, conversation, RECIPES };
