{
const $ = id => document.getElementById(id);

/* ---------- Ficha de exemplo que muda com o tempo de treino ----------
   [faixa, grau, treinos, meses mínimos]: a mesma tabela do sistema. */
const PASSOS = [
  ['Branca',1,19,2],['Branca',2,19,2],['Branca',3,19,2],['Branca',4,19,2],['Azul',0,20,2],
  ['Azul',1,40,5],['Azul',2,40,5],['Azul',3,40,5],['Azul',4,40,5],['Roxa',0,32,4],
  ['Roxa',1,32,4],['Roxa',2,32,4],['Roxa',3,32,4],['Roxa',4,24,3],['Marrom',0,24,3],
  ['Marrom',1,24,3],['Marrom',2,24,3],['Marrom',3,16,2],['Marrom',4,16,2],['Preta',0,16,2]
];
const CORES = { Branca:'#f2f0ea', Azul:'#1f56b8', Roxa:'#6a2c9e', Marrom:'#6b3f1f', Preta:'#151515' };
const POR_MES = 8;   // 2 treinos por semana
const nome = (f, g) => g ? `${f} ${g}º grau` : `Faixa ${f}`;

function desenhar() {
  let m = Number($('meses').value), faixa = 'Branca', grau = 0, i = 0;
  $('tempo').textContent = m === 1 ? '1 mês' : String(m).replace('.', ',') + ' meses';
  for (; i < PASSOS.length; i++) {
    const [f, g, treinos, min] = PASSOS[i], dura = Math.max(treinos / POR_MES, min);
    if (m < dura) break;
    m -= dura; faixa = f; grau = g;
  }
  const px = PASSOS[i];
  $('onde').textContent = nome(faixa, grau);
  if (px) {
    const p = Math.min(m * POR_MES / px[2], m / px[3], 1);
    $('resto').style.width = (100 - p * 100) + '%';
    $('falta').textContent = `Próxima graduação: ${nome(px[0], px[1])}`;
  } else {
    $('resto').style.width = '0%';
    $('falta').textContent = 'Caminho da branca à preta completo.';
  }
  const f = $('faixa'), p = $('pont');
  f.style.setProperty('--cor', CORES[faixa]);
  $('cor').style.setProperty('--cor', CORES[faixa]);
  p.className = 'pont' + (faixa === 'Preta' ? ' vermelha' : '');
  p.replaceChildren(...Array.from({ length: grau }, () => document.createElement('i')));
}
$('meses').addEventListener('input', desenhar);
desenhar();

}
