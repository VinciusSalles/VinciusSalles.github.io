// ==== API: recebe os pedidos do site (doGet/doPost) e chama a ação certa ====
/* ===================== API ===================== */

function doGet(e) {
  const p = (e && e.parameter) || {};
  let out;
  try {
    switch (p.acao) {
      case 'presenca':  out = acaoPresenca_(p); break;
      case 'progresso': out = acaoProgresso_(p); break;
      case 'token':     out = acaoToken_(p); break;
      case 'lista':     out = acaoLista_(p); break;
      case 'local':     out = acaoLocal_(p); break;
      case 'graduar':   out = acaoGraduar_(p); break;
      case 'fichaProf': out = acaoFichaProf_(p); break;
      case 'presencaManual': out = acaoPresencaManual_(p); break;
      case 'liberarCelular': out = acaoLiberarCelular_(p); break;
      case 'qrFixo':         out = acaoQrFixo_(p); break;
      case 'pedir':          out = acaoPedir_(p); break;
      case 'statusPedido':   out = acaoStatusPedido_(p); break;
      case 'resolverPedido': out = acaoResolverPedido_(p); break;
      case 'professores': out = acaoProfessores_(p); break;
      case 'fichaPublica': out = acaoFichaPublica_(p); break;
      case 'relatorio':    out = acaoRelatorio_(p); break;
      case 'painel':       out = acaoPainel_(p); break;
      case 'mensalidades':     out = acaoMensalidades_(p); break;
      case 'mensalidadePagar': out = acaoMensalidadePagar_(p); break;
      case 'mensalidadeAluno': out = acaoMensalidadeAluno_(p); break;
      case 'meta':             out = acaoMeta_(p); break;
      case 'interesse':        out = acaoInteresse_(p); break;
      case 'resultado':        out = acaoResultado_(p); break;
      case 'resultadoSituacao': out = acaoResultadoSituacao_(p); break;
      case 'equipe':           out = acaoEquipe_(p); break;
      case 'aviso':            out = acaoAviso_(p); break;
      case 'campeonato':       out = acaoCampeonato_(p); break;
      case 'cardMenor':        out = acaoCardMenor_(p); break;
      case 'ping':      out = { ok: true }; break;
      default:          out = { ok: false, erro: 'Ação inválida.' };
    }
  } catch (err) {
    out = { ok: false, erro: (err && err.message) ? err.message : String(err) };
  }
  return ContentService.createTextOutput(JSON.stringify(out))
    .setMimeType(ContentService.MimeType.JSON);
}

// Envio de foto (a imagem é grande demais para ir pela URL, então vem por POST)
function doPost(e) {
  let out;
  try {
    const p = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (p.acao === 'foto') out = acaoFoto_(p);
    else out = { ok: false, erro: 'Ação inválida.' };
  } catch (err) {
    out = { ok: false, erro: (err && err.message) ? err.message : String(err) };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

