// Relatório mensal de presença (tela do professor)
import { $, api, el, guardado, guardarFicha, msg, plural } from './base.js?v=202612272249';
import { abrirFicha, alunosProfAtual, senha } from './professor.js?v=202612272249';

/* ---------------- RELATÓRIO MENSAL ---------------- */
export let relMes = '', relMeses = [], relPedido = 0;
export const mesHoje = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); };
export const somaMes = (m, n) => { let [a, b] = m.split('-').map(Number); b += n; while (b < 1){ b += 12; a--; } while (b > 12){ b -= 12; a++; } return a + '-' + String(b).padStart(2, '0'); };
export function pintarRel(r){
  $('relMes').textContent = r.mesNome.charAt(0).toUpperCase() + r.mesNome.slice(1);
  relMeses = r.meses || [];
  $('relAnt').style.visibility = relMeses.length && relMeses[0] < r.mes ? 'visible' : 'hidden';
  $('relProx').style.visibility = r.mes < mesHoje() ? 'visible' : 'hidden';
  const res = $('relResumo'); res.textContent = '';
  [[r.diasAula, 'dias de aula'], [String(r.media).replace('.', ','), 'treinos por aluno'], [r.semTreino, 'sem treinar']].forEach(([n, t]) => {
    const d = el('div'); d.append(el('b', '', String(n)), el('span', '', t)); res.appendChild(d);
  });
  const box = $('relLista'); box.textContent = '';
  if (!r.alunos.length){ box.appendChild(el('p', '', 'Cadastre os alunos na aba Alunos da planilha.')); return; }
  r.alunos.slice().sort((x, y) => (y.treinos - x.treinos) || x.nome.localeCompare(y.nome, 'pt-BR')).forEach(a => {
    const d = el('div', 'rel'), cab = el('div', 'cab');
    const nb = el('button', 'nomebt', a.nome + ' ›');
    nb.type = 'button'; nb.setAttribute('aria-label', 'Abrir ficha de ' + a.nome);
    nb.addEventListener('click', () => abrirFicha(alunosProfAtual.find(x => x.pin === a.pin) || { pin: a.pin, nome: a.nome }));
    cab.append(nb, el('span', 'q' + (a.treinos ? '' : ' zero'), a.treinos ? plural(a.treinos, 'treino', 'treinos') + (r.diasAula ? ' · ' + a.pct + '%' : '') : 'Nenhum treino'));
    d.appendChild(cab);
    const fr = el('div', 'fr'), i = el('i');
    i.style.width = Math.min(100, a.pct) + '%';
    i.style.background = a.pct >= 67 ? 'var(--ok)' : a.pct >= 34 ? 'var(--xp)' : 'var(--belt)';
    fr.appendChild(i); d.appendChild(fr);
    if (a.dias.length) d.appendChild(el('small', '', 'Dias: ' + a.dias.join(', ')));
    box.appendChild(d);
  });
}
export async function carregarRel(mes){
  relMes = mes; const meu = ++relPedido;
  const salvo = guardado('presenca_rel_' + mes);
  if (salvo) pintarRel(salvo);
  else { $('relMes').textContent = 'Carregando…'; $('relLista').textContent = ''; $('relResumo').textContent = ''; }
  $('msgRel').className = 'msg';
  try {
    const r = await api({ acao: 'relatorio', senha, mes });
    if (meu !== relPedido) return;   // já trocou de mês
    if (!r.ok) throw new Error(r.erro === 'Ação inválida.' ? 'O relatório ainda não está disponível no servidor.' : r.erro);
    guardarFicha('presenca_rel_' + mes, r);
    pintarRel(r);
  } catch(e){ if (meu === relPedido && !salvo) msg($('msgRel'), 'erro', e.message || 'Não consegui carregar o relatório.'); }
}
$('detRel').addEventListener('toggle', () => { if ($('detRel').open) carregarRel(relMes || mesHoje()); });
$('relAnt').addEventListener('click', () => carregarRel(somaMes(relMes || mesHoje(), -1)));
$('relProx').addEventListener('click', () => { const m = somaMes(relMes || mesHoje(), 1); if (m <= mesHoje()) carregarRel(m); });
