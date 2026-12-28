// Evolução do aluno: sequência, meta, medalhas, currículo e próximos campeonatos
import { $, aparelho, api, bot, campo, dataBr, el, guardar, msg, plural } from './base.js?v=202612282220';
import { painelAluno } from './ficha.js?v=202612282220';

/* ---------------- RITMO, CURRÍCULO E CAMPEONATOS (ALUNO) ---------------- */
// Envia algo do aluno e redesenha a ficha com a resposta
export async function doAluno(alvo, caixa, dados){
  const pin = ($('vAluno').contains(alvo) ? $('pin') : $('pinInicio')).value.trim(), bs = alvo.querySelectorAll('button');
  bs.forEach(b => b.disabled = true);
  try {
    const r = await api(Object.assign({ pin, aparelho: aparelho() }, dados));
    if (!r.ok) throw new Error(r.erro);
    guardar('presenca_ficha', { pin, r });
    painelAluno(alvo, r);
  } catch(e){
    bs.forEach(b => b.disabled = false);
    let m = caixa.querySelector(':scope > .msg'); if (!m){ m = el('div', 'msg'); caixa.appendChild(m); }
    msg(m, 'erro', e.message || 'Sem conexão. Tente de novo.');
  }
}
export function cardRitmo(alvo, x){
  const c = el('div', 'card'), duo = el('div', 'duo');
  c.appendChild(el('h3', '', 'Seu ritmo'));
  const a = el('div'), b = el('div');
  a.append(el('b', '', String(x.sequencia)), el('span', '', x.sequencia === 1 ? 'semana seguida treinando' : 'semanas seguidas treinando'));
  b.append(el('b', '', String(x.noMes)), el('span', '', x.noMes === 1 ? 'treino neste mês' : 'treinos neste mês'));
  duo.append(a, b); c.appendChild(duo);
  const m = el('div', 'sep');
  if (x.meta){
    m.appendChild(el('b', '', x.noMes >= x.meta ? 'Meta do mês batida!' : 'Meta do mês: ' + x.noMes + ' de ' + plural(x.meta, 'treino', 'treinos')));
    const f = el('div', 'frm'), i = el('i'); i.style.width = Math.min(100, x.noMes / x.meta * 100) + '%'; f.appendChild(i); m.appendChild(f);
  }
  const abre = bot('lk', x.meta ? 'Mudar meta' : 'Escolher minha meta do mês', () => {
    abre.remove();
    const f = el('form', 'fm'); f.noValidate = true;
    f.append(campo('Treinos por mês', 'number', 'meta', { min: 1, max: 31, inputMode: 'numeric', value: x.meta || '', placeholder: 'Ex.: 8' }), el('button', '', 'Salvar meta'));
    f.addEventListener('submit', e => { e.preventDefault(); doAluno(alvo, c, { acao:'meta', meta: f.meta.value }); });
    m.appendChild(f); f.meta.focus();
  });
  m.appendChild(abre); c.appendChild(m);
  const md = el('div', 'sep'), g = el('div', 'meds');
  md.appendChild(el('h3', '', 'Medalhas de treinos'));
  x.medalhas.forEach(k => { const s = el('span', k.ok ? 'ok' : '', String(k.n)); s.setAttribute('role', 'img'); s.setAttribute('aria-label', k.n + ' treinos: ' + (k.ok ? 'conquistada' : 'ainda não')); g.appendChild(s); });
  md.appendChild(g);
  if (x.semFalta) md.appendChild(el('p', 'nota', plural(x.semFalta, 'mês', 'meses') + ' sem nenhuma falta. Oss!'));
  c.appendChild(md);
  return c;
}
export function linhaResultado(v){
  const d = el('div', 'it'), cab = el('div', 'cab');
  cab.append(el('b', '', v.camp), el('span', 'lugar ' + (/^(Ouro|Prata|Bronze)$/.test(v.lugar) ? v.lugar : ''), v.lugar));
  d.append(cab, el('div', 'sub', [dataBr(v.data), v.categoria].filter(Boolean).join(', ') + (v.sit === 'pendente' ? '. Esperando o professor confirmar' : '')));
  return d;
}
export function cardCurriculo(alvo, x){
  const c = el('div', 'card'); c.appendChild(el('h3', '', 'Currículo de campeonatos'));
  if (!x.resultados.length) c.appendChild(el('p', '', 'Já competiu? Registre seus resultados.'));
  x.resultados.forEach(v => c.appendChild(linhaResultado(v)));
  const abre = bot('lk', 'Adicionar resultado', () => {
    abre.remove();
    const f = el('form', 'fm'); f.noValidate = true;
    const sel = campo('Colocação', 'select', 'lugar');
    ['Ouro', 'Prata', 'Bronze', 'Participação'].forEach(o => sel.lastChild.appendChild(el('option', '', o)));
    f.append(campo('Campeonato', 'text', 'camp', { maxLength: 80 }), campo('Data', 'date', 'data'), campo('Categoria (opcional)', 'text', 'categoria', { maxLength: 60 }), sel, el('button', '', 'Enviar para o professor'));
    f.addEventListener('submit', e => { e.preventDefault(); doAluno(alvo, c, { acao:'resultado', camp: f.camp.value, data: f.data.value, categoria: f.categoria.value, lugar: f.lugar.value }); });
    c.appendChild(f); f.camp.focus();
  });
  c.appendChild(abre);
  return c;
}
export function infoCamp(k){
  const d = el('div', 'it');
  d.append(el('b', '', k.nome), el('div', 'sub', [dataBr(k.data), k.local].filter(Boolean).join(', ') + (k.inscricao ? '. Inscrição até ' + dataBr(k.inscricao) : '')));
  if (/^https:\/\//i.test(k.link || '')){ const a = el('a', 'linkprof', 'Página do campeonato'); a.href = k.link; a.target = '_blank'; a.rel = 'noopener noreferrer'; d.appendChild(a); }
  return d;
}
export function cardCamps(alvo, x){
  const c = el('div', 'card'); c.appendChild(el('h3', '', 'Próximos campeonatos'));
  x.camps.forEach(k => {
    const d = infoCamp(k), b = el('div', 'bts');
    b.appendChild(bot(k.eu ? 'sec' : '', k.eu ? 'Retirar interesse' : 'Tenho interesse', () => doAluno(alvo, c, { acao:'interesse', id: k.id, quero: k.eu ? '0' : '1' })));
    if (k.qtd) d.appendChild(el('div', 'sub', plural(k.qtd, 'interessado', 'interessados') + (k.eu ? ', contando com você' : '')));
    d.appendChild(b); c.appendChild(d);
  });
  return c;
}
