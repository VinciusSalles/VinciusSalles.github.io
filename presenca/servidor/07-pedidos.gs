// ==== Pedido de presença sem QR Code (função antiga, fora do site; mantida para não quebrar nada) ====
/* ---------- Pedido de presença sem QR Code (o professor confirma) ---------- */

function acaoPedir_(p) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const cfg = lerConfig_();
    const ctx = carregarDaPlanilha_();
    const pin = String(p.pin || '').trim(), ap = String(p.aparelho || '').trim();
    if (!pin) return { ok: false, erro: 'Digite o seu código.' };
    const a = acharAluno_(ctx, pin);
    if (!a) return { ok: false, erro: 'Código de aluno não encontrado.' };
    if (a.aparelho && a.aparelho !== ap) return { ok: false, erro: 'Seu código está ligado a outro celular. Fale com o professor.' };
    if (!dentroDoHorario_(cfg)) return { ok: false, erro: 'Fora do horário da aula.' };
    const hoje = ctx.hoje;
    const ja = ctx.pres.find(function (x) { return x.pin === pin && x.data === hoje; });
    if (ja) return { ok: true, status: 'confirmado', repetido: true, hora: ja.hora, nome: a.nome };
    const sh = planilha_('Pedidos');
    const dados = sh.getDataRange().getValues();
    for (let i = dados.length - 1; i >= 1; i--) {
      if (String(dados[i][2]) === pin && String(dados[i][1]).slice(0, 10) === hoje && dados[i][6] === 'pendente') {
        return { ok: true, id: String(dados[i][0]), status: 'pendente', nome: a.nome };
      }
    }
    let dist = '';
    const lat = Number(p.lat), lng = Number(p.lng);
    if (p.lat !== undefined && p.lat !== '' && isFinite(lat) && isFinite(lng) && cfg.LAT && cfg.LNG) {
      dist = Math.round(distanciaM_(lat, lng, Number(cfg.LAT), Number(cfg.LNG)));
    }
    const id = Utilities.getUuid().slice(0, 8);
    sh.appendRow([id, agora_('yyyy-MM-dd HH:mm'), pin, a.nome, dist, ap, 'pendente', '']);
    return { ok: true, id: id, status: 'pendente', nome: a.nome };
  } finally {
    lock.releaseLock();
  }
}

function pedidoPorId_(id) {
  const sh = planilha_('Pedidos');
  const dados = sh.getDataRange().getValues();
  for (let i = 1; i < dados.length; i++) if (String(dados[i][0]) === id) return { sh: sh, linha: i + 1, d: dados[i] };
  return null;
}

function acaoStatusPedido_(p) {
  const r = pedidoPorId_(String(p.id || ''));
  if (!r || String(r.d[2]) !== String(p.pin || '').trim()) return { ok: false, erro: 'Pedido não encontrado.' };
  const status = String(r.d[6]);
  const out = { ok: true, status: status, nome: String(r.d[3]) };
  if (status === 'confirmado') {
    const ctx = carregar_();
    const a = acharAluno_(ctx, String(r.d[2]));
    const pr = ctx.pres.find(function (x) { return a && x.pin === a.pin && x.data === ctx.hoje; });
    out.hora = pr ? pr.hora : '';
    if (a) Object.assign(out, painelAluno_(ctx, a));
  }
  return out;
}

function acaoResolverPedido_(p) {
  exigeSenha_(p);
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const r = pedidoPorId_(String(p.id || ''));
    if (!r) throw new Error('Pedido não encontrado.');
    if (r.d[6] !== 'pendente') return { ok: true, status: String(r.d[6]), nome: String(r.d[3]) };
    const aceitar = String(p.aceitar) === '1';
    if (aceitar) {
      const ctx = carregarDaPlanilha_();
      const a = acharAluno_(ctx, String(r.d[2]));
      if (!a) throw new Error('Aluno não encontrado.');
      const ja = ctx.pres.find(function (x) { return x.pin === a.pin && x.data === ctx.hoje; });
      if (!ja) planilha_('Presencas').appendRow([ctx.hoje, agora_('HH:mm'), a.nome, a.pin, r.d[4] === '' ? 'professor' : r.d[4], '', 'confirmada pelo professor']);
      const ap = String(r.d[5] || '').trim();
      if (!a.aparelho && ap.length >= 10) {
        const usado = ctx.alunos.some(function (x) { return x.pin !== a.pin && x.aparelho === ap; });
        if (!usado) planilha_('Alunos').getRange(a.linha, 3).setValue(ap);
      }
    }
    r.sh.getRange(r.linha, 7, 1, 2).setValues([[aceitar ? 'confirmado' : 'recusado', agora_('dd/MM/yyyy HH:mm')]]);
    limparCache_();
    return { ok: true, status: aceitar ? 'confirmado' : 'recusado', nome: String(r.d[3]) };
  } finally {
    lock.releaseLock();
  }
}

function pedidosPendentes_(hoje) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Pedidos');
  if (!sh) return [];
  const dados = sh.getDataRange().getValues(), out = [];
  for (let i = 1; i < dados.length; i++) {
    if (dados[i][6] === 'pendente' && String(dados[i][1]).slice(0, 10) === hoje) {
      out.push({ id: String(dados[i][0]), nome: String(dados[i][3]), hora: String(dados[i][1]).slice(11, 16), dist: dados[i][4] });
    }
  }
  return out;
}

// Professor desliga o celular do aluno (trocou de aparelho): o próximo celular que marcar presença fica ligado
