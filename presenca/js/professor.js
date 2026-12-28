// Tela do professor: login, QR Code, presentes, progresso, fichas, graduação, cartaz e professores
import { $, api, el, guardado, guardar, guardarFicha, ls, mostrar, msg, plural, posicao } from './base.js?v=202612282220';
import { barraXp, cardFicha, cardProgresso, cardRanking, desenhoFaixa, norm, setFotoAtual } from './ficha.js?v=202612282220';
import { pintarEvento, pintarSumidos } from './academia.js?v=202612282220';
import { pintarMen } from './mensalidades.js?v=202612282220';
import { carregarInicio, pintarInicio } from './dashboard.js?v=202612282220';

/* ---------------- PROFESSOR ---------------- */
export let senha = ls.get('presenca_senha') || '';
export let qr = null, tQr = null, tLista = null, tBarra = null, ultimo = '';
export const base = location.origin + location.pathname;

export function telaLogin(texto){
  mostrar('vLogin');
  if (texto) msg($('msgLogin'), 'erro', texto);
}

export async function entrar(){
  const ant = guardado('presenca_lista');
  if (ant && senha && senha === ls.get('presenca_senha')){ mostrar('vProf'); ultimo = ''; pintarProf(ant); }
  try {
    const r = await api({ acao:'lista', senha });
    if (!r.ok){
      // não é a senha do professor: pode ser a da secretaria, que só abre as mensalidades
      const s = await api({ acao:'mensalidades', senha });
      if (s.ok && s.papel === 'secretaria'){
        ls.del('presenca_lista'); ls.set('presenca_senha', senha);
        mostrar('vSec'); return pintarMen($('menSec'), s);
      }
      ls.del('presenca_senha'); return telaLogin(s.erro === 'Ação inválida.' ? r.erro : s.erro || r.erro);
    }
    ls.set('presenca_senha', senha);
    guardar('presenca_lista', r);
    mostrar('vProf');
    ultimo = '';
    pintarProf(r);
    carregarProfsProf();
    carregarInicio();
    ciclarQr();
    clearInterval(tLista); tLista = setInterval(atualizarProf, 15000);
    manterTelaLigada();
  } catch(e){ telaLogin(e.message); }
}

export async function manterTelaLigada(){
  try { if (navigator.wakeLock) await navigator.wakeLock.request('screen'); } catch(e){}
}

export async function ciclarQr(){
  clearTimeout(tQr);
  // o código só é pedido ao servidor com a aba Aula aberta
  if ($('vProf').classList.contains('oculto') || $('abaAula').classList.contains('oculto')){ tQr = setTimeout(ciclarQr, 1000); return; }
  try {
    const r = await api({ acao:'token', senha });
    if (!r.ok) throw new Error(r.erro);
    const url = base + '?t=' + encodeURIComponent(r.token);
    if (!qr) qr = new QRCode($('qr'), { text: url, width: 600, height: 600, correctLevel: QRCode.CorrectLevel.M });
    else { qr.clear(); qr.makeCode(url); }
    if ($('msgProf').classList.contains('erro')) $('msgProf').className = 'msg';
    animarBarra(r.restante, r.janela);
    tQr = setTimeout(ciclarQr, r.restante * 1000 + 300);
  } catch(e){
    msg($('msgProf'), 'erro', e.message + ' Tentando de novo…');
    tQr = setTimeout(ciclarQr, 4000);
  }
}

export function animarBarra(restante, total){
  const b = $('barra');
  clearInterval(tBarra);
  let s = restante;
  const pinta = () => { b.style.width = Math.max(0, (s / total) * 100) + '%'; s--; };
  b.style.transition = 'none'; pinta();
  requestAnimationFrame(() => { b.style.transition = ''; });
  tBarra = setInterval(pinta, 1000);
}

export async function atualizarProf(){
  try { const r = await api({ acao:'lista', senha }); if (r.ok){ pintarProf(r); guardar('presenca_lista', r); } } catch(e){}
}

