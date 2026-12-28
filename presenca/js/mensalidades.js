// Mensalidades: usada pelo professor e pela secretaria
import { $, api, el, msg } from './base.js?v=202612282101';
import { senha } from './professor.js?v=202612282101';

/* ---------------- MENSALIDADES ---------------- */
export const SIT = { pago:'Pago', aberto:'Em aberto', avencer:'A vencer', isento:'Isento', semcobranca:'Sem cobrança' };
export let menEditando = '';
export async function chamarMen(alvo, dados){
  const m = alvo.querySelector('.msg');
  alvo.querySelectorAll('button').forEach(b => b.disabled = true);
  try {
    const r = await api(Object.assign({ senha }, dados));
    if (!r.ok) throw new Error(r.erro === 'Ação inválida.' ? 'As mensalidades ainda não estão disponíveis no servidor.' : r.erro);
    menEditando = '';
    pintarMen(alvo, r);
  } catch(e){
    alvo.querySelectorAll('button').forEach(b => b.disabled = false);
    if (m) msg(m, 'erro', e.message);
    else { alvo.textContent = ''; const x = el('div', 'msg'); alvo.appendChild(x); msg(x, 'erro', e.message); }
  }
}
export function pintarMen(alvo, r){
  alvo.textContent = '';
  if (r.desligado){ alvo.appendChild(el('p', '', 'O controle está desligado. Preencha MENSALIDADE_INICIO na aba Config da planilha.')); return; }
  const botao = (cls, txt, ao) => { const b = el('button', cls, txt); b.type = 'button'; b.addEventListener('click', ao); return b; };
  const nav = el('div', 'relnav');
  [['ant', '‹', 'Mês anterior'], null, ['prox', '›', 'Próximo mês']].forEach(x => {
    if (!x) return nav.appendChild(el('b', '', r.mesNome.charAt(0).toUpperCase() + r.mesNome.slice(1)));
    const b = botao('sec', x[1], () => chamarMen(alvo, { acao:'mensalidades', mes: r[x[0]] }));
    b.setAttribute('aria-label', x[2]); b.style.margin = '0'; if (!r[x[0]]) b.style.visibility = 'hidden';
    nav.appendChild(b);
  });
  const conta = s => r.alunos.filter(a => a.situacao === s).length, num = el('div', 'num');
  [[conta('pago'), 'pagos'], [conta('aberto'), 'em aberto'], [conta('avencer'), 'a vencer']].forEach(([n, t]) => {
    const d = el('div'); d.append(el('b', '', String(n)), el('span', '', t)); num.appendChild(d);
  });
  alvo.append(nav, num, el('div', 'msg'));
  const ordem = ['aberto', 'avencer', 'semcobranca', 'pago', 'isento'];
  r.alunos.slice().sort((x, y) => ordem.indexOf(x.situacao) - ordem.indexOf(y.situacao) || x.nome.localeCompare(y.nome, 'pt-BR')).forEach(a => {
    const d = el('div', 'men'), cab = el('div', 'cab');
    cab.append(el('b', '', a.nome), el('span', 'sit ' + a.situacao, SIT[a.situacao]));
    d.appendChild(cab);
    if (a.situacao === 'pago') d.appendChild(el('div', 'sub', 'Confirmado em ' + a.em + ', por ' + (a.por === 'secretaria' ? 'secretaria' : 'professor')));
    else if (a.situacao !== 'isento') d.appendChild(el('div', 'sub', 'Vence dia ' + a.dia + (a.situacao === 'semcobranca' ? '. Entrou depois do vencimento deste mês' : '')));
    if (a.outros.length) d.appendChild(el('div', 'sub at', 'Também em aberto: ' + a.outros.join(', ')));
    if (a.situacao === 'aberto' && a.ultimo){
      const dias = Math.round((Date.parse(r.hoje) - Date.parse(a.ultimo)) / 864e5);
      if (dias >= 14) d.appendChild(el('div', 'sub at', 'Não treina há ' + Math.floor(dias / 7) + ' semanas, então pode não ter visto o lembrete'));
    }
    const bts = el('div', 'bts');
    if (a.situacao === 'pago') bts.appendChild(botao('sec', 'Desfazer', () => chamarMen(alvo, { acao:'mensalidadePagar', id: a.id, mes: r.mes, desfazer: '1' })));
    else if (a.situacao !== 'isento') bts.appendChild(botao('', 'Confirmar pagamento', () => chamarMen(alvo, { acao:'mensalidadePagar', id: a.id, mes: r.mes })));
    if (r.papel === 'professor') bts.appendChild(botao('sec', menEditando === a.id ? 'Cancelar' : 'Mudar vencimento', () => { menEditando = menEditando === a.id ? '' : a.id; pintarMen(alvo, r); }));
    d.appendChild(bts);
    if (menEditando === a.id && r.papel === 'professor'){
      const f = el('form'), l = el('label', '', 'Dia do vencimento'), i = el('input'), ck = el('label', 'ck'), c = el('input'), ok = el('button', '', 'Salvar');
      i.type = 'number'; i.min = 1; i.max = 31; i.id = 'menDia'; l.htmlFor = 'menDia'; i.value = a.diaProprio; i.placeholder = String(r.padrao); i.inputMode = 'numeric';
      c.type = 'checkbox'; c.checked = a.isento; ck.append(c, document.createTextNode('Isento de mensalidade'));
      f.noValidate = true;
      f.append(l, i, el('small', '', 'Em branco, vale o padrão: dia ' + r.padrao + '.'), ck, ok);
      f.addEventListener('submit', e => { e.preventDefault(); chamarMen(alvo, { acao:'mensalidadeAluno', id: a.id, mes: r.mes, dia: i.value, isento: c.checked ? '1' : '0' }); });
      d.appendChild(f);
    }
    alvo.appendChild(d);
  });
}
$('detMen').addEventListener('toggle', () => { if ($('detMen').open){ if (!$('menProf').childElementCount) $('menProf').textContent = 'Carregando…'; chamarMen($('menProf'), { acao:'mensalidades' }); } });
$('btnSairSec').addEventListener('click', () => $('btnSair').click());
