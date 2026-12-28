// ==== Dados: leitura da planilha, memória rápida do contexto e busca de aluno ====
/* ===================== Gamificação: XP, graduação e ranking ===================== */

function carregar_() {
  const guardado = cacheLer_('ctx');
  // Atualizado aos poucos a cada presença, mas relido da planilha no máximo a cada 60 s (edições feitas à mão aparecem)
  if (guardado && guardado.criado && Date.now() - guardado.criado < CACHE_SEG * 1000) { guardado.hoje = agora_('yyyy-MM-dd'); return guardado; }
  const ctx = carregarDaPlanilha_();
  ctx.criado = Date.now();
  cacheGravar_('ctx', ctx);
  return ctx;
}

// Presença nova entra direto na memória rápida (antes: apagava e relia 3 abas inteiras a cada aluno)
function ctxNovaPresenca_(reg, aparelhoNovo, pinAparelho) {
  const c = cacheLer_('ctx');
  if (!c || !c.criado || Date.now() - c.criado >= CACHE_SEG * 1000) return;
  if (reg) {
    c.pres.push(reg);
    (c.porPin[reg.pin] = c.porPin[reg.pin] || []).push(reg.data);
    if (c.datas) (c.datas[reg.pin] = c.datas[reg.pin] || {})[reg.data] = 1;
    if (c.ultimo) c.ultimo[reg.pin] = reg.data;
    if (c.entrada && !c.entrada[reg.pin]) c.entrada[reg.pin] = reg.data;
  }
  const pin = reg ? reg.pin : pinAparelho;
  if (aparelhoNovo) for (let i = 0; i < c.alunos.length; i++) if (c.alunos[i].pin === pin) c.alunos[i].aparelho = aparelhoNovo;
  cacheGravar_('ctx', c);
}

// Contador de tentativas recusadas do dia na memória rápida (a tela do professor lia a aba a cada 15 s)
function recusadasHoje_(hoje) {
  const cache = CacheService.getScriptCache(), chave = 'rec:' + hoje;
  const v = cache.get(chave);
  if (v !== null) return Number(v);
  const shT = planilha_('Tentativas recusadas'), ultT = shT.getLastRow();
  let n = 0;
  if (ultT > 1) {
    const qtd = Math.min(ultT - 1, 500);
    const col = shT.getRange(ultT - qtd + 1, 1, qtd, 1).getValues();
    for (let i = 0; i < col.length; i++) if (String(col[i][0]).slice(0, 10) === hoje) n++;
  }
  cache.put(chave, String(n), 21600);
  return n;
}

function carregarDaPlanilha_() {
  const cfg = lerConfig_();

  const g = planilha_('Graduacoes').getDataRange().getValues();
  const grads = [];
  for (let i = 1; i < g.length; i++) {
    const faixa = String(g[i][0] || '').trim();
    if (faixa) grads.push({ faixa: faixa, grau: int_(g[i][1]), treinos: intOuNulo_(g[i][2]), meses: intOuNulo_(g[i][3]) });
  }

  const al = planilha_('Alunos').getDataRange().getValues();
  const alunos = [];
  const cabAl = al[0].map(function (c) { return String(c).trim(); });
  const extra = function (i, k) { const c = cabAl.indexOf(COLUNAS_ALUNO[k]); return c < 0 ? '' : al[i][c]; };
  const colZap = cabAl.findIndex(function (c) { return /^whats/i.test(c); });
  for (let i = 1; i < al.length; i++) {
    const pin = String(al[i][1] || '').trim();
    if (!pin || !String(al[i][0] || '').trim()) continue;   // linha sem nome = código reservado, ainda sem aluno
    alunos.push({
      linha: i + 1, nome: String(al[i][0] || '').trim() || 'Sem nome', pin: pin,
      aparelho: String(al[i][2] || '').trim(), faixa: String(al[i][3] || '').trim(), grau: int_(al[i][4]),
      desde: parseData_(al[i][5]), extras: int_(al[i][6]), id: idPublico_(pin),
      nascimento: parseData_(al[i][7]), sexo: String(al[i][8] || '').trim().toUpperCase().charAt(0),
      peso: num_(al[i][9]), venc: diaVenc_(extra(i, 'venc')), isento: /^s/i.test(String(extra(i, 'isento') || '').trim()),
      meta: Math.min(31, Math.max(0, int_(extra(i, 'meta')))), cardOk: /^s/i.test(String(extra(i, 'cardOk') || '').trim()),
      zap: colZap < 0 ? '' : foneBr_(al[i][colZap])
    });
  }

  // Virada de ano: a partir de INICIO_CONTAGEM, presenças anteriores deixam de contar (ficam guardadas na aba)
  const hoje = agora_('yyyy-MM-dd');
  const inicio = parseData_(cfg.INICIO_CONTAGEM);
  const corte = inicio && hoje >= inicio ? inicio : '';

  const pv = planilha_('Presencas').getDataRange().getValues();
  const pres = [], porPin = {}, entrada = {}, ultimo = {}, datas = {};
  for (let i = 1; i < pv.length; i++) {
    const data = fmtData_(pv[i][0]), pin = String(pv[i][3] || '').trim();
    if (!data || !pin) continue;
    if (!entrada[pin] || data < entrada[pin]) entrada[pin] = data;
    if (data.length === 10) (datas[pin] = datas[pin] || {})[data] = 1;   // histórico inteiro, sem o corte da virada do ano
    if (!ultimo[pin] || data > ultimo[pin]) ultimo[pin] = data;
    if (corte && data < corte) continue;
    pres.push({ data: data, hora: fmtHora_(pv[i][1]), nome: String(pv[i][2] || ''), pin: pin, dist: pv[i][4] });
    (porPin[pin] = porPin[pin] || []).push(data);
  }

  // Treinos extras lançados antes da virada também zeram (valem de novo se o aluno for graduado depois dela)
  if (corte) alunos.forEach(function (a) { if (!a.desde || a.desde < corte) a.extras = 0; });

  return { cfg: cfg, grads: grads, alunos: alunos, pres: pres, porPin: porPin, hoje: hoje, corte: corte,
           datas: datas, entrada: entrada, ultimo: ultimo, pagos: lerPagos_() };
}

function acharAluno_(ctx, pin) {
  for (let i = 0; i < ctx.alunos.length; i++) if (ctx.alunos[i].pin === pin) return ctx.alunos[i];
  return null;
}

// Posição do aluno na tabela de graduações (faixa vazia = primeira linha da tabela)
function indiceGrad_(grads, a) {
  if (!grads.length) return -1;
  if (!a.faixa) return 0;
  const f = norm_(a.faixa);
  for (let i = 0; i < grads.length; i++) if (norm_(grads[i].faixa) === f && grads[i].grau === a.grau) return i;
  return -1;
}

