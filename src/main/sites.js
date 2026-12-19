'use strict';

// Where "search X on Amazon" goes: the site's own search page, in your usual browser. Only these
// addresses (the query is just encoded into them), so a message can't make her open anything else.

const dom = (lang, table) => table[lang] || table.en;
const URLS = {
  youtube: () => 'https://www.youtube.com/results?search_query=',
  amazon: (lang) => `https://www.${dom(lang, { fr: 'amazon.fr', es: 'amazon.es', pt: 'amazon.com.br', en: 'amazon.com' })}/s?k=`,
  google: () => 'https://www.google.com/search?q=',
  maps: () => 'https://www.google.com/maps/search/',
  wikipedia: (lang) => `https://${['fr', 'es', 'pt', 'ru'].includes(lang) ? lang : 'en'}.wikipedia.org/w/index.php?search=`,
  twitch: () => 'https://www.twitch.tv/search?term=',
  reddit: () => 'https://www.reddit.com/search/?q=',
  ebay: (lang) => `https://www.${dom(lang, { fr: 'ebay.fr', es: 'ebay.es', en: 'ebay.com' })}/sch/i.html?_nkw=`,
  leboncoin: () => 'https://www.leboncoin.fr/recherche?text=',
  steam: () => 'https://store.steampowered.com/search/?term=',
  spotify: () => 'https://open.spotify.com/search/',
  imdb: () => 'https://www.imdb.com/find/?q=',
  github: () => 'https://github.com/search?q=',
  tiktok: () => 'https://www.tiktok.com/search?q=',
  pinterest: () => 'https://www.pinterest.com/search/pins/?q=',
  aliexpress: () => 'https://www.aliexpress.com/wholesale?SearchText=',
  fnac: () => 'https://www.fnac.com/SearchResult/ResultList.aspx?Search=',
  cdiscount: () => 'https://www.cdiscount.com/search/10/',
  deezer: () => 'https://www.deezer.com/search/',
  soundcloud: () => 'https://soundcloud.com/search?q=',
  netflix: () => 'https://www.netflix.com/search?q=',
  x: () => 'https://x.com/search?q=',
};

// The address, or null (unknown site, nothing to look for)
function urlFor(key, query, lang = 'en') {
  const base = URLS[key];
  const q = String(query || '').trim().slice(0, 200);
  if (!base || !q) return null;
  const url = base(lang) + encodeURIComponent(q) + (key === 'cdiscount' ? '.html' : '');
  return /^https:\/\//.test(url) ? url : null;
}

async function open(key, query, lang) {
  const url = urlFor(key, query, lang);
  if (!url) return false;
  await require('electron').shell.openExternal(url);
  return true;
}

module.exports = { urlFor, open, URLS };
