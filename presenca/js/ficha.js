// Ficha do atleta: desenho da faixa, barra do graduômetro, ranking, foto 3x4 e painel do aluno
import { aparelho, api, apiPost, el, guardado, guardarFicha, ls, plural } from './base.js?v=202612272259';
import { cardCamps, cardCurriculo, cardRitmo, linhaResultado } from './evolucao.js?v=202612272259';
import { faixaCard } from './card.js?v=202612272259';

/* ---------------- FAIXA, XP E RANKING ---------------- */
export const CORES = { branca:'#f2f0ea', cinza:'#8b8f95', amarela:'#f2c418', laranja:'#f07f1d', verde:'#2e8b3e',
                azul:'#1f56b8', roxa:'#6a2c9e', marrom:'#6b3f1f', preta:'#151515', coral:'#d2452f', vermelha:'#c21f1f' };
export const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/^faixa\s+/, '').trim();
export const corFaixa = f => CORES[norm(f).split(/\s+/)[0]] || '#777';
export let abaRanking = 'mes';

export function desenhoFaixa(faixa, grau, tam){
  const f = el('div', 'faixa-g' + (tam ? ' ' + tam : ''));
  f.style.setProperty('--cor', corFaixa(faixa));
  f.setAttribute('role', 'img');
  f.setAttribute('aria-label', 'Faixa ' + (faixa || '') + (grau > 0 ? ' com ' + plural(grau, 'grau', 'graus') : ''));
  const p = el('div', 'pont' + (norm(faixa).indexOf('preta') === 0 ? ' vermelha' : ''));
  for (let i = 0; i < Math.min(Math.max(grau || 0, 0), 6); i++) p.appendChild(el('i'));
  f.appendChild(p);
  return f;
}

export function barraXp(pct, mini){
  const b = el('div', 'xp' + (mini ? ' mini' : '')), i = el('i');
  b.setAttribute('role', 'progressbar');
  b.setAttribute('aria-valuemin', '0'); b.setAttribute('aria-valuemax', '100');
  b.setAttribute('aria-valuenow', String(Math.round(pct * 100)));
  b.appendChild(i);
  // a cor fica fixa na barra (vermelho → amarelo → verde) e a parte que falta é coberta
  requestAnimationFrame(() => requestAnimationFrame(() => { i.style.width = (100 - Math.round(pct * 100)) + '%'; }));
  return b;
}

export function notas(p){
  if (!p.encontrado) return [['Sua graduação não está na tabela do professor. Avise ele.', '']];
  if (p.topo) return [['Você está na última graduação da tabela. Oss!', 'apto']];
  if (p.apto) return [['Requisitos cumpridos para ' + p.nomeProx + '! Agora é com o professor.', 'apto']];
  if (!p.temReq) return [['O professor ainda não definiu o requisito para ' + p.nomeProx + '.', '']];
  const n = [];
  if (p.treinosNec !== null) n.push([p.faltamTreinos > 0 ? 'Faltam ' + plural(p.faltamTreinos, 'treino', 'treinos') + ' para ' + p.nomeProx + '.' : 'Treinos completos para ' + p.nomeProx + '.', '']);
  if (p.mesesNec !== null) n.push(['Tempo desde a última graduação: ' + p.meses + ' de ' + plural(p.mesesNec, 'mês', 'meses') + '.', '']);
  return n;
}

