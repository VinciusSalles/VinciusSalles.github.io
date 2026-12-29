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
