// ==== Fotos 3x4: envio e leitura (com memória rápida de 6 h) ====
function acaoFoto_(p) {
  const pin = String(p.pin || '').trim();
  const foto = String(p.foto || '');
  if (!/^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(foto)) throw new Error('Formato de foto inválido.');
  if (foto.length > 48000) throw new Error('Foto grande demais.');
  const ctx = carregar_();
  const professor = !!p.senha && String(p.senha) === String(ctx.cfg.SENHA_PROFESSOR || '');
  const ehFotoDeProfessor = /^P\d+$/.test(pin);
  if (ehFotoDeProfessor && !professor) throw new Error('Só o professor pode enviar foto de professor.');
  const a = ehFotoDeProfessor ? null : acharAluno_(ctx, pin);
  if (ehFotoDeProfessor && !lerProfessores_().some(function (x) { return x.id === pin; })) throw new Error('Professor não encontrado.');
  if (!ehFotoDeProfessor && !a) throw new Error('Código de aluno não encontrado.');
  if (!professor) {
    const ap = String(p.aparelho || '').trim();
    if (!a.aparelho) throw new Error('Registre uma presença primeiro para poder enviar sua foto.');
    if (a.aparelho !== ap) throw new Error('Este código está ligado a outro celular.');
  }
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const sh = planilha_('Fotos');
    const dados = sh.getDataRange().getValues();
    let linha = -1;
    for (let i = 1; i < dados.length; i++) if (String(dados[i][0]).trim() === pin) { linha = i + 1; break; }
    const valores = [[pin, foto, agora_('dd/MM/yyyy HH:mm')]];
    if (linha > 0) sh.getRange(linha, 1, 1, 3).setValues(valores);
    else sh.appendRow(valores[0]);
    limparCache_();
    try { CacheService.getScriptCache().put('foto:' + pin, foto, FOTO_SEG); } catch (e) {}
  } finally {
    lock.releaseLock();
  }
  return { ok: true };
}

// Foto guardada na memória rápida por 6 h (abrir a planilha a cada consulta era o mais lento)
const FOTO_SEG = 21600;
function fotoDe_(pin) {
  const chave = 'foto:' + pin;
  try { const c = CacheService.getScriptCache().get(chave); if (c !== null) return c === '-' ? '' : c; } catch (e) {}
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Fotos');
  let foto = '';
  if (sh && sh.getLastRow() >= 2) {
    const achou = sh.getRange(2, 1, sh.getLastRow() - 1, 1).createTextFinder(pin).matchEntireCell(true).findNext();
    foto = achou ? String(sh.getRange(achou.getRow(), 2).getValue() || '') : '';
  }
  try { CacheService.getScriptCache().put(chave, foto || '-', FOTO_SEG); } catch (e) {}
  return foto;
}

