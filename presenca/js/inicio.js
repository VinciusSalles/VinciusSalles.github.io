// Tela inicial: "Minha ficha" pelo código e lista de professores
import { $, aparelho, api, el, guardado, guardar, ls, mostrar, msg, plural } from './base.js?v=202612282101';
import { cardFicha, desenhoFaixa, fotoSoLeitura, painelAluno, setFotoAtual } from './ficha.js?v=202612282101';

/* ---------------- INÍCIO / MEU PROGRESSO ---------------- */
export async function verProgresso(){
  const pin = $('pinInicio').value.trim(), m = $('msgInicio');
  if (!pin){ msg(m, 'erro', 'Digite o seu código.'); return; }
  const b = $('btnProgresso'); b.disabled = true; b.textContent = 'Atualizando…';
  const ant = guardado('presenca_ficha');
  if (ant && ant.pin === pin && !$('painelInicio').childElementCount) painelAluno($('painelInicio'), ant.r);
  try {
    const r = await api({ acao:'progresso', pin: pin, aparelho: aparelho() });
    if (!r.ok) throw new Error(r.erro || 'Não foi possível carregar.');
    ls.set('presenca_pin', pin);
    guardar('presenca_ficha', { pin: pin, r: r });
    m.className = 'msg';
    painelAluno($('painelInicio'), r);
  } catch(e){
    $('painelInicio').textContent = '';
    msg(m, 'erro', e.message || 'Sem conexão. Tente de novo.');
  }
  b.disabled = false; b.textContent = 'Atualizar minha ficha';
}

export async function carregarProfessores(){
  const pinta = lista => {
    const box = $('listaProfessores'); box.textContent = '';
    $('secProfessores').classList.toggle('oculto', !lista || !lista.length);
    if (!lista || !lista.length) return;
    const c = el('div', 'card');
    lista.forEach(p => {
      const d = el('div', 'prof'), info = el('div', 'info');
      d.setAttribute('role', 'button'); d.tabIndex = 0; d.style.cursor = 'pointer';
      const abrir = () => {
        const ja = d.nextElementSibling && d.nextElementSibling.classList.contains('fichaProfPub');
        c.querySelectorAll('.fichaProfPub').forEach(x => x.remove());
        if (ja) return;
        setFotoAtual(p.foto || '');
        const fk = cardFicha(p.nome, { idade: p.idade, categoriaIdade: p.categoriaIdade, sexo: p.sexo, categoriaPeso: p.categoriaPeso }, { faixa: p.faixa, grau: p.grau }, null, { soLeitura: true, funcao: p.funcao });
        fk.classList.add('fichaProfPub'); fk.style.margin = '6px 0 14px';
        d.after(fk);
      };
      d.addEventListener('click', abrir);
      d.addEventListener('keydown', e => { if (e.key === 'Enter') abrir(); });
      info.appendChild(el('div', 'nm', p.nome + ' ›'));
      info.appendChild(el('div', 'sub', p.funcao + (p.graduacao ? ' · ' + p.graduacao : '')));
      const cat = [p.idade !== null && p.idade !== undefined ? plural(p.idade, 'ano', 'anos') : '', p.categoriaIdade, p.categoriaPeso].filter(Boolean).join(' · ');
      if (cat) info.appendChild(el('div', 'sub', cat));
      const mini = fotoSoLeitura(p.foto, p.nome); mini.firstChild.style.width = '56px'; mini.firstChild.style.fontSize = '16px'; mini.style.flex = '0 0 56px';
      d.append(mini, info);
      info.appendChild(desenhoFaixa(p.faixa, p.grau, 'mini'));
      c.appendChild(d);
    });
    box.appendChild(c);
  };
  pinta(guardado('presenca_professores'));
  try { const r = await api({ acao: 'professores' }); if (r.ok){ pinta(r.professores); guardar('presenca_professores', r.professores); } } catch(e){}
}

export function telaInicio(){
  carregarProfessores();
  mostrar('vInicio');
  const salvo = ls.get('presenca_pin');
  if (salvo && !$('painelInicio').childElementCount){ $('pinInicio').value = salvo; verProgresso(); }
}

// Ao digitar o código, a ficha aparece sozinha (sem precisar marcar presença)
export function aoDigitar(campo, acao){
  let t = null;
  campo.addEventListener('input', () => { clearTimeout(t); if (campo.value.trim().length >= 4) t = setTimeout(acao, 700); });
}
aoDigitar($('pinInicio'), verProgresso);
$('btnProgresso').addEventListener('click', verProgresso);
$('pinInicio').addEventListener('keydown', e => { if (e.key === 'Enter') verProgresso(); });
