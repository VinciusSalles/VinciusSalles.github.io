// ==== Vida na academia: mural, campeonatos, currículo, sequência, medalhas, meta e card ====
/* ===================== Mural, campeonatos, currículo ===================== */

// Abas que mudam pouco: lidas juntas e guardadas por 5 min. Gravações feitas pelo app limpam na hora.
const EXTRA_SEG = 300;
let extraMemo_ = null;
function limparExtra_() { extraMemo_ = null; try { CacheService.getScriptCache().remove('extra:n'); } catch (e) {} }
function lerExtra_() {
  if (extraMemo_) return extraMemo_;
  let x = cacheLer_('extra');
  if (!x) {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const ler = function (nome, f) {
      const sh = ss.getSheetByName(nome);
      return sh ? sh.getDataRange().getValues().slice(1).filter(function (l) { return String(l[0]).trim(); }).map(f) : [];
    };
    const t = function (v) { return String(v == null ? '' : v).trim(); };
    x = {
      avisos: ler('Avisos', function (l) { return { id: t(l[0]), texto: t(l[1]), ate: parseData_(l[2]), sit: t(l[4]) }; }).filter(function (l) { return l.sit !== 'removido'; }),
      camps: ler('Campeonatos', function (l) { return { id: t(l[0]), data: parseData_(l[1]), nome: t(l[2]), local: t(l[3]), inscricao: parseData_(l[4]), link: /^https:\/\//i.test(t(l[5])) ? t(l[5]) : '', sit: t(l[6]) }; }).filter(function (l) { return l.sit !== 'removido'; }),
      inter: {},
      res: ler('Resultados', function (l) { return { id: t(l[0]), pin: t(l[1]), nome: t(l[2]), data: parseData_(l[3]), camp: t(l[4]), categoria: t(l[5]), lugar: t(l[6]), sit: t(l[7]) }; }).filter(function (l) { return l.sit !== 'removido'; }),
      grads: ler('Historico de graduacoes', function (l) { return { data: parseData_(l[0]), pin: t(l[2]), para: t(l[4]) }; })
    };
    ler('Interessados', function (l) {
      const c = x.inter[t(l[0])] = x.inter[t(l[0])] || {};
      if (t(l[3]) === 'sim') c[t(l[1])] = t(l[2]); else delete c[t(l[1])];
    });
    cacheGravar_('extra', x, EXTRA_SEG);
  }
  return extraMemo_ = x;
}

function resultadosDe_(pin, soConfirmados) {
  return lerExtra_().res.filter(function (x) { return x.pin === pin && (!soConfirmados || x.sit === 'confirmado'); })
    .sort(function (x, y) { return y.data.localeCompare(x.data); })
    .map(function (x) { return { id: x.id, data: x.data, camp: x.camp, categoria: x.categoria, lugar: x.lugar, sit: x.sit }; });
}
function campsFuturos_(ctx) {
  return lerExtra_().camps.filter(function (c) { return c.data >= ctx.hoje; }).sort(function (x, y) { return x.data.localeCompare(y.data); });
}
function avisosAtivos_(ctx) { return lerExtra_().avisos.filter(function (v) { return !v.ate || v.ate >= ctx.hoje; }).reverse(); }

// Texto digitado por alguém: sem quebra, com limite e sem começar como fórmula
function texto_(v, max) {
  return String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/^[=+\-@'\s]+/, '').slice(0, max);
}
function dataValida_(v) {
  const s = String(v || ''), d = new Date(s + 'T00:00:00Z');
  return /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s ? s : '';
}
function novoId_() { return 'i' + Utilities.getUuid().replace(/-/g, '').slice(0, 10); }
function comTrava_(f) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try { return f(); } finally { lock.releaseLock(); }
}
// O que o aluno grava só vale no celular ligado ao código dele
function alunoNoCelular_(ctx, p) {
  const a = acharAluno_(ctx, String(p.pin || '').trim());
  if (!a) throw new Error('Código de aluno não encontrado.');
  if (!a.aparelho) throw new Error('Registre uma presença neste celular primeiro.');
  if (a.aparelho !== String(p.aparelho || '').trim()) throw new Error('Este código está ligado a outro celular.');
  return a;
}
function mudarSituacao_(aba, id, col, valor) {
  const sh = planilha_(aba), d = sh.getDataRange().getValues();
  for (let i = 1; i < d.length; i++) if (String(d[i][0]).trim() === id) { sh.getRange(i + 1, col).setValue(valor); limparExtra_(); return; }
  throw new Error('Registro não encontrado.');
}

/* ---------- Sequência, medalhas, meta e card ---------- */

function segunda_(data) {   // segunda-feira da semana
  const d = data.split('-').map(Number), dia = new Date(Date.UTC(d[0], d[1] - 1, d[2])).getUTCDay();
  return somaDias_(data, -((dia + 6) % 7));
}
function diasDeAula_(ctx) {   // dias em que alguém treinou
  const s = {};
  Object.keys(ctx.datas || {}).forEach(function (p) { Object.keys(ctx.datas[p]).forEach(function (d) { s[d] = 1; }); });
  return Object.keys(s).sort();
}
// Semanas seguidas com treino. A semana atual só soma, nunca quebra; semana sem aula na academia é ignorada.
function sequencia_(ctx, a, aulas) {
  const minhas = {}, com = {}, atual = segunda_(ctx.hoje);
  Object.keys((ctx.datas || {})[a.pin] || {}).forEach(function (d) { minhas[segunda_(d)] = 1; });
  aulas.forEach(function (d) { com[segunda_(d)] = 1; });
  const semanas = Object.keys(com).sort();
  let n = 0;
  for (let i = semanas.length - 1; i >= 0; i--) {
    if (minhas[semanas[i]]) n++;
    else if (semanas[i] !== atual) break;
  }
  return n;
}
const MARCAS = [10, 25, 50, 100, 200, 500];
function mesesSemFalta_(ctx, a, aulas) {
  const minhas = (ctx.datas || {})[a.pin] || {}, m = {};
  aulas.forEach(function (d) { const k = d.slice(0, 7), x = m[k] = m[k] || { aulas: 0, foi: 0 }; x.aulas++; if (minhas[d]) x.foi++; });
  // só mês encerrado e com pelo menos 8 aulas
  return Object.keys(m).sort().filter(function (k) { return k < ctx.hoje.slice(0, 7) && m[k].aulas >= 8 && m[k].foi === m[k].aulas; });
}

// Menor de idade, ou sem data de nascimento, só tem card se o professor marcar a autorização do responsável
function cardLiberado_(ctx, a) {
  const idade = ficha_(ctx, a).idade;
  return a.cardOk || (idade !== null && idade >= 18);
}

function extraAluno_(ctx, a) {
  const aulas = diasDeAula_(ctx), minhas = Object.keys((ctx.datas || {})[a.pin] || {}).sort(), total = minhas.length;
  const mes = ctx.hoje.slice(0, 7), noMes = minhas.filter(function (d) { return d.slice(0, 7) === mes; }).length;
  const semFalta = mesesSemFalta_(ctx, a, aulas), cards = [];
  if (cardLiberado_(ctx, a)) {
    const g = lerExtra_().grads.filter(function (x) { return x.pin === a.pin; }).pop();
    if (g && g.data >= somaDias_(ctx.hoje, -60)) {
      const m = g.para.match(/^(?:Faixa )?(\S+)(?: (\d+)º grau)?$/);
      if (m) cards.push({ id: 'grad-' + g.data + '-' + g.para, tipo: 'grad', faixa: m[1], grau: Number(m[2] || 0), data: g.data, total: total });
    }
    const marca = MARCAS.filter(function (n) { return total >= n; }).pop();
    if (marca) cards.push({ id: 'treinos-' + marca, tipo: 'treinos', n: marca });
    if (a.meta && noMes >= a.meta) cards.push({ id: 'meta-' + mes, tipo: 'meta', n: noMes, mes: nomeMes_(mes) });
  }
  const inter = lerExtra_().inter;
  return {
    avisos: avisosAtivos_(ctx).map(function (v) { return v.texto; }),
    total: total, sequencia: sequencia_(ctx, a, aulas), meta: a.meta, noMes: noMes,
    medalhas: MARCAS.map(function (n) { return { n: n, ok: total >= n }; }), semFalta: semFalta.length,
    cards: cards, resultados: resultadosDe_(a.pin, false),
    camps: campsFuturos_(ctx).map(function (c) {
      const i = inter[c.id] || {};
      return { id: c.id, data: c.data, nome: c.nome, local: c.local, inscricao: c.inscricao, link: c.link, eu: !!i[a.pin], qtd: Object.keys(i).length };
    })
  };
}

function acaoMeta_(p) {
  return comTrava_(function () {
    const a = alunoNoCelular_(carregarDaPlanilha_(), p), txt = String(p.meta || '').trim(), n = /^\d{1,2}$/.test(txt) ? Number(txt) : 0;
    if (txt && (n < 1 || n > 31)) throw new Error('Escolha de 1 a 31 treinos ou deixe em branco.');
    gravarNoAluno_(a, 'meta', n || '');
    limparCache_();
    return acaoProgresso_(p);
  });
}

function acaoInteresse_(p) {
  return comTrava_(function () {
    const ctx = carregar_(), a = alunoNoCelular_(ctx, p), id = String(p.id || '');
    if (!campsFuturos_(ctx).some(function (c) { return c.id === id; })) throw new Error('Campeonato não encontrado.');
    const tem = !!(lerExtra_().inter[id] || {})[a.pin], quer = String(p.quero) === '1';
    if (tem !== quer) { planilha_('Interessados').appendRow([id, a.pin, a.nome, quer ? 'sim' : 'não', agora_('dd/MM/yyyy HH:mm')]); limparExtra_(); }
    return acaoProgresso_(p);
  });
}

// Resultado lançado pelo aluno espera o professor confirmar; até lá só ele e o professor veem
function acaoResultado_(p) {
  return comTrava_(function () {
    const ctx = carregar_(), a = alunoNoCelular_(ctx, p);
    const data = dataValida_(p.data), camp = texto_(p.camp, 80), lugar = String(p.lugar || '');
    if (!camp) throw new Error('Escreva o nome do campeonato.');
    if (!data || data > ctx.hoje) throw new Error('Confira a data do campeonato.');
    if (['Ouro', 'Prata', 'Bronze', 'Participação'].indexOf(lugar) < 0) throw new Error('Escolha a colocação.');
    if (resultadosDe_(a.pin, false).filter(function (x) { return x.sit === 'pendente'; }).length >= 10) throw new Error('Você já tem 10 resultados esperando o professor.');
    planilha_('Resultados').appendRow([novoId_(), a.pin, a.nome, data, camp, texto_(p.categoria, 60), lugar, 'pendente']);
    limparExtra_();
    return acaoProgresso_(p);
  });
}

/* ---------- Professor ---------- */

// Quem está há DIAS_SUMIDO dias sem treinar e perdeu pelo menos 3 aulas (recesso da academia não conta)
function sumidos_(ctx) {
  const lim = int_(ctx.cfg.DIAS_SUMIDO) || 10, aulas = diasDeAula_(ctx);
  return ctx.alunos.map(function (a) {
    const u = (ctx.ultimo || {})[a.pin];
    if (!u) return null;
    return { pin: a.pin, nome: a.nome, dias: diasEntre_(u, ctx.hoje), aulas: aulas.filter(function (d) { return d > u; }).length };
  }).filter(function (x) { return x && x.dias >= lim && x.aulas >= 3; }).sort(function (x, y) { return y.dias - x.dias; });
}
// O número só sai do servidor no acesso do desenvolvedor
function sumidosComZap_(ctx) {
  return sumidos_(ctx).map(function (x) {
    const a = acharAluno_(ctx, x.pin), idade = ficha_(ctx, a).idade;
    return Object.assign({}, x, { zap: a.zap || '', menor: idade !== null && idade < 18 });
  });
}
function aniversarios_(ctx) {
  const mes = ctx.hoje.slice(5, 7);
  return ctx.alunos.filter(function (a) { return a.nascimento && a.nascimento.slice(5, 7) === mes; })
    .map(function (a) { return { nome: a.nome, dia: Number(a.nascimento.slice(8)), hoje: a.nascimento.slice(5) === ctx.hoje.slice(5) }; })
    .sort(function (x, y) { return x.dia - y.dia; });
}
function acaoEquipe_(p) {
  exigeSenha_(p);
  const ctx = carregar_(), x = lerExtra_();
  return {
    ok: true, hoje: ctx.hoje, avisos: avisosAtivos_(ctx).map(function (v) { return { id: v.id, texto: v.texto, ate: v.ate }; }),
    camps: campsFuturos_(ctx).map(function (c) { return Object.assign({}, c, { quem: Object.keys(x.inter[c.id] || {}).map(function (k) { return x.inter[c.id][k]; }).sort() }); }),
    resultados: x.res.filter(function (v) { return v.sit === 'pendente'; }).map(function (v) { const o = Object.assign({}, v); delete o.pin; return o; }),
    menores: ctx.alunos.filter(function (a) { const i = ficha_(ctx, a).idade; return i === null || i < 18; }).map(function (a) { return { id: a.id, nome: a.nome, semData: !a.nascimento, ok: a.cardOk }; })
  };
}
function acaoAviso_(p) {
  exigeSenha_(p);
  return comTrava_(function () {
    if (p.remover) mudarSituacao_('Avisos', String(p.remover), 5, 'removido');
    else {
      const t = texto_(p.texto, 300), ate = dataValida_(p.ate);
      if (!t) throw new Error('Escreva o aviso.');
      if (p.ate && (!ate || ate < agora_('yyyy-MM-dd'))) throw new Error('Confira a data final do aviso.');
      planilha_('Avisos').appendRow([novoId_(), t, ate, agora_('dd/MM/yyyy HH:mm'), 'ativo']);
      limparExtra_();
    }
    return acaoEquipe_(p);
  });
}
function acaoCampeonato_(p) {
  exigeSenha_(p);
  return comTrava_(function () {
    if (p.remover) mudarSituacao_('Campeonatos', String(p.remover), 7, 'removido');
    else {
      const nome = texto_(p.nome, 80), data = dataValida_(p.data), insc = dataValida_(p.inscricao), link = String(p.link || '').trim();
      if (!nome) throw new Error('Escreva o nome do campeonato.');
      if (!data || data < agora_('yyyy-MM-dd')) throw new Error('Confira a data do campeonato.');
      if (p.inscricao && (!insc || insc > data)) throw new Error('A inscrição precisa terminar antes do campeonato.');
      if (link && !/^https:\/\/[^\s"'<>]+$/i.test(link)) throw new Error('O link precisa começar com https://');
      planilha_('Campeonatos').appendRow([novoId_(), data, nome, texto_(p.local, 80), insc, link.slice(0, 300), 'ativo']);
      limparExtra_();
    }
    return acaoEquipe_(p);
  });
}
function acaoResultadoSituacao_(p) {
  exigeSenha_(p);
  return comTrava_(function () {
    mudarSituacao_('Resultados', String(p.id || ''), 8, String(p.confirmar) === '1' ? 'confirmado' : 'removido');
    return acaoEquipe_(p);
  });
}
function acaoCardMenor_(p) {
  exigeSenha_(p);
  return comTrava_(function () {
    const a = alunoPorId_(carregarDaPlanilha_(), String(p.id || ''));
    gravarNoAluno_(a, 'cardOk', String(p.liberar) === '1' ? 'S' : '');
    limparCache_();
    return acaoEquipe_(p);
  });
}