export function pintarProf(r){
  const json = JSON.stringify(r);
  if (json === ultimo) return;           // nada mudou: não redesenha
  ultimo = json;

  mesProf = r.mesNome || '';
  $('nPres').textContent = r.lista.length;
  $('nAlunos').textContent = r.totalAlunos;
  $('nRec').textContent = r.recusadas;
  const ul = $('lista'); ul.textContent = '';
  if (!r.lista.length){ const li = el('li'); li.appendChild(el('span', '', 'Ninguém ainda.')); ul.appendChild(li); }
  r.lista.slice().reverse().forEach(a => {
    const li = el('li');
    li.append(el('b', '', a.nome), el('span', '', a.hora + ' · ' + (typeof a.dist === 'number' || /^\d/.test(String(a.dist)) ? a.dist + ' m' : 'pelo professor')));
    ul.appendChild(li);
  });

  const rk = $('rankingProf'); rk.textContent = '';
  rk.appendChild(cardRanking(r, 100, x => abrirFicha((r.alunos || []).find(a => a.pin === x.pin) || { pin: x.pin, nome: x.nome })));
  pintarAlunos(r.alunos || []);
  pintarSumidos(r);
  pintarEvento();
  pintarInicio(r);

  $('txtLocal').textContent = r.localDefinido
    ? 'Local gravado. Alunos a até ' + r.raio + ' m dele conseguem registrar. Toque abaixo se quiser regravar.'
    : 'Local ainda não gravado: ninguém consegue registrar. Esteja na academia e toque no botão.';
}

export let alunosProfAtual = [];
export function pintarAlunos(lista){
  alunosProfAtual = lista;
  const box = $('alunosProf'); box.textContent = '';
  const aptos = lista.filter(a => a.p.apto).length;
  $('resumoAptos').textContent = aptos ? '· ' + plural(aptos, 'pronto', 'prontos') + ' para graduar' : '';
  if (!lista.length){ box.appendChild(el('p', '', 'Cadastre os alunos na aba Alunos da planilha.')); return; }
  // Ordem de graduação: faixa mais alta primeiro, depois maior grau, depois data da graduação
  const ORDEM = ['branca', 'cinza', 'amarela', 'laranja', 'verde', 'azul', 'roxa', 'marrom', 'preta', 'coral', 'vermelha'];
  const nivel = a => { const i = ORDEM.indexOf(norm(a.p.faixa).split(/\s+/)[0]); return i < 0 ? -1 : i; };
  // mesma faixa e mesmo grau: quem graduou primeiro vem antes (sem data vai para o fim)
  const data = a => a.desde || '9999-99-99';
  lista = lista.slice().sort((x, y) => (nivel(y) - nivel(x)) || ((y.p.grau || 0) - (x.p.grau || 0)) || data(x).localeCompare(data(y)) || x.nome.localeCompare(y.nome, 'pt-BR'));
  lista.forEach(a => {
    const p = a.p, d = el('div', 'al'), cab = el('div', 'cab');
    const nb = el('button', 'nomebt', a.nome + ' ›');
    nb.type = 'button'; nb.setAttribute('aria-label', 'Abrir ficha de ' + a.nome);
    nb.addEventListener('click', () => abrirFicha(a));
    cab.appendChild(nb);
    if (p.nomeProx){
      const b = el('button', p.apto ? '' : 'sec', 'Graduar');
      b.addEventListener('click', () => graduar(a));
      cab.appendChild(b);
    }
    d.appendChild(cab);
    const linha = el('div', 'quem');
    linha.append(desenhoFaixa(p.faixa, p.grau, 'mini'), el('div', 'sub', p.nomeAtual + (p.nomeProx ? ' → ' + p.nomeProx : '')));
    d.appendChild(linha);
    const f = a.ficha || {};
    const fic = [f.idade !== null && f.idade !== undefined ? plural(f.idade, 'ano', 'anos') : '', f.categoriaIdade,
                 f.categoriaPeso ? f.categoriaPeso + ' (' + String(f.peso).replace('.', ',') + ' kg)' : ''].filter(Boolean).join(' · ');
    if (fic) d.appendChild(el('div', 'sub', fic));
    d.appendChild(barraXp(p.pct, true));
    let info = p.treinosNec !== null ? p.treinos + ' / ' + p.treinosNec + ' treinos' : plural(p.treinos, 'treino', 'treinos');
    if (p.mesesNec !== null) info += ' · ' + p.meses + ' / ' + p.mesesNec + ' meses';
    if (p.apto) info += ' · pronto para graduar';
    else if (p.topo) info += ' · última graduação';
    else if (!p.encontrado) info += ' · graduação fora da tabela';
    d.appendChild(el('div', 'sub', info));
    box.appendChild(d);
  });
}

export async function carregarProfsProf(){
  const box = $('profsProf'); if (!box) return;
  try {
    const r = await api({ acao: 'professores', senha });
    if (!r.ok) return;
    box.textContent = '';
    if (!r.professores.length){ box.appendChild(el('p', '', 'Preencha a aba Professores da planilha.')); return; }
    r.professores.forEach(p => {
      const d = el('div', 'al'), cab = el('div', 'cab');
      const nb = el('button', 'nomebt', p.nome + ' ›'); nb.type = 'button';
      nb.addEventListener('click', () => abrirFichaProfessor(p));
      cab.appendChild(nb); d.appendChild(cab);
      const linha = el('div', 'quem'); linha.append(desenhoFaixa(p.faixa, p.grau, 'mini'), el('div', 'sub', p.funcao + ' · ' + (p.graduacao || '') + ' · ID ' + p.id));
      d.appendChild(linha); box.appendChild(d);
    });
  } catch(e){}
}

