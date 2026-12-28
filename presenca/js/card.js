// Card para Instagram: desenha a imagem no próprio celular, para o aluno compartilhar ou baixar
import { $, bot, dataBr, el, guardado, guardar, msg } from './base.js?v=202612272257';
import { corFaixa, norm } from './ficha.js?v=202612272257';

/* ---------------- CARD PARA INSTAGRAM ---------------- */
export function faixaCard(k, nome){
  const visto = guardado('presenca_cards') || [], c = el('div', 'card novo'), t = el('div');
  const que = k.tipo === 'grad' ? 'Sua graduação' : k.tipo === 'meta' ? 'Meta de ' + k.mes + ' batida' : k.n + ' treinos';
  t.append(el('b', '', visto.indexOf(k.id) < 0 ? 'Você tem um card novo' : 'Seu card'), el('span', '', que));
  t.lastChild.style.color = 'var(--mute)';
  c.append(t, bot('', 'Ver card', () => { if (visto.indexOf(k.id) < 0) guardar('presenca_cards', visto.concat(k.id).slice(-40)); t.firstChild.textContent = 'Seu card'; abrirCard(k, nome); }));
  return c;
}
export const carregarImg = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
export async function desenharCard(k, nome){
  try { await Promise.all(['900 100px Archivo', '700 60px Archivo', '500 40px Archivo'].map(f => document.fonts.load(f))); } catch(e){}
  const cv = el('canvas'), g = cv.getContext('2d'); cv.width = 1080; cv.height = 1920;
  const cor = (f, x, y, w, h) => { g.fillStyle = f; g.fillRect(x, y, w, h); };
  cor('#101012', 0, 0, 1080, 1920); cor('#000', 0, 0, 1080, 34); cor('#d62b2b', 778, 0, 172, 34);
  const logo = await carregarImg('logo.jpg');
  if (logo){ g.save(); g.beginPath(); g.arc(540, 260, 108, 0, 7); g.clip(); g.drawImage(logo, 432, 152, 216, 216); g.restore(); }
  g.textAlign = 'center';
  // escreve centralizado, quebrando em até 2 linhas e diminuindo se preciso; devolve o próximo y
  const txt = (t, y, tam, peso, fill, linhas) => {
    let ls;
    for (;; tam -= 4){
      g.font = peso + ' ' + tam + 'px Archivo, system-ui, sans-serif'; ls = [''];
      t.split(' ').forEach(p => { const u = ls.length - 1, n = (ls[u] + ' ' + p).trim(); if (g.measureText(n).width <= 912 || !ls[u]) ls[u] = n; else ls.push(p); });
      if ((ls.length <= (linhas || 1) && ls.every(l => g.measureText(l).width <= 912)) || tam < 34) break;
    }
    g.fillStyle = fill; ls.forEach((l, i) => g.fillText(l, 540, y + i * tam)); return y + ls.length * tam;
  };
  if (k.tipo === 'grad'){
    let y = txt(nome, 490, 62, 700, '#f3f1ec');
    txt(k.grau ? 'conquistou o ' + k.grau + 'º grau' : 'agora é faixa ' + k.faixa.toLowerCase(), y + 90, 146, 900, '#f3f1ec', 2);
    const p = d => new Path2D(d), c = corFaixa(k.faixa), escura = norm(k.faixa) === 'preta';
    g.save(); g.translate(-60, 880); g.lineWidth = 5; g.lineJoin = 'round'; g.strokeStyle = escura ? '#77777f' : '#08080a';
    const f = (d, fill) => { g.fillStyle = fill || c; const q = p(d); g.fill(q); g.stroke(q); };
    f('M-100 68Q200 84 560 74L560 150Q200 160-100 146Z'); f('M1300 68Q1000 84 640 74L640 150Q1000 160 1300 146Z');
    f('M585 128L455 372L540 412L640 150Z'); f('M612 134L716 420L800 384L664 122Z');
    g.save(); g.lineWidth = 3; g.strokeStyle = '#8b8f95'; f('M516 258L455 372L540 412L588 286Z', escura ? '#c8202a' : '#0b0b0b'); g.restore();
    g.fillStyle = '#f3f1ec';
    for (let i = 0; i < Math.min(k.grau, 6); i++){ const t = .14 + i * .15; g.beginPath(); g.moveTo(516 - 61 * t, 258 + 114 * t); g.lineTo(588 - 48 * t, 286 + 126 * t); g.lineTo(584 - 48 * t, 296 + 126 * t); g.lineTo(511 - 61 * t, 268 + 114 * t); g.fill(); }
    f('M536 60Q600 34 668 66L676 142Q604 176 530 150Z'); f('M548 66L630 52L664 150L574 162Z');
    g.lineWidth = 2.5; g.strokeStyle = norm(k.faixa) === 'branca' ? 'rgba(0,0,0,.25)' : 'rgba(255,255,255,.22)';
    g.stroke(p('M-100 88Q200 104 540 94M-100 107Q200 122 536 112M-100 126Q200 141 534 131M1300 88Q1000 104 672 94M1300 107Q1000 122 674 112M1300 126Q1000 141 676 131M568 64L594 158M589 60L616 155M610 57L640 152M630 160L738 412M648 152L760 402'));
    g.restore();
    cor('#3a3a40', 84, 1440, 912, 3);
    if (k.total >= 10){ txt(String(k.total), 1555, 100, 900, '#f3f1ec'); txt('treinos registrados', 1612, 42, 500, '#b5b3ad'); }
    txt(dataBr(k.data), k.total >= 10 ? 1690 : 1560, k.total >= 10 ? 42 : 72, 700, '#f3f1ec');
  } else {
    g.font = '900 430px Archivo, system-ui, sans-serif'; g.fillStyle = '#f2b705'; g.fillText(String(k.n), 540, 830);
    let y = txt(k.tipo === 'meta' ? 'treinos em ' + k.mes : 'treinos no tatame', 1010, 132, 900, '#f3f1ec', 2);
    txt(nome, y + 40, 62, 700, '#f3f1ec');
    const gr = g.createLinearGradient(84, 0, 996, 0); [[0,'#d62b2b'],[.3,'#e8731f'],[.55,'#f2c418'],[.78,'#9cc63b'],[.9,'#2fb36d']].forEach(q => gr.addColorStop(q[0], q[1]));
    g.fillStyle = gr; g.beginPath(); g.arc(106, 1502, 22, Math.PI / 2, Math.PI * 1.5); g.arc(974, 1502, 22, Math.PI * 1.5, Math.PI / 2); g.fill();
    txt(k.tipo === 'meta' ? 'Meta do mês batida' : 'Medalha conquistada', 1600, 44, 500, '#b5b3ad');
  }
  txt('Graduômetro', 1780, 34, 500, '#b5b3ad');
  return new Promise((ok, erro) => cv.toBlob(b => b ? ok(b) : erro(new Error('Não consegui montar o card.')), 'image/png'));
}
export let cardArq = null, cardUrl = '';
export async function abrirCard(k, nome){
  const m = $('cardMsg'); m.className = 'msg'; cardArq = null; $('cardImg').removeAttribute('src');
  $('cardEnviar').disabled = $('cardBaixar').disabled = true;
  $('dlgCard').showModal();
  try {
    const b = await desenharCard(k, nome);
    cardArq = new File([b], 'graduometro.png', { type: 'image/png' });
    if (cardUrl) URL.revokeObjectURL(cardUrl);
    cardUrl = URL.createObjectURL(b); $('cardImg').src = cardUrl;
    let pode = false; try { pode = !!navigator.canShare && navigator.canShare({ files: [cardArq] }); } catch(e){}
    $('cardEnviar').classList.toggle('oculto', !pode);
    $('cardEnviar').disabled = $('cardBaixar').disabled = false;
  } catch(e){ msg(m, 'erro', e.message); }
}
$('cardEnviar').addEventListener('click', async () => {
  try { await navigator.share({ files: [cardArq] }); }
  catch(e){ if (e.name !== 'AbortError') msg($('cardMsg'), 'erro', 'Não abriu o compartilhamento. Use Baixar imagem.'); }
});
$('cardBaixar').addEventListener('click', () => { const a = el('a'); a.href = cardUrl; a.download = 'graduometro.png'; document.body.appendChild(a); a.click(); a.remove(); });
$('cardFechar').addEventListener('click', () => $('dlgCard').close());
