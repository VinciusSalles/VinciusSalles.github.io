// Ponto de entrada: escolhe a tela certa pelo endereço
import { telaAluno, token } from './aluno.js?v=202612272257';
import './relatorio.js?v=202612272257';   // só liga os botões do relatório mensal
import { telaInicio } from './inicio.js?v=202612272257';
import { entrar, senha, telaLogin } from './professor.js?v=202612272257';

/* ---------------- ROTEAMENTO ---------------- */
export function rotear(){
  if (token) return telaAluno();
  if (location.hash === '#professor') return senha ? entrar() : telaLogin();
  telaInicio();
}
window.addEventListener('hashchange', rotear);
rotear();
