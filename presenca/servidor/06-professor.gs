// ==== Ações do professor: senha, QR Code, lista da aula, local, presença manual ====
function exigeSenha_(p) {
  if (!ehProfessor_(p)) throw new Error('Senha do professor incorreta.');
}
function ehProfessor_(p) {
  const s = String(p.senha || '');
  return !!s && (s === String(lerConfig_().SENHA_PROFESSOR || '') || ehDev_(p));
}

// Desenvolvedor: tudo do professor e mais o WhatsApp dos sumidos.
// A senha fica nas Propriedades do script (SENHA_DEV), fora da planilha. Vazia, ou igual à de outro acesso = desligado.
let devMemo_ = null;
function ehDev_(p) {
  const s = String(p.senha || ''), cfg = lerConfig_();
  if (!s || s === String(cfg.SENHA_PROFESSOR || '') || s === String(cfg.SENHA_SECRETARIA || '')) return false;
  if (devMemo_ === null) devMemo_ = String(PropertiesService.getScriptProperties().getProperty('SENHA_DEV') || '').trim();
  return s === devMemo_;
}

function acaoToken_(p) {
  exigeSenha_(p);
  const agoraSeg = Date.now() / 1000;
  const j = Math.floor(agoraSeg / JANELA_SEG);
  return { ok: true, token: tokenPara_(j), restante: Math.max(1, Math.ceil((j + 1) * JANELA_SEG - agoraSeg)), janela: JANELA_SEG };
}

function acaoLista_(p) {
  exigeSenha_(p);
  const ctx = carregar_();
  const hoje = ctx.hoje, mes = hoje.slice(0, 7);
  const lista = ctx.pres.filter(function (x) { return x.data === hoje; })
    .map(function (x) { return { nome: x.nome, hora: x.hora, dist: x.dist }; });
  const recusadas = recusadasHoje_(hoje);
  const alunos = ctx.alunos.map(function (a) { return { pin: a.pin, nome: a.nome, desde: a.desde, p: progresso_(ctx, a), ficha: ficha_(ctx, a) }; })
    .sort(function (x, y) {
      return (Number(y.p.apto) - Number(x.p.apto)) || (y.p.pct - x.p.pct) || x.nome.localeCompare(y.nome);
    });
  return {
    ok: true, hoje: hoje, lista: lista, recusadas: recusadas, totalAlunos: ctx.alunos.length,
    localDefinido: !!ctx.cfg.LAT && !!ctx.cfg.LNG, raio: Number(ctx.cfg.RAIO_M || 80),
    mesNome: MESES[Number(mes.slice(5, 7)) - 1],
    rankingMes: publico_(ranking_(ctx, mes), '', true), rankingGeral: publico_(ranking_(ctx, ''), '', true),
    alunos: alunos, sumidos: ehDev_(p) ? sumidosComZap_(ctx) : sumidos_(ctx), aniversarios: aniversarios_(ctx),
    resPend: lerExtra_().res.filter(function (x) { return x.sit === 'pendente'; }).length,
    pedidos: []   // pedido de confirmação foi removido do site; não lê mais a aba Pedidos
  };
}

function acaoLocal_(p) {
  exigeSenha_(p);
  const lat = Number(p.lat), lng = Number(p.lng), prec = Math.round(Number(p.prec));
  if (!isFinite(lat) || !isFinite(lng)) throw new Error('Localização inválida.');
  const sh = planilha_('Config');
  const dados = sh.getDataRange().getValues();
  for (let i = 1; i < dados.length; i++) {
    if (dados[i][0] === 'LAT') sh.getRange(i + 1, 2).setValue(String(lat));
    if (dados[i][0] === 'LNG') sh.getRange(i + 1, 2).setValue(String(lng));
  }
  limparCache_();
  return { ok: true, prec: prec };
}

// Presença marcada pelo próprio professor (aluno sem celular, câmera ou GPS)
function acaoPresencaManual_(p) {
  exigeSenha_(p);
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const ctx = carregarDaPlanilha_();
    const a = acharAluno_(ctx, String(p.pin || '').trim());
    if (!a) throw new Error('Aluno não encontrado.');
    const hoje = agora_('yyyy-MM-dd');
    const ja = ctx.pres.find(function (x) { return x.pin === a.pin && x.data === hoje; });
    if (ja) return { ok: true, nome: a.nome, hora: ja.hora, repetido: true };
    const hora = agora_('HH:mm');
    planilha_('Presencas').appendRow([hoje, hora, a.nome, a.pin, 'professor', '', 'marcada pelo professor']);
    limparCache_();
    return { ok: true, nome: a.nome, hora: hora };
  } finally {
    lock.releaseLock();
  }
}