export function cardProgresso(r, prof){
  const p = r.progresso, c = el('div', 'card');
  c.appendChild(el('p', 'rot', prof ? 'Graduômetro' : 'Sua graduação'));
  c.appendChild(el('div', 'grad', p.nomeAtual));
  c.appendChild(desenhoFaixa(p.faixa, p.grau));
  c.appendChild(el('p', 'rot', textoGrad(p.faixa, p.grau)).cloneNode(true)).style.marginTop = '8px';
  c.appendChild(barraXp(p.pct));
  // O aluno vê só a barra; XP, treinos que faltam e tempo ficam só para o professor
  if (prof) {
    const l = el('div', 'lin');
    l.appendChild(el('b', '', (p.xpNec !== null && !p.topo) ? p.xp + ' / ' + p.xpNec + ' XP' : p.xp + ' XP'));
    l.appendChild(el('span', '', p.topo ? 'Graduação máxima' : (p.nomeProx ? 'Próxima: ' + p.nomeProx : '')));
    c.appendChild(l);
    notas(p).forEach(([t, k]) => c.appendChild(el('p', 'nota ' + k, t)));
  } else if (!p.encontrado) c.appendChild(el('p', 'nota', notas(p)[0][0]));
  const eu = (r.rankingMes || []).find(x => x.eu);
  if (prof) c.appendChild(el('p', 'nota', eu
    ? eu.pos + 'º lugar no ranking de ' + r.mesNome + ', com ' + plural(eu.treinos, 'treino', 'treinos') + '.'
    : 'Ainda não treinou em ' + r.mesNome + '.'));
  else c.appendChild(el('p', 'nota', eu
    ? 'Você está em ' + eu.pos + 'º lugar no ranking de ' + r.mesNome + ', com ' + plural(eu.treinos, 'treino', 'treinos') + '.'
    : 'Treine este mês para entrar no ranking de ' + r.mesNome + '.'));
  return c;
}

export function linhaRanking(x, aoAbrir){
  const d = el('div', 'rk' + (x.eu ? ' eu' : ''));
  d.appendChild(el('span', 'pos' + (x.pos <= 3 ? ' p' + x.pos : ''), String(x.pos)));
  const dot = el('span', 'dot');
  dot.style.setProperty('--cor', corFaixa(x.faixa));
  dot.title = 'Faixa ' + (x.faixa || '');
  d.append(dot, el('span', 'n', x.eu ? x.nome + ' (você)' : x.nome), el('span', 'q', plural(x.treinos, 'treino', 'treinos')));
  if (aoAbrir && (x.id || x.pin)) {
    d.classList.add('clic'); d.setAttribute('role', 'button'); d.tabIndex = 0;
    d.setAttribute('aria-label', 'Ver a ficha de ' + x.nome);
    d.addEventListener('click', () => aoAbrir(x, d));
    d.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); aoAbrir(x, d); } });
  }
  return d;
}

// Aluno tocou num nome do ranking: abre a ficha pública do colega logo abaixo (toque de novo fecha)
export async function fichaNoRanking(x, linha){
  const aberta = linha.nextElementSibling && linha.nextElementSibling.classList.contains('fichaRk');
  linha.parentNode.querySelectorAll('.fichaRk').forEach(e => e.remove());
  if (aberta) return;
  const box = el('div', 'fichaRk');
  linha.after(box);
  const chave = 'presenca_fp_' + x.id;
  const pinta = r => {
    box.textContent = '';
    fotoAtual = r.foto || '';
    const c = cardFicha(r.nome, r.ficha, r.progresso, null, { soLeitura: true });
    if (r.progresso.encontrado) c.appendChild(barraXp(r.progresso.pct));
    if (r.resultados && r.resultados.length){ const d = el('div', 'sep'); d.appendChild(el('h3', '', 'Campeonatos')); r.resultados.forEach(v => d.appendChild(linhaResultado(v))); c.appendChild(d); }
    box.appendChild(c);
  };
  const salva = guardado(chave);
  if (salva) pinta(salva);   // abre na hora com o que ficou guardado
  else box.appendChild(el('p', 'nota', 'Carregando a ficha de ' + x.nome + '…'));
  try {
    const r = await api({ acao: 'fichaPublica', id: x.id });
    if (!r.ok) throw new Error(r.erro === 'Ação inválida.' ? 'Ficha indisponível no momento.' : r.erro);
    delete r.ok;
    if (!salva || JSON.stringify(salva) !== JSON.stringify(r)) { guardarFicha(chave, r); if (box.isConnected) pinta(r); }
  } catch(e){ if (!salva && box.isConnected){ box.textContent = ''; box.appendChild(el('p', 'nota', e.message || 'Não consegui abrir a ficha.')); } }
}

