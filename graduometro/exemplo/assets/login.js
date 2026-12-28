// Tela de exemplo: não conversa com servidor nenhum e não guarda o que for digitado
{
const $ = id => document.getElementById(id);
const equipe = () => document.querySelector('[name=quem]:checked').value === 'professor';
function trocar() {
  $('cAluno').hidden = equipe(); $('cProf').hidden = !equipe(); $('aviso').textContent = '';
  $('ajuda').textContent = equipe() ? 'Professor e secretaria entram por aqui.' : 'Esqueceu o código? Peça ao seu professor.';
}
document.querySelectorAll('[name=quem]').forEach(r => r.addEventListener('change', trocar));
trocar();
$('login').addEventListener('submit', e => {
  e.preventDefault();
  $('codigo').value = ''; $('senha').value = '';
  $('aviso').textContent = 'Esta é uma página de exemplo. O login não está ligado ao sistema.';
});
}
