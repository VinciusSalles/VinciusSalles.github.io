// ==== Memória rápida (CacheService) ====
/* ===================== Memória rápida (cache) ===================== */
// Guarda os dados já lidos da planilha por até 60 s. Toda gravação feita pelo app limpa a memória na hora.
// Edições feitas direto na planilha aparecem em até 1 minuto.
const CACHE_SEG = 60;

function cacheLer_(chave) {
  const c = CacheService.getScriptCache();
  const n = c.get(chave + ':n');
  if (!n) return null;
  const nomes = [];
  for (let i = 0; i < Number(n); i++) nomes.push(chave + ':' + i);
  const partes = c.getAll(nomes);
  let txt = '';
  for (let i = 0; i < nomes.length; i++) { if (partes[nomes[i]] == null) return null; txt += partes[nomes[i]]; }
  try { return JSON.parse(txt); } catch (e) { return null; }
}

function cacheGravar_(chave, valor, seg) {
  try {
    const txt = JSON.stringify(valor), TAM = 90000, obj = {};
    let n = 0;
    for (let i = 0; i < txt.length; i += TAM) obj[chave + ':' + (n++)] = txt.slice(i, i + TAM);
    obj[chave + ':n'] = String(n);
    CacheService.getScriptCache().putAll(obj, seg || CACHE_SEG);
  } catch (e) { /* sem cache, segue normal */ }
}

function limparCache_() {
  try { CacheService.getScriptCache().removeAll(['ctx:n', 'cfg:n', 'prof:n']); } catch (e) {}
}