export function cardRanking(r, limite, aoAbrir){
  const c = el('div', 'card'), tabs = el('div', 'tabs'), corpo = el('div');
  const bMes = el('button', '', 'Mês de ' + r.mesNome), bGer = el('button', '', 'Geral');
  tabs.append(bMes, bGer);
  c.append(tabs, corpo);
  const pintar = () => {
    bMes.classList.toggle('on', abaRanking === 'mes');
    bGer.classList.toggle('on', abaRanking === 'geral');
    corpo.textContent = '';
    const lista = (abaRanking === 'mes' ? r.rankingMes : r.rankingGeral) || [];
    if (!lista.length){ corpo.appendChild(el('p', '', abaRanking === 'mes' ? 'Ninguém treinou ainda neste mês.' : 'Nenhum treino registrado ainda.')); return; }
    let mostrar = lista.slice(0, limite);
    const eu = lista.find(x => x.eu);
    if (eu && mostrar.indexOf(eu) < 0) mostrar = mostrar.concat([eu]);
    mostrar.forEach(x => corpo.appendChild(linhaRanking(x, aoAbrir)));
  };
  bMes.addEventListener('click', () => { abaRanking = 'mes'; pintar(); });
  bGer.addEventListener('click', () => { abaRanking = 'geral'; pintar(); });
  pintar();
  return c;
}

export const textoGrad = (faixa, grau) => 'Faixa ' + (faixa || '—') + ' · ' + (grau > 0 ? plural(grau, 'grau', 'graus') : 'sem graus');

export let fotoAtual = '';
export function setFotoAtual(v){ fotoAtual = v; }   // inicio.js e professor.js trocam a foto mostrada por aqui

// Espaço da foto 3x4: toca, escolhe/tira a foto, o site corta em 3x4, diminui e envia
export function fotoSoLeitura(foto, nome){
  const d = el('div', 'foto' + (foto ? ' tem' : ''), foto ? '' : (nome || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0]).join('').toUpperCase());
  d.setAttribute('role', 'img'); d.setAttribute('aria-label', 'Foto de ' + (nome || ''));
  if (foto) d.style.backgroundImage = 'url("' + foto + '")';
  else { d.style.fontSize = '28px'; d.style.fontWeight = '900'; d.style.cursor = 'default'; }
  const w = el('div'); w.appendChild(d); return w;
}

