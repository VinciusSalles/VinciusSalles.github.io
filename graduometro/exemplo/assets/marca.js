// Símbolo do Graduômetro: troca de faixa e de graus ao acaso, só por diversão
{
const FAIXAS = [
  { cor: '#f2f0ea', ponta: '#0b0b0b' },   // branca
  { cor: '#1f56b8', ponta: '#0b0b0b' },   // azul
  { cor: '#6a2c9e', ponta: '#0b0b0b' },   // roxa
  { cor: '#6b3f1f', ponta: '#0b0b0b' },   // marrom
  { cor: '#151515', ponta: '#c8202a' }    // preta: ponta vermelha
];
const cor = document.querySelector('.marca .fc'), ponta = document.querySelector('.marca .fp'), graus = document.querySelector('.marca .fg');
let atual = 1;   // começa na azul, como está no desenho
function trocar() {
  if (document.hidden) return;
  let n;
  do n = Math.floor(Math.random() * FAIXAS.length); while (n === atual);   // nunca repete a mesma faixa
  atual = n;
  const g = Math.floor(Math.random() * 5);   // 0 a 4 graus, sempre brancos
  cor.style.fill = FAIXAS[n].cor;
  ponta.style.fill = FAIXAS[n].ponta;
  let d = '';
  for (let i = 0; i < g; i++) d += `M${(22 + (i - (g - 1) / 2) * 3.6).toFixed(1)} 8v20`;
  graus.setAttribute('d', d);
}
if (cor && !matchMedia('(prefers-reduced-motion: reduce)').matches) setInterval(trocar, 2200);
}

// Menu do celular: fecha ao escolher um item, tocar fora ou apertar Esc
{
const menu = document.querySelector('.menu');
if (menu) {
  document.addEventListener('click', e => { if (!menu.contains(e.target) || e.target.closest('.menu a')) menu.open = false; });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); }
  });
}
}
