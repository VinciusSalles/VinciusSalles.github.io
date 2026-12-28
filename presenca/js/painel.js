// Painel da academia: alunos ativos, perfil da turma e frequência (tela do professor)
import { $, api, el, msg, plural } from './base.js?v=202612282220';
import { corFaixa } from './ficha.js?v=202612282220';
import { abrirFicha, alunosProfAtual, senha } from './professor.js?v=202612282220';

const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const ORDEM = ['branca', 'cinza', 'amarela', 'laranja', 'verde', 'azul', 'roxa', 'marrom', 'preta'];
const IDADES = [['Até 15', 0, 15], ['16 e 17', 16, 17], ['18 a 29', 18, 29], ['30 a 39', 30, 39], ['40 ou mais', 40, 200]];
const utc = d => new Date(d + 'T00:00:00Z');
export const menosDias = (d, n) => new Date(utc(d) - n * 864e5).toISOString().slice(0, 10);
const ordem = f => { const i = ORDEM.indexOf(f.toLowerCase()); return i < 0 ? 99 : i; };
const num = n => String(Math.round(n * 10) / 10).replace('.', ',');

// Todas as contas do painel, já com o filtro de faixa e idade
export function contas(r, faixa, idade){
  const h = r.hoje, d30 = menosDias(h, 29), d60 = menosDias(h, 59), d90 = menosDias(h, 89);
  const lim = IDADES.find(i => i[0] === idade);
  const al = r.alunos.filter(a => (!faixa || a.faixa === faixa) && (!lim || (a.idade !== null && a.idade >= lim[1] && a.idade <= lim[2])));
  const ativos = al.filter(a => a.ultimo >= d30);
  const conta = (a, de, ate) => a.dias.filter(d => d >= de && d <= ate).length;
  const aAntes = r.aulas.filter(d => d >= d60 && d < d30).length, aAgora = r.aulas.filter(d => d >= d30).length;
  const media = aulas => {
    const s = new Set(aulas);
    return aulas.length ? al.reduce((t, a) => t + a.dias.filter(d => s.has(d)).length, 0) / aulas.length : 0;
  };
  // No mês em que o sistema começou todo mundo é "primeira presença", então ele não conta como entrada
  const inicio = r.primeira.slice(0, 7);
  const meses = [...new Set(r.aulas.map(d => d.slice(0, 7)))].sort().map(m => ({
    nome: MES[Number(m.slice(5)) - 1], media: media(r.aulas.filter(d => d.slice(0, 7) === m)),
    novos: m > inicio ? al.filter(a => a.entrada.slice(0, 7) === m).length : null
  }));
  return {
    total: al.length, ativos: ativos.length,
    novos: h.slice(0, 7) > inicio ? al.filter(a => a.entrada.slice(0, 7) === h.slice(0, 7)).length : 0,
    nunca: al.filter(a => !a.ultimo).length,
    faixas: [...new Set(ativos.map(a => a.faixa))].sort((x, y) => ordem(x) - ordem(y)).map(f => ({ nome: f, n: ativos.filter(a => a.faixa === f).length })),
    idades: IDADES.map(i => ({ nome: i[0], n: ativos.filter(a => a.idade !== null && a.idade >= i[1] && a.idade <= i[2]).length }))
      .concat([{ nome: 'Sem data', n: ativos.filter(a => a.idade === null).length }]).filter(i => i.n),
    meses,
    semana: [1, 2, 3, 4, 5, 6, 0].map(s => { const x = r.aulas.filter(d => d >= d90 && utc(d).getUTCDay() === s); return { nome: SEMANA[s], n: media(x), aulas: x.length }; }).filter(s => s.aulas),
    // Continua vindo, mas a frequência caiu pela metade. Compara com as aulas dadas, para recesso não parecer queda
    caindo: aAntes >= 4 && aAgora >= 4 ? ativos.map(a => ({ a, antes: conta(a, d60, menosDias(h, 30)), agora: conta(a, d30, h), aAntes, aAgora }))
      .filter(x => x.antes >= 4 && x.agora / aAgora <= x.antes / aAntes / 2).sort((x, y) => (y.antes / aAntes - y.agora / aAgora) - (x.antes / aAntes - x.agora / aAgora)) : []
  };
}

