// ==== Graduômetro: progresso, ranking, identificador público e ficha do colega ====
function progresso_(ctx, a) {
  const xpPor = Math.max(1, int_(ctx.cfg.XP_POR_TREINO || 10));
  const idx = indiceGrad_(ctx.grads, a);
  const atual = idx >= 0 ? ctx.grads[idx] : null;
  const prox = idx >= 0 ? (ctx.grads[idx + 1] || null) : null;

  // XP = treinos depois da última graduação + treinos extras lançados pelo professor
  const datas = ctx.porPin[a.pin] || [];
  const treinos = datas.filter(function (d) { return !a.desde || d > a.desde; }).length + a.extras;
  const inicio = a.desde || (datas.length ? datas.slice().sort()[0] : '');
  const meses = inicio ? mesesEntre_(inicio, ctx.hoje) : 0;

  const tNec = prox ? prox.treinos : null, mNec = prox ? prox.meses : null;
  const temReq = tNec !== null || mNec !== null;
  const okT = tNec === null || treinos >= tNec;
  const okM = mNec === null || meses >= mNec;

  // Graduômetro: a barra só enche quando treinos E tempo estão completos (usa o menor dos dois)
  const limita = function (x) { return Math.max(0, Math.min(1, x)); };
  const pctTreinos = tNec === null ? null : (tNec > 0 ? limita(treinos / tNec) : 1);
  const pctTempo = mNec === null ? null : (mNec > 0 ? limita((inicio ? diasEntre_(inicio, ctx.hoje) : 0) / (mNec * 30.44)) : 1);
  let pct = 0;
  if (atual && !prox) pct = 1;
  else if (pctTreinos !== null && pctTempo !== null) pct = Math.min(pctTreinos, pctTempo);
  else if (pctTreinos !== null) pct = pctTreinos;
  else if (pctTempo !== null) pct = pctTempo;

  return {
    encontrado: idx >= 0,
    faixa: atual ? atual.faixa : a.faixa,
    grau: atual ? atual.grau : a.grau,
    nomeAtual: atual ? nomeGrad_(atual.faixa, atual.grau) : (a.faixa ? nomeGrad_(a.faixa, a.grau) : 'Sem graduação'),
    topo: !!atual && !prox,
    nomeProx: prox ? nomeGrad_(prox.faixa, prox.grau) : '',
    treinos: treinos, treinosNec: tNec, faltamTreinos: tNec === null ? 0 : Math.max(0, tNec - treinos),
    meses: meses, mesesNec: mNec,
    xpPor: xpPor, xp: Math.max(0, treinos) * xpPor, xpNec: tNec === null ? null : tNec * xpPor,
    pct: pct, temReq: temReq, apto: !!prox && temReq && okT && okM,
    totalTreinos: datas.length
  };
}

// Ranking de presença: só conta presença registrada pelo QR, independe da faixa
function ranking_(ctx, prefixoData) {
  const cont = {};
  ctx.pres.forEach(function (x) {
    if (!prefixoData || x.data.indexOf(prefixoData) === 0) cont[x.pin] = (cont[x.pin] || 0) + 1;
  });
  const l = ctx.alunos.filter(function (a) { return cont[a.pin]; }).map(function (a) {
    const i = indiceGrad_(ctx.grads, a);
    return { pin: a.pin, id: a.id || idPublico_(a.pin), nome: a.nome, treinos: cont[a.pin], faixa: i >= 0 ? ctx.grads[i].faixa : a.faixa };
  });
  l.sort(function (x, y) { return (y.treinos - x.treinos) || x.nome.localeCompare(y.nome); });
  let pos = 0, ant = -1;
  l.forEach(function (r, i) { if (r.treinos !== ant) { pos = i + 1; ant = r.treinos; } r.pos = pos; });
  return l;
}

function publico_(lista, pinEu, comPin) {
  return lista.map(function (r) {
    const o = { pos: r.pos, nome: r.nome, treinos: r.treinos, faixa: r.faixa, id: r.id };
    if (pinEu && r.pin === pinEu) o.eu = true;
    if (comPin) o.pin = r.pin;   // só na tela do professor
    return o;
  });
}

// Identificador público do aluno (não revela o código dele): usado para abrir a ficha pelo ranking
function idPublico_(pin) {
  const sig = Utilities.computeHmacSha256Signature('aluno:' + pin, segredo_());
  return Utilities.base64EncodeWebSafe(sig).replace(/=+$/, '').slice(0, 12);
}

// Ficha de um colega, aberta pelo ranking: sem código, nascimento nem peso; graduômetro só com a barra
function acaoFichaPublica_(p) {
  const id = String(p.id || '').trim();
  if (!id) return { ok: false, erro: 'Aluno não informado.' };
  const ctx = carregar_();
  let a = null;
  for (let i = 0; i < ctx.alunos.length; i++) if ((ctx.alunos[i].id || idPublico_(ctx.alunos[i].pin)) === id) { a = ctx.alunos[i]; break; }
  if (!a) return { ok: false, erro: 'Aluno não encontrado.' };
  const f = ficha_(ctx, a), pr = progresso_(ctx, a);
  return {
    ok: true, nome: a.nome, foto: fotoDe_(a.pin),
    resultados: resultadosDe_(a.pin, true),
    ficha: { idade: f.idade, categoriaIdade: f.categoriaIdade, sexo: f.sexo, categoriaPeso: f.categoriaPeso },
    progresso: { faixa: pr.faixa, grau: pr.grau, nomeAtual: pr.nomeAtual, pct: pr.pct, encontrado: pr.encontrado, topo: pr.topo }
  };
}

function painelAluno_(ctx, a) {
  const mes = ctx.hoje.slice(0, 7);
  return {
    nome: a.nome,
    ficha: ficha_(ctx, a),
    foto: fotoDe_(a.pin),
    progresso: progresso_(ctx, a),
    mesNome: MESES[Number(mes.slice(5, 7)) - 1],
    rankingMes: publico_(ranking_(ctx, mes), a.pin),
    rankingGeral: publico_(ranking_(ctx, ''), a.pin),
    extra: extraAluno_(ctx, a)
  };
}

