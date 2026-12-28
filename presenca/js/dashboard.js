// Dashboard do professor: abas, números do dia e avisos. As funções em si continuam nos outros blocos
import { $, api, bot, el, plural } from './base.js?v=202612282220';
import { linhaRanking } from './ficha.js?v=202612282220';
import { colunas, contas } from './painel.js?v=202612282220';
import { abrirFicha, alunosProfAtual, ciclarQr, senha } from './professor.js?v=202612282220';

const ABAS = { inicio: 'abaInicio', aula: 'abaAula', alunos: 'abaAlunos', numeros: 'abaNumeros', mais: 'abaMais' };
const PRIMEIRA = { alunos: 'detAlunos', numeros: 'detPai' };   // seção que já abre junto com a aba
let lista = null, painel = null, mens = null;

// Troca de aba; com uma seção, abre e rola até ela
export function irPara(aba, secao){
  Object.keys(ABAS).forEach(k => $(ABAS[k]).classList.toggle('oculto', k !== aba));
  document.querySelectorAll('#navProf [data-ir]').forEach(b => { if (b.dataset.ir === aba) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  const abrir = secao || PRIMEIRA[aba];
  $(ABAS[aba]).querySelectorAll('details').forEach(d => { d.open = d.id === abrir; });
  if (secao) $(secao).scrollIntoView({ block: 'start' }); else window.scrollTo(0, 0);
  if (aba === 'aula') ciclarQr();
  if (aba === 'inicio') carregarInicio();
}

// Mensalidades e frequência vêm depois, para o início abrir na hora com o que já se sabe
export async function carregarInicio(){
  const pega = async (acao, usa) => { try { const r = await api({ acao, senha }); if (r.ok){ usa(r); desenhar(); } } catch(e){} };
  await Promise.all([pega('mensalidades', r => { mens = r; }), pega('painel', r => { painel = r; })]);
}
export function pintarInicio(r){ lista = r; desenhar(); }

function tile(n, texto, cls, ao){
  const b = bot('tile ' + cls, '', ao);
  b.append(el('b', '', String(n)), el('span', '', texto));
  return b;
}
function desenhar(){
  if (!lista) return;
  const r = lista, h = new Date(), hora = h.getHours();
  $('olaTit').textContent = (hora < 12 ? 'Bom dia' : hora < 18 ? 'Boa tarde' : 'Boa noite') + ', professor';
  const dia = new Date(r.hoje + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  $('olaData').textContent = dia.charAt(0).toUpperCase() + dia.slice(1);

  const sumidos = (r.sumidos || []).length, abertos = mens && mens.alunos ? mens.alunos.filter(a => a.situacao === 'aberto' || a.outros.length).length : null;
  const t = $('tiles'); t.textContent = '';
  t.append(
    tile(r.lista.length, r.lista.length === 1 ? 'presente hoje' : 'presentes hoje', 'verde', () => irPara('aula')),
    tile(painel ? contas(painel, '', '').ativos : '…', 'ativos, de ' + plural(r.totalAlunos, 'aluno', 'alunos'), '', () => irPara('numeros', 'detPai')),
    tile(sumidos, 'sentindo falta', sumidos ? 'amarelo' : '', () => irPara('alunos', 'detSum')),
    tile(abertos === null ? (mens ? '–' : '…') : abertos, abertos === 1 ? 'mensalidade em aberto' : 'mensalidades em aberto', abertos ? 'vermelho' : '', () => irPara('numeros', 'detMen')));

  const av = $('paraVer'), aptos = (r.alunos || []).filter(a => a.p.apto).length, niver = (r.aniversarios || []).filter(a => a.hoje);
  const itens = [];
  if (!r.localDefinido) itens.push(['Grave o local da aula: sem ele ninguém registra presença', 'mais', 'detLocal']);
  if (niver.length) itens.push(['Aniversário hoje: ' + niver.map(a => a.nome).join(', '), 'alunos', 'detNiv']);
  if (aptos) itens.push([plural(aptos, 'aluno pronto', 'alunos prontos') + ' para graduar', 'alunos', 'detEve']);
  if (r.resPend) itens.push([plural(r.resPend, 'resultado de campeonato', 'resultados de campeonato') + ' para confirmar', 'mais', 'detCam']);
  if (r.recusadas) itens.push([plural(r.recusadas, 'tentativa de presença recusada', 'tentativas de presença recusadas') + ' hoje', 'aula']);
  av.textContent = '';
  if (!itens.length) av.appendChild(el('p', 'pnota', 'Nada pendente. Oss!'));
  itens.forEach(i => av.appendChild(bot('linha', i[0], () => irPara(i[1], i[2]))));

  const u = $('ultAulas'); u.textContent = '';
  const aulas = painel ? painel.aulas.slice(-6) : [];
  if (!painel) u.appendChild(el('p', 'pnota', 'Carregando…'));
  else if (!aulas.length) u.appendChild(el('p', 'pnota', 'Nenhuma aula registrada ainda.'));
  else u.appendChild(colunas(aulas.map(d => ({ nome: Number(d.slice(8)) + '/' + Number(d.slice(5, 7)), n: painel.alunos.filter(a => a.dias.includes(d)).length })), x => x.n, x => String(x.n)));

  $('topTit').textContent = 'Quem mais treinou em ' + r.mesNome;
  const top = $('topMes'), rk = (r.rankingMes || []).slice(0, 5); top.textContent = '';
  if (!rk.length) top.appendChild(el('p', 'pnota', 'Ninguém treinou ainda neste mês.'));
  rk.forEach(x => top.appendChild(linhaRanking(x, y => abrirFicha(alunosProfAtual.find(a => a.pin === y.pin) || { pin: y.pin, nome: y.nome }))));
}

document.querySelectorAll('#navProf [data-ir]').forEach(b => b.addEventListener('click', () => irPara(b.dataset.ir)));
$('btnAbrirQr').addEventListener('click', () => irPara('aula'));
$('verRanking').addEventListener('click', () => irPara('numeros', 'detRank'));
document.querySelector('#navProf [data-ir=inicio]').setAttribute('aria-current', 'page');
