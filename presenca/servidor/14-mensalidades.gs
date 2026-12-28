// ==== Mensalidades: confirmação de pagamento, vencimento por aluno e lembrete ====
/* ===================== Mensalidades ===================== */
// O sistema não recebe pagamento: o professor ou a secretaria confirma que o aluno pagou.
// A aba Mensalidades é um histórico: cada toque vira uma linha e vale a última de cada aluno no mês.

function quemE_(p) {
  const cfg = lerConfig_(), s = String(p.senha || '');
  if (s && s === String(cfg.SENHA_PROFESSOR || '')) return 'professor';
  if (s && s === String(cfg.SENHA_SECRETARIA || '')) return 'secretaria';
  throw new Error('Senha incorreta.');
}

function diaVenc_(v) { const n = int_(v); return n >= 1 && n <= 31 ? n : 0; }

function lerPagos_() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Mensalidades');
  const pagos = {};
  if (!sh) return pagos;
  const d = sh.getDataRange().getValues();
  for (let i = 1; i < d.length; i++) {
    const mes = fmtData_(d[i][0]).slice(0, 7), pin = String(d[i][1] || '').trim();
    if (!mes || !pin) continue;
    const doAluno = pagos[pin] = pagos[pin] || {};
    if (String(d[i][3]) === 'pago') doAluno[mes] = { em: String(d[i][4] || ''), por: String(d[i][5] || '') };
    else delete doAluno[mes];
  }
  return pagos;
}

function mesInicioMens_(ctx) { return parseData_(ctx.cfg.MENSALIDADE_INICIO).slice(0, 7); }
function somaMes_(mes, n) {
  const t = Number(mes.slice(0, 4)) * 12 + Number(mes.slice(5, 7)) - 1 + n;
  return Math.floor(t / 12) + '-' + ('0' + (t % 12 + 1)).slice(-2);
}
function somaDias_(data, n) {
  const d = data.split('-').map(Number);
  return new Date(Date.UTC(d[0], d[1] - 1, d[2] + n)).toISOString().slice(0, 10);
}
// Dia 31 em mês curto vira o último dia do mês
function vencimento_(ctx, a, mes) {
  const dia = a.venc || diaVenc_(ctx.cfg.VENCIMENTO_PADRAO) || 10;
  const ultimo = new Date(Date.UTC(Number(mes.slice(0, 4)), Number(mes.slice(5, 7)), 0)).getUTCDate();
  return mes + '-' + ('0' + Math.min(dia, ultimo)).slice(-2);
}

// 'pago', 'isento', 'aberto' (venceu), 'avencer' ou 'semcobranca' (o aluno entrou depois do vencimento daquele mês)
function situacaoMens_(ctx, a, mes) {
  if (ctx.pagos[a.pin] && ctx.pagos[a.pin][mes]) return 'pago';
  if (a.isento) return 'isento';
  const venc = vencimento_(ctx, a, mes);
  if ((ctx.entrada[a.pin] || ctx.hoje) > venc) return 'semcobranca';
  return ctx.hoje > venc ? 'aberto' : 'avencer';
}

function mesesAbertos_(ctx, a) {
  const abertos = [], atual = ctx.hoje.slice(0, 7);
  for (let m = mesInicioMens_(ctx); m && m <= atual; m = somaMes_(m, 1)) if (situacaoMens_(ctx, a, m) === 'aberto') abertos.push(m);
  return abertos;
}

function nomeMes_(mes, comAno) { return MESES[Number(mes.slice(5, 7)) - 1] + (comAno ? ' de ' + mes.slice(0, 4) : ''); }

function lembreteMensalidade_(ctx, a) {
  const inicio = mesInicioMens_(ctx);
  if (!inicio || a.isento) return '';
  const abertos = mesesAbertos_(ctx, a), atual = ctx.hoje.slice(0, 7);
  let vence = '';
  if (!abertos.length) {
    // olha também o mês seguinte: quem vence dia 1 ou 2 é lembrado no fim do mês anterior
    const antes = int_(ctx.cfg.AVISO_DIAS_ANTES);
    [atual, somaMes_(atual, 1)].forEach(function (m) {
      if (vence || m < inicio || situacaoMens_(ctx, a, m) !== 'avencer') return;
      if (ctx.hoje >= somaDias_(vencimento_(ctx, a, m), -antes)) vence = m;
    });
    if (!vence) return '';
  }
  const idade = ficha_(ctx, a).idade;
  if (idade !== null && idade < 18) return 'Peça ao seu responsável para falar com o professor sobre a mensalidade.';
  const fim = 'comunique o seu professor ou o responsável pelo registro.';
  if (vence) {
    const v = vencimento_(ctx, a, vence);
    return 'Sua mensalidade de ' + nomeMes_(vence) + ' vence ' + (v === ctx.hoje ? 'hoje' : 'no dia ' + Number(v.slice(8))) + '. Depois de pagar, ' + fim;
  }
  const nomes = abertos.map(function (m) { return nomeMes_(m, m.slice(0, 4) !== atual.slice(0, 4)); });
  const lista = nomes.length > 1 ? nomes.slice(0, -1).join(', ') + ' e ' + nomes[nomes.length - 1] : nomes[0];
  return (nomes.length > 1 ? 'Suas mensalidades de ' + lista + ' estão' : 'Sua mensalidade de ' + lista + ' está') + ' em aberto. Se já pagou, ' + fim;
}

