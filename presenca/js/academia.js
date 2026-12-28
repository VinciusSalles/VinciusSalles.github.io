// Ferramentas do professor: sentindo falta, aniversários, evento de graduação, mural, campeonatos e cards de menores
import { $, api, bot, campo, dataBr, el, guardado, guardar, msg, plural } from './base.js?v=202612282101';
import { infoCamp, linhaResultado } from './evolucao.js?v=202612282101';
import { abrirFicha, alunosProfAtual, senha } from './professor.js?v=202612282101';

/* ---------------- FERRAMENTAS DO PROFESSOR ---------------- */
export function pintarSumidos(r){
  const s = r.sumidos || [], n = r.aniversarios || [], bs = $('sumidos'), bn = $('niver');
  $('qSum').textContent = s.length ? '· ' + s.length : ''; $('qNiv').textContent = n.length ? '· ' + n.length : '';
  $('qRes').textContent = r.resPend ? '· ' + r.resPend + ' para confirmar' : '';
  bs.textContent = ''; bn.textContent = '';
  if (!s.length) bs.appendChild(el('p', '', 'Ninguém sumido. Oss!'));
  s.forEach(x => {
    const d = el('div', 'it');
    d.append(bot('nomebt', x.nome + ' ›', () => abrirFicha(alunosProfAtual.find(a => a.pin === x.pin) || x)), el('div', 'sub', x.dias + ' dias sem treinar, ' + plural(x.aulas, 'aula perdida', 'aulas perdidas')));
    if ('zap' in x) d.appendChild(linhaZap(x));   // só vem do servidor no acesso do desenvolvedor
    bs.appendChild(d);
  });
  if (!n.length) bn.appendChild(el('p', '', 'Nenhum aniversário neste mês.'));
  n.forEach(x => { const d = el('div', 'it'), c = el('div', 'cab'); c.append(el('b', '', x.nome), el('span', x.hoje ? 'lugar Ouro' : 'sub', x.hoje ? 'É hoje!' : 'dia ' + x.dia)); d.appendChild(c); bn.appendChild(d); });
}
// Abre a conversa com a mensagem pronta; quem envia é a pessoa, no próprio WhatsApp
export function linhaZap(x){
  if (!x.zap) return el('div', 'sub', 'Sem WhatsApp com DDD na planilha');
  const nome = x.nome.split(' ')[0], a = el('a', 'zap', 'Chamar no WhatsApp');
  const texto = x.menor
    ? 'Oi! Aqui é da equipe de jiu-jitsu. Sentimos falta de ' + nome + ' nos treinos. Está tudo bem? Esperamos vocês no tatame. Oss!'
    : 'Oi, ' + nome + '! Aqui é da equipe de jiu-jitsu. Sentimos sua falta nos treinos. Está tudo bem? Esperamos você no tatame. Oss!';
  a.href = 'https://wa.me/' + x.zap + '?text=' + encodeURIComponent(texto);
  a.target = '_blank'; a.rel = 'noopener noreferrer';
  a.setAttribute('aria-label', 'Chamar ' + x.nome + ' no WhatsApp');
  return a;
}
// Prontos já vêm marcados; o que o professor muda fica guardado neste aparelho
export function pintarEvento(){
  const box = $('evento'), escolha = guardado('presenca_evento') || {}, lista = alunosProfAtual.filter(a => a.p.nomeProx);
  // a escolha vale para aquela graduação: depois de graduar, começa de novo
  const chave = a => a.pin + '|' + a.p.nomeProx, vai = a => chave(a) in escolha ? escolha[chave(a)] : !!a.p.apto;
  box.textContent = '';
  if (!lista.length){ box.appendChild(el('p', '', 'Nenhum aluno com próxima graduação na tabela.')); return; }
  const res = el('div', 'card'), ls = el('div');
  const resumo = () => {
    const sel = lista.filter(vai), fx = {}; let graus = 0;
    sel.forEach(a => { const m = a.p.nomeProx.match(/^Faixa (.+)$/); if (m) fx[m[1]] = (fx[m[1]] || 0) + 1; else graus++; });
    const compra = Object.keys(fx).map(f => plural(fx[f], 'faixa', 'faixas') + ' ' + f.toLowerCase() + (fx[f] > 1 ? 's' : '')).concat(graus ? [plural(graus, 'grau', 'graus') + ' (fita branca)'] : []);
    $('qEve').textContent = sel.length ? '· ' + sel.length : '';
    res.textContent = '';
    res.append(el('h3', '', sel.length ? plural(sel.length, 'aluno vai', 'alunos vão') + ' graduar' : 'Ninguém marcado'));
    if (!sel.length) return;
    res.appendChild(el('p', '', 'Para comprar: ' + compra.join(', ') + '.'));
    const b = bot('sec', 'Copiar lista', async () => {
      const t = 'Evento de graduação\n\n' + sel.map(a => a.nome + ': ' + a.p.nomeAtual + ' → ' + a.p.nomeProx).join('\n') + '\n\nPara comprar: ' + compra.join(', ');
      try { await navigator.clipboard.writeText(t); b.textContent = 'Lista copiada'; } catch(e){ b.textContent = 'Não consegui copiar'; }
    });
    b.style.marginTop = '0'; res.appendChild(b);
  };
  lista.slice().sort((x, y) => (Number(y.p.apto) - Number(x.p.apto)) || y.p.pct - x.p.pct || x.nome.localeCompare(y.nome, 'pt-BR')).forEach(a => {
    const l = el('label', 'ckl'), i = el('input'), t = el('span', '', a.nome); i.type = 'checkbox'; i.checked = vai(a);
    t.appendChild(el('small', '', a.p.nomeAtual + ' → ' + a.p.nomeProx + (a.p.apto ? ', pronto' : ', ' + Math.floor(a.p.pct * 100) + '% da barra')));
    i.addEventListener('change', () => { escolha[chave(a)] = i.checked; guardar('presenca_evento', escolha); resumo(); });
    l.append(i, t); ls.appendChild(l);
  });
  resumo(); box.append(res, ls);
}
export async function equipe(caixa, dados){
  const bs = caixa.querySelectorAll('button,input'); bs.forEach(b => b.disabled = true);
  try {
    const r = await api(Object.assign({ senha }, dados));
    if (!r.ok) throw new Error(r.erro === 'Ação inválida.' ? 'Esta parte ainda não está disponível no servidor.' : r.erro);
    pintarEquipe(r);
  } catch(e){
    bs.forEach(b => b.disabled = false);
    let m = caixa.querySelector(':scope > .msg'); if (!m){ m = el('div', 'msg'); caixa.prepend(m); }
    msg(m, 'erro', e.message);
  }
}
export function pintarEquipe(r){
  const mu = $('mural'), ca = $('camps'), me = $('menores');
  mu.textContent = ''; ca.textContent = ''; me.textContent = '';
  r.avisos.forEach(v => {
    const d = el('div', 'it'), b = el('div', 'bts');
    b.appendChild(bot('sec', 'Remover', () => { if (confirm('Remover este aviso?')) equipe(mu, { acao:'aviso', remover: v.id }); }));
    d.append(el('b', '', v.texto), el('div', 'sub', v.ate ? 'Aparece até ' + dataBr(v.ate) : 'Sem data para sair'), b); mu.appendChild(d);
  });
  const f = el('form', 'fm card'); f.noValidate = true;
  f.append(campo('Novo aviso', 'textarea', 'texto', { maxLength: 300, placeholder: 'Ex.: não haverá aula na segunda-feira.' }), campo('Mostrar até (opcional)', 'date', 'ate', { min: r.hoje }), el('button', '', 'Colocar no mural'));
  f.addEventListener('submit', e => { e.preventDefault(); equipe(mu, { acao:'aviso', texto: f.texto.value, ate: f.ate.value }); });
  mu.appendChild(f);

  $('qRes').textContent = r.resultados.length ? '· ' + r.resultados.length + ' para confirmar' : '';
  if (r.resultados.length) ca.appendChild(el('h3', '', 'Resultados para confirmar'));
  r.resultados.forEach(v => {
    const d = linhaResultado(Object.assign({}, v, { sit: '' })), b = el('div', 'bts');
    d.prepend(el('div', 'sub', v.nome));
    b.append(bot('', 'Confirmar', () => equipe(ca, { acao:'resultadoSituacao', id: v.id, confirmar: '1' })), bot('sec', 'Recusar', () => { if (confirm('Recusar este resultado? Ele sai da ficha do aluno.')) equipe(ca, { acao:'resultadoSituacao', id: v.id, confirmar: '0' }); }));
    d.appendChild(b); ca.appendChild(d);
  });
  ca.appendChild(el('h3', '', 'Próximos campeonatos'));
  if (!r.camps.length) ca.appendChild(el('p', '', 'Nenhum campeonato cadastrado.'));
  r.camps.forEach(k => {
    const d = infoCamp(k), b = el('div', 'bts');
    d.appendChild(el('div', 'sub', k.quem.length ? 'Interessados: ' + k.quem.join(', ') : 'Ninguém demonstrou interesse ainda.'));
    b.appendChild(bot('sec', 'Remover', () => { if (confirm('Remover ' + k.nome + '?')) equipe(ca, { acao:'campeonato', remover: k.id }); }));
    d.appendChild(b); ca.appendChild(d);
  });
  const g = el('form', 'fm card'); g.noValidate = true;
  g.append(campo('Novo campeonato', 'text', 'camp', { maxLength: 80 }), campo('Data', 'date', 'data', { min: r.hoje }), campo('Local (opcional)', 'text', 'local', { maxLength: 80 }), campo('Inscrição até (opcional)', 'date', 'inscricao', { min: r.hoje }), campo('Link (opcional)', 'url', 'link', { placeholder: 'https://', maxLength: 300 }), el('button', '', 'Adicionar campeonato'));
  g.addEventListener('submit', e => { e.preventDefault(); equipe(ca, { acao:'campeonato', nome: g.camp.value, data: g.data.value, local: g.local.value, inscricao: g.inscricao.value, link: g.link.value }); });
  ca.appendChild(g);

  if (!r.menores.length) me.appendChild(el('p', '', 'Nenhum aluno menor de idade ou sem data de nascimento.'));
  r.menores.forEach(v => {
    const l = el('label', 'ckl'), i = el('input'), t = el('span', '', v.nome); i.type = 'checkbox'; i.checked = v.ok;
    if (v.semData) t.appendChild(el('small', '', 'Sem data de nascimento na planilha'));
    i.addEventListener('change', () => equipe(me, { acao:'cardMenor', id: v.id, liberar: i.checked ? '1' : '0' }));
    l.append(i, t); me.appendChild(l);
  });
}
[['detMur', 'mural'], ['detCam', 'camps'], ['detCard', 'menores']].forEach(([d, c]) => $(d).addEventListener('toggle', () => { if ($(d).open){ if (!$(c).childElementCount) $(c).textContent = 'Carregando…'; equipe($(c), { acao:'equipe' }); } }));