function barras(lista, valor, texto, cor){
  const box = el('div', 'pb'), max = Math.max(...lista.map(valor), 1);
  lista.forEach(x => {
    const l = el('div', 'pl'), n = el('span', 'pn');
    if (cor){ const c = el('i', 'pc'); c.style.background = cor(x); n.appendChild(c); }
    n.append(x.nome);
    const t = el('span', 'pt'), b = el('i'); b.style.width = 100 * valor(x) / max + '%'; t.appendChild(b);
    l.append(n, t, el('b', '', texto(x))); box.appendChild(l);
  });
  return box;
}
export function colunas(lista, valor, texto){
  const box = el('div', 'pv'), max = Math.max(...lista.map(x => valor(x) || 0), 1);
  lista.forEach(x => {
    const c = el('div'), b = el('i'), v = valor(x);
    b.style.height = 84 * (v || 0) / max + 'px';
    c.append(el('b', '', v === null ? '–' : texto(x)), b, el('span', '', x.nome)); box.appendChild(c);
  });
  return box;
}
function bloco(titulo, nota, ...corpo){
  const c = el('div', 'card'); c.append(el('h3', '', titulo));
  if (nota) c.append(el('p', 'pnota', nota));
  c.append(...corpo); return c;
}
function pessoas(lista, texto, abrir, vazio){
  const box = el('div');
  if (!lista.length){ box.appendChild(el('p', 'pnota', vazio)); return box; }
  const linha = x => {
    const d = el('div', 'it'), n = abrir ? el('button', 'nomebt', x.a.nome + ' ›') : el('b', '', x.a.nome);
    if (abrir){ n.type = 'button'; n.addEventListener('click', () => abrir(x.a)); }
    d.append(n, el('div', 'sub', texto(x))); return d;
  };
  lista.slice(0, 5).forEach(x => box.appendChild(linha(x)));
  if (lista.length > 5){
    const b = el('button', 'lk', 'Ver mais ' + (lista.length - 5)); b.type = 'button';
    b.addEventListener('click', () => { b.remove(); lista.slice(5).forEach(x => box.appendChild(linha(x))); });
    box.appendChild(b);
  }
  return box;
}

export function pintarPainel(box, r, abrir){
  box.textContent = '';
  const filtros = el('div', 'fm pf'), corpo = el('div');
  const seletor = (rot, id, ops) => {
    const l = el('label', '', rot), s = el('select'); s.id = id;
    ops.forEach(o => { const e = el('option', '', o[1]); e.value = o[0]; s.appendChild(e); });
    s.addEventListener('change', pintar); l.appendChild(s); filtros.appendChild(l); return s;
  };
  const faixas = [...new Set(r.alunos.map(a => a.faixa))].sort((x, y) => ordem(x) - ordem(y));
  const f = seletor('Faixa', 'pfFaixa', [['', 'Todas']].concat(faixas.map(x => [x, x])));
  const i = seletor('Idade', 'pfIdade', [['', 'Todas']].concat(IDADES.map(x => [x[0], x[0]])));
  function pintar(){
    const c = contas(r, f.value, i.value);
    corpo.textContent = '';
    if (!c.total){ corpo.appendChild(el('p', 'pnota', 'Nenhum aluno com esse filtro.')); return; }
    const n = el('div', 'num');
    [[c.ativos, 'ativos'], [c.novos, 'novos no mês'], [c.caindo.length, 'treinando menos']].forEach(([v, t]) => { const d = el('div'); d.append(el('b', '', String(v)), el('span', '', t)); n.appendChild(d); });
    corpo.append(n, el('p', 'pnota', 'Ativo é quem treinou nos últimos 30 dias.' + (c.nunca ? ' Cadastrados que nunca treinaram: ' + c.nunca + '.' : '')));
    if (c.ativos) corpo.append(
      bloco('Ativos por faixa', '', barras(c.faixas, x => x.n, x => String(x.n), x => corFaixa(x.nome))),
      bloco('Ativos por idade', '', barras(c.idades, x => x.n, x => String(x.n))));
    if (c.meses.length) corpo.append(
      bloco('Alunos por aula', 'Média de presentes em cada mês.', colunas(c.meses, x => x.media, x => num(x.media))),
      bloco('Dias mais cheios', 'Média de presentes por aula nos últimos 90 dias.', barras(c.semana, x => x.n, x => num(x.n))),
      bloco('Alunos novos', 'Pelo mês da primeira presença.', colunas(c.meses, x => x.novos, x => String(x.novos))));
    corpo.append(
      bloco('Treinando bem menos', 'A frequência caiu pela metade, comparando os últimos 30 dias com os 30 anteriores.', pessoas(c.caindo, x => 'Veio em ' + x.agora + ' de ' + plural(x.aAgora, 'aula', 'aulas') + '. Antes, em ' + x.antes + ' de ' + x.aAntes, abrir, 'Ninguém caiu tanto. Oss!')));
  }
  box.append(filtros, corpo); pintar();
}

let desenhado = '';
export async function carregarPainel(){
  const box = $('painelProf'), m = $('msgPai');
  if (!box.childElementCount) box.textContent = 'Carregando…';
  try {
    const r = await api({ acao:'painel', senha });
    if (!r.ok) throw new Error(r.erro === 'Ação inválida.' ? 'O painel ainda não está disponível no servidor.' : r.erro);
    m.className = 'msg';
    const json = JSON.stringify(r);
    if (json === desenhado) return;   // nada mudou: mantém os filtros escolhidos
    desenhado = json;
    pintarPainel(box, r, a => abrirFicha(alunosProfAtual.find(x => x.pin === a.pin) || a));
  } catch(e){
    if (!box.childElementCount) box.textContent = '';
    msg(m, 'erro', e.message || 'Não consegui carregar o painel.');
  }
}
$('detPai').addEventListener('toggle', () => { if ($('detPai').open) carregarPainel(); });
