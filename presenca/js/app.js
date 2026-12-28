// Ponto de entrada: escolhe a tela certa pelo endereço
import { telaAluno, token } from './aluno.js?v=202612282101';
import './relatorio.js?v=202612282101';   // só liga os botões do relatório mensal
import './painel.js?v=202612282101';      // só liga o painel do professor
import { telaInicio } from './inicio.js?v=202612282101';
import { entrar, senha, telaLogin } from './professor.js?v=202612282101';

/* ---------------- ROTEAMENTO ---------------- */
export function rotear(){
  if (token) return telaAluno();
  if (location.hash === '#professor') return senha ? entrar() : telaLogin();
  telaInicio();
}
window.addEventListener('hashchange', rotear);
rotear();
