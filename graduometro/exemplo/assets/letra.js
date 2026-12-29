// Letra ampliada no celular: o Android pode aumentar os textos sem aumentar o resto da página.
// Mede esse aumento e guarda em --z, para o CSS manter o topo, os títulos e o mapa dentro do espaço.
{
const raiz = document.documentElement;
function medir() {
  const s = document.createElement('span');
  s.style.cssText = 'position:absolute;visibility:hidden;line-height:1;font-size:100px';
  s.textContent = 'x';
  raiz.append(s);
  const z = s.getBoundingClientRect().height / 100 || 1;
  s.remove();
  raiz.style.setProperty('--z', Math.max(1, z).toFixed(3));
  raiz.classList.toggle('letra-g', z > 1.12);
}
medir();
addEventListener('DOMContentLoaded', medir);
addEventListener('load', medir);
addEventListener('resize', medir);
}