function gravarNoAluno_(a, campo, valor) {
  const sh = planilha_('Alunos'), cab = sh.getDataRange().getValues()[0].map(function (c) { return String(c).trim(); });
  const c = cab.indexOf(COLUNAS_ALUNO[campo]);
  if (c < 0) throw new Error('Falta a coluna "' + COLUNAS_ALUNO[campo] + '" na aba Alunos. Rode "configurar" no Apps Script.');
  sh.getRange(a.linha, c + 1).setValue(valor);
}

function alunoPorId_(ctx, id) {
  for (let i = 0; i < ctx.alunos.length; i++) if (ctx.alunos[i].id === id) return ctx.alunos[i];
  throw new Error('Aluno não encontrado.');
}

function mesMens_(ctx, mes) {
  const inicio = mesInicioMens_(ctx), limite = somaMes_(ctx.hoje.slice(0, 7), 1);
  const m = String(mes || '');
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(m) || m < inicio || (m > limite && m !== inicio)) throw new Error('Mês inválido.');
  return m;
}

// Lista do mês. Não leva o código do aluno, porque a secretaria não deve abrir as fichas.
function acaoMensalidades_(p) {
  const papel = quemE_(p), ctx = carregar_(), inicio = mesInicioMens_(ctx), atual = ctx.hoje.slice(0, 7);
  if (!inicio) return { ok: true, papel: papel, desligado: true };
  const mes = p.mes ? mesMens_(ctx, p.mes) : (atual < inicio ? inicio : atual);
  const limite = somaMes_(atual, 1);
  const alunos = ctx.alunos.map(function (a) {
    const pg = (ctx.pagos[a.pin] || {})[mes];
    return { id: a.id, nome: a.nome, situacao: situacaoMens_(ctx, a, mes), dia: Number(vencimento_(ctx, a, mes).slice(8)), diaProprio: a.venc || '',
             isento: a.isento, em: pg ? pg.em : '', por: pg ? pg.por : '', ultimo: ctx.ultimo[a.pin] || '',
             outros: mesesAbertos_(ctx, a).filter(function (m) { return m !== mes; }).map(function (m) { return nomeMes_(m); }) };
  });
  return { ok: true, papel: papel, hoje: ctx.hoje, mes: mes, mesNome: nomeMes_(mes, true), padrao: diaVenc_(ctx.cfg.VENCIMENTO_PADRAO) || 10,
           ant: mes > inicio ? somaMes_(mes, -1) : '', prox: mes < limite ? somaMes_(mes, 1) : '', alunos: alunos };
}

function acaoMensalidadePagar_(p) {
  const papel = quemE_(p), lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const ctx = carregarDaPlanilha_(), mes = mesMens_(ctx, p.mes), a = alunoPorId_(ctx, String(p.id || ''));
    const pago = !!(ctx.pagos[a.pin] && ctx.pagos[a.pin][mes]), querPago = String(p.desfazer) !== '1';
    if (pago !== querPago) {
      planilha_('Mensalidades').appendRow([mes, a.pin, a.nome, querPago ? 'pago' : 'desfeito', agora_('dd/MM/yyyy HH:mm'), papel]);
      limparCache_();
    }
  } finally { lock.releaseLock(); }
  return acaoMensalidades_(p);
}

// Dia de vencimento e isenção de cada aluno: só o professor muda
function acaoMensalidadeAluno_(p) {
  exigeSenha_(p);
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const txt = String(p.dia || '').trim(), dia = /^\d{1,2}$/.test(txt) ? diaVenc_(txt) : 0;
    if (txt && !dia) throw new Error('Use um dia de 1 a 31 ou deixe em branco.');
    const a = alunoPorId_(carregarDaPlanilha_(), String(p.id || ''));
    gravarNoAluno_(a, 'venc', dia || '');
    gravarNoAluno_(a, 'isento', String(p.isento) === '1' ? 'S' : '');
    limparCache_();
  } finally { lock.releaseLock(); }
  return acaoMensalidades_(p);
}