export function campoFoto(foto, alvo){
  const b = el('button', 'foto' + (foto ? ' tem' : ''), foto ? 'Trocar foto' : 'Adicionar foto 3x4');
  b.type = 'button';
  b.setAttribute('aria-label', foto ? 'Trocar foto 3x4' : 'Adicionar foto 3x4');
  if (foto) b.style.backgroundImage = 'url("' + foto + '")';
  const inp = el('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.hidden = true;
  b.addEventListener('click', () => inp.click());
  inp.addEventListener('change', async () => {
    const arq = inp.files && inp.files[0];
    if (!arq) return;
    const antes = b.textContent; b.textContent = 'Enviando…'; b.classList.remove('tem');
    try {
      const dados = await foto3x4(arq);
      const r = await apiPost(alvo ? { acao: 'foto', pin: alvo.pin, senha: alvo.senha, foto: dados }
                                   : { acao: 'foto', pin: ls.get('presenca_pin') || '', aparelho: aparelho(), foto: dados });
      if (!r.ok) throw new Error(r.erro);
      fotoAtual = dados;
      b.style.backgroundImage = 'url("' + dados + '")'; b.classList.add('tem'); b.textContent = 'Trocar foto';
    } catch(e){
      b.textContent = antes; if (fotoAtual) b.classList.add('tem');
      const m = el('p', 'nota', e.message || 'Não foi possível enviar a foto.'); m.style.color = '#ff7b7b';
      b.closest('.card').appendChild(m);
    }
    inp.value = '';
  });
  const w = el('div'); w.append(b, inp);
  return w;
}

export function foto3x4(arq){
  return new Promise((ok, falha) => {
    const img = new Image(), url = URL.createObjectURL(arq);
    img.onload = () => {
      const W = 240, H = 320, alvo = W / H;
      let sw = img.naturalWidth, sh = img.naturalHeight, sx = 0, sy = 0;
      if (sw / sh > alvo){ const n = sh * alvo; sx = (sw - n) / 2; sw = n; } else { const n = sw / alvo; sy = (sh - n) / 4; sh = n; }
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      cv.getContext('2d').drawImage(img, sx, sy, sw, sh, 0, 0, W, H);
      URL.revokeObjectURL(url);
      let q = 0.82, d = cv.toDataURL('image/jpeg', q);
      while (d.length > 45000 && q > 0.3){ q -= 0.1; d = cv.toDataURL('image/jpeg', q); }
      ok(d);
    };
    img.onerror = () => { URL.revokeObjectURL(url); falha(new Error('Não consegui abrir essa imagem.')); };
    img.src = url;
  });
}

export function cardFicha(nome, f, p, alvo, opc){
  opc = opc || {};
  const c = el('div', 'card');
  const cab = el('div', 'fcab'), lado = el('div');
  cab.append(opc.soLeitura ? fotoSoLeitura(fotoAtual, nome) : campoFoto(fotoAtual, alvo), lado);
  lado.appendChild(el('p', 'rot', opc.funcao ? opc.funcao : 'Ficha do atleta'));
  lado.appendChild(el('div', 'grad', nome));
  if (p){
    lado.appendChild(desenhoFaixa(p.faixa, p.grau, 'media'));
    lado.appendChild(el('p', 'nota', textoGrad(p.faixa, p.grau)));
  }
  c.appendChild(cab);
  const g = el('div', 'ficha');
  const item = (rot, val, extra) => {
    const d = el('div'); d.append(el('span', '', rot), el('b', '', val || '—'));
    if (extra) d.appendChild(el('small', '', extra));
    g.appendChild(d);
  };
  if (!opc.soLeitura) item('Nascimento', f.nascimento);
  item('Idade', f.idade !== null ? plural(f.idade, 'ano', 'anos') : '');
  item('Categoria de idade', f.categoriaIdade, 'IBJJF');
  item('Sexo', f.sexo);
  if (!opc.soLeitura) item('Peso com kimono', f.peso ? String(f.peso).replace('.', ',') + ' kg' : '');
  item('Categoria de peso', f.categoriaPeso, f.faixaPeso || f.avisoPeso);
  if (alvo && opc.funcao){
    if (alvo.desde) item('Última graduação', alvo.desde.split('-').reverse().join('/'));
  } else if (alvo){
    item('Código do aluno', alvo.pin);
    item('Última graduação', alvo.desde ? alvo.desde.split('-').reverse().join('/') : '');
  }
  c.appendChild(g);
  if (!opc.funcao && !opc.soLeitura && (!f.nascimento || !f.peso || !f.sexo)) c.appendChild(el('p', 'nota', alvo
    ? 'Faltam dados: complete na aba Alunos da planilha.'
    : 'Falta algum dado? Avise o professor para atualizar sua ficha.'));
  return c;
}

export function painelAluno(alvo, r){
  alvo.textContent = '';
  if (!r || !r.progresso) return;
  const x = r.extra;
  if (x && x.avisos.length){ const c = el('div', 'card mural'); c.appendChild(el('h3', '', 'Avisos da academia')); x.avisos.forEach(t => c.appendChild(el('p', '', t))); alvo.appendChild(c); }
  if (x) x.cards.forEach(k => alvo.appendChild(faixaCard(k, r.nome)));
  alvo.appendChild(cardProgresso(r));
  if (x) alvo.appendChild(cardRitmo(alvo, x));
  if (r.ficha){ fotoAtual = r.foto || ''; alvo.appendChild(cardFicha(r.nome, r.ficha, r.progresso)); }
  if (x){ alvo.appendChild(cardCurriculo(alvo, x)); if (x.camps.length) alvo.appendChild(cardCamps(alvo, x)); }
  alvo.appendChild(el('h2', '', 'Ranking de presença'));
  alvo.appendChild(cardRanking(r, 10, fichaNoRanking));
}
