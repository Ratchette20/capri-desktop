// "ouvre le navigateur", "open my browser", "ouvre internet": the PC's default browser itself, not whichever
// browser's name happens to look alike. A browser named ("ouvre Chrome") is an app like any other.

const OPEN = /\b(?:ouvre|ouvrir|lance|lancer|d[ée]marre|open|launch|start|abre|abrir|abra|inicia|inicie|abra|открой|запусти)\b/i;
const NAMED = /\b(?:chrome|edge|firefox|opera|brave|vivaldi|duckduckgo|safari|tor|arc)\b/i;

export function wantsBrowser(text) {
  const s = String(text || '').trim();
  const words = s.split(/\s+/).length;
  if (!OPEN.test(s) || NAMED.test(s)) return false;
  if (/\b(?:navigateur|browser|navegador|браузер\w*)\b/i.test(s)) return words <= 8 && !/\b(?:sur|on|en|in|no|dans)\s+(?:le |the |mon |my |un |a )?(?:navigateur|browser|navegador)\b.*\b(?:youtube|google|amazon|site|http|www|\.)/i.test(s);
  return words <= 4 && /\b(?:internet|le web|the web)\b/i.test(s); // "ouvre internet"
}