export function abrirFichaProfessor(p){
  fichaAberta = null;
  mostrar('vFichaProf'); window.scrollTo(0, 0);
  $('btnPresencaManual').classList.add('oculto'); $('btnLiberarCelular').classList.add('oculto');
  $('msgFichaProf').className = 'msg';
  const alvo = $('painelFichaProf'); alvo.textContent = '';
  setFotoAtual(p.foto || '');
  alvo.appendChild(cardFicha(p.nome, { nascimento: p.nascimento, idade: p.idade, categoriaIdade: p.categoriaIdade, sexo: p.sexo, peso: p.peso, categoriaPeso: p.categoriaPeso, faixaPeso: p.faixaPeso },
    { faixa: p.faixa, grau: p.grau }, { pin: p.id, senha, desde: p.desde }, { funcao: p.funcao }));
}

export let qrCartaz = null;
export async function abrirCartaz(novo){
  mostrar('vCartaz'); window.scrollTo(0, 0);
  const m = $('msgCartaz'); m.className = 'msg';
  try {
    const r = await api(novo ? { acao: 'qrFixo', senha, novo: '1' } : { acao: 'qrFixo', senha });
    if (!r.ok) throw new Error(r.erro === 'Ação inválida.' ? 'O servidor ainda precisa ser atualizado para gerar o QR impresso.' : r.erro);
    const url = base + '?t=' + encodeURIComponent(r.codigo);
    if (!qrCartaz) qrCartaz = new QRCode($('qrFixo'), { text: url, width: 800, height: 800, correctLevel: QRCode.CorrectLevel.M });
    else { qrCartaz.clear(); qrCartaz.makeCode(url); }
    const h = r.horario || {}, dias = { '1,2,3,4': 'segunda a quinta', '1,2,3,4,5': 'segunda a sexta' }[String(h.dias).replace(/\s/g, '')] || '';
    $('rodapeCartaz').textContent = 'Funciona só dentro da academia, no seu celular' + (dias && h.inicio && h.fim ? ', de ' + dias + ', das ' + h.inicio + ' às ' + h.fim + '.' : '.');
    if (novo) msg(m, 'ok', 'Código novo gerado. O QR antigo não funciona mais: imprima este.');
  } catch(e){ msg(m, 'erro', e.message); }
}
$('btnCartaz').addEventListener('click', () => abrirCartaz(false));
$('btnVoltarCartaz').addEventListener('click', () => { mostrar('vProf'); ultimo = ''; atualizarProf(); });
$('btnImprimir').addEventListener('click', () => { try { window.print(); } catch(e){} });
$('btnNovoQr').addEventListener('click', () => { if (confirm('Gerar um código novo? O QR Code impresso atual vai parar de funcionar.')) abrirCartaz(true); });

export let mesProf = '', fichaAberta = null;
export async function abrirFicha(a){
  fichaAberta = a;
  $('btnPresencaManual').classList.remove('oculto'); $('btnLiberarCelular').classList.remove('oculto');
  $('btnPresencaManual').disabled = false; $('btnPresencaManual').textContent = 'Marcar presença de hoje';
  $('btnLiberarCelular').disabled = false;
  mostrar('vFichaProf'); window.scrollTo(0, 0);
  const alvo = $('painelFichaProf'), m = $('msgFichaProf');
  m.className = 'msg'; alvo.textContent = '';
  const chave = 'presenca_fx_' + a.pin;
  const pinta = r => {
    alvo.textContent = '';
    setFotoAtual(r.foto || '');
    alvo.append(cardFicha(r.nome, r.ficha, r.progresso, { pin: a.pin, senha, desde: r.desde }), cardProgresso(r, true));
  };
  const salva = guardado(chave);
  if (salva) pinta(salva);   // abre na hora com o que ficou guardado; atualiza logo abaixo
  else alvo.appendChild(el('p', '', 'Carregando a ficha de ' + a.nome + '…'));
  let r = null;
  try { r = await api({ acao: 'fichaProf', senha, pin: a.pin }); } catch(e){ r = null; }
  if (fichaAberta !== a) return;   // o professor já abriu outra ficha
  if (r && r.ok){
    if (!salva || JSON.stringify(salva) !== JSON.stringify(r)) { guardarFicha(chave, r); pinta(r); }
  } else if (salva) {
    if (r && r.erro && r.erro !== 'Ação inválida.') msg(m, 'erro', r.erro);
  } else {
    alvo.textContent = '';
    // servidor antigo ou sem conexão: mostra o que veio na lista (sem foto)
    setFotoAtual('');
    alvo.append(cardFicha(a.nome, a.ficha || {}, a.p, { pin: a.pin, senha, desde: a.desde }),
                cardProgresso({ progresso: a.p, rankingMes: [], mesNome: mesProf }, true));
    if (r && r.erro && r.erro !== 'Ação inválida.') msg(m, 'erro', r.erro);
  }
}

export async function graduar(a){
  const p = a.p;
  const aviso = p.apto ? '' : '\n\nAtenção: ainda não cumpriu os requisitos.';
  if (!confirm('Graduar ' + a.nome + ' para ' + p.nomeProx + '?' + aviso)) return;
  const m = $('msgAlunos');
  try {
    const r = await api({ acao:'graduar', senha, pin: a.pin });
    if (!r.ok) throw new Error(r.erro);
    msg(m, 'ok', r.nome + ' agora é ' + r.nova + '. Oss!');
    ultimo = '';
    atualizarProf();
  } catch(e){ msg(m, 'erro', e.message); }
}

$('btnPresencaManual').addEventListener('click', async () => {
  const a = fichaAberta; if (!a) return;
  if (!confirm('Marcar presença de hoje para ' + a.nome + '?')) return;
  const b = $('btnPresencaManual'), m = $('msgFichaProf'); b.disabled = true;
  try {
    const r = await api({ acao:'presencaManual', senha, pin: a.pin });
    if (!r.ok) throw new Error(r.erro === 'Ação inválida.' ? 'Atualize o Code.gs no Apps Script para usar este botão.' : r.erro);
    msg(m, 'ok', r.repetido ? a.nome + ' já tinha presença hoje, às ' + r.hora + '.' : 'Presença de ' + a.nome + ' marcada às ' + r.hora + '.');
    b.textContent = 'Presença marcada'; ultimo = '';
    return;
  } catch(e){ msg(m, 'erro', e.message); }
  b.disabled = false;
});
$('btnLiberarCelular').addEventListener('click', async () => {
  const a = fichaAberta; if (!a) return;
  if (!confirm('Liberar o celular de ' + a.nome + '? O próximo celular em que ele marcar presença fica ligado ao código dele.')) return;
  const b = $('btnLiberarCelular'), m = $('msgFichaProf'); b.disabled = true;
  try {
    const r = await api({ acao:'liberarCelular', senha, pin: a.pin });
    if (!r.ok) throw new Error(r.erro === 'Ação inválida.' ? 'Atualize o Code.gs no Apps Script para usar este botão.' : r.erro);
    msg(m, 'ok', r.tinha ? 'Celular de ' + r.nome + ' liberado. Na próxima presença, o celular novo fica ligado.' : r.nome + ' ainda não tinha celular ligado.');
  } catch(e){ msg(m, 'erro', e.message); }
  b.disabled = false;
});
$('btnVoltarProf').addEventListener('click', () => { mostrar('vProf'); ultimo = ''; atualizarProf(); carregarProfsProf(); });
$('btnEntrar').addEventListener('click', () => { senha = $('senha').value; entrar(); });
$('senha').addEventListener('keydown', e => { if (e.key === 'Enter'){ senha = $('senha').value; entrar(); } });
$('btnSair').addEventListener('click', () => { ls.del('presenca_senha'); ls.del('presenca_lista'); senha = ''; clearTimeout(tQr); clearInterval(tLista); location.hash = ''; location.reload(); });
$('btnLocal').addEventListener('click', async () => {
  const b = $('btnLocal'); b.disabled = true; b.textContent = 'Lendo GPS…';
  try {
    const pos = await posicao();
    const r = await api({ acao:'local', senha, lat: pos.coords.latitude, lng: pos.coords.longitude, prec: pos.coords.accuracy });
    if (!r.ok) throw new Error(r.erro);
    msg($('msgProf'), 'ok', 'Local da aula gravado (precisão ±' + r.prec + ' m).');
    ultimo = ''; atualizarProf();
  } catch(e){ msg($('msgProf'), 'erro', e.message); }
  b.disabled = false; b.textContent = 'Usar minha localização atual como local da aula';
});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && !$('vProf').classList.contains('oculto')){ ciclarQr(); manterTelaLigada(); }
});
