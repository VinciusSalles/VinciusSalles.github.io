// ==== Presença do aluno pelo QR Code e "minha ficha" ====
/* ---------- Aluno registra presença ---------- */

function acaoPresenca_(p) {
  const r = registrarPresenca_(p);
  if (r.ok) {
    const ctx = carregar_();
    const a = acharAluno_(ctx, r.pin);
    if (a) {
      Object.assign(r, painelAluno_(ctx, a));
      // Só aqui: nesta altura o celular e o local já foram conferidos. Não vai para a ficha nem para o ranking.
      r.lembrete = lembreteMensalidade_(ctx, a);
    }
  }
  delete r.pin;
  return r;
}

function registrarPresenca_(p) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const cfg = lerConfig_();
    const pin = String(p.pin || '').trim();
    const ap = String(p.aparelho || '').trim();
    const lat = Number(p.lat), lng = Number(p.lng), prec = Math.round(Number(p.prec));
    let dist = '';

    const recusa = function (motivo) {
      planilha_('Tentativas recusadas').appendRow([agora_('yyyy-MM-dd HH:mm:ss'), pin, motivo, dist, isFinite(prec) ? prec : '', ap]);
      try {
        const cache = CacheService.getScriptCache(), chave = 'rec:' + agora_('yyyy-MM-dd'), v = cache.get(chave);
        if (v !== null) cache.put(chave, String(Number(v) + 1), 21600);
      } catch (e) {}
      return { ok: false, erro: motivo };
    };

    if (!pin) return { ok: false, erro: 'Digite o seu código.' };
    if (ap.length < 10) return recusa('Celular não identificado. Abra o link no navegador normal (Chrome/Safari).');
    if (!tokenValido_(String(p.t || ''))) return recusa('QR Code vencido. Leia o código na tela de novo.');
    if (!dentroDoHorario_(cfg)) return recusa('Fora do horário da aula.');
    if (!cfg.LAT || !cfg.LNG) return { ok: false, erro: 'O professor ainda não definiu o local da aula.' };
    if (!isFinite(lat) || !isFinite(lng) || !isFinite(prec)) return recusa('Localização não recebida.');

    dist = Math.round(distanciaM_(lat, lng, Number(cfg.LAT), Number(cfg.LNG)));
    if (prec > Number(cfg.PRECISAO_MAX_M || 150)) {
      return recusa('GPS impreciso (±' + prec + ' m). Ative a "localização precisa", chegue perto de uma janela e tente de novo.');
    }
    if (dist > Number(cfg.RAIO_M || 80)) return recusa('Você está a ' + dist + ' m do local da aula.');

    // Aluno e celular
    const shA = planilha_('Alunos');
    const dados = shA.getDataRange().getValues();
    let linha = -1;
    for (let i = 1; i < dados.length; i++) {
      if (String(dados[i][1]).trim() === pin) { linha = i; break; }
    }
    if (linha < 0) return recusa('Código de aluno não encontrado.');
    const nome = String(dados[linha][0]);
    const apSalvo = String(dados[linha][2] || '').trim();

    if (apSalvo && apSalvo !== ap) {
      return recusa('Seu código está ligado a outro celular. Fale com o professor.');
    }
    for (let i = 1; i < dados.length; i++) {
      if (i !== linha && String(dados[i][2] || '').trim() === ap) {
        return recusa('Este celular já pertence a outro aluno (' + String(dados[i][0]) + ').');
      }
    }
    if (!apSalvo) shA.getRange(linha + 1, 3).setValue(ap);

    // Já registrou hoje? A aba só cresce no fim, então basta olhar as últimas linhas
    // (antes lia a aba inteira: ficava mais lento a cada treino registrado)
    const hoje = agora_('yyyy-MM-dd');
    const shP = planilha_('Presencas');
    const ult = shP.getLastRow();
    if (ult > 1) {
      const qtd = Math.min(ult - 1, 300);
      const pres = shP.getRange(ult - qtd + 1, 1, qtd, 4).getValues();
      for (let i = pres.length - 1; i >= 0; i--) {
        const d = fmtData_(pres[i][0]);
        if (d && d < hoje) break;   // chegou nos dias anteriores
        if (d === hoje && String(pres[i][3]).trim() === pin) {
          if (!apSalvo) ctxNovaPresenca_(null, ap, pin);   // só registra o celular novo na memória
          return { ok: true, nome: nome, hora: fmtHora_(pres[i][1]), repetido: true, pin: pin };
        }
      }
    }

    const hora = agora_('HH:mm');
    shP.appendRow([hoje, hora, nome, pin, dist, prec, ap]);
    ctxNovaPresenca_({ data: hoje, hora: hora, nome: nome, pin: pin, dist: dist }, apSalvo ? '' : ap);
    return { ok: true, nome: nome, hora: hora, pin: pin };
  } finally {
    lock.releaseLock();
  }
}

/* ---------- Aluno vê o próprio progresso ---------- */

function acaoProgresso_(p) {
  const pin = String(p.pin || '').trim();
  if (!pin) return { ok: false, erro: 'Digite o seu código.' };
  const ctx = carregar_();
  const a = acharAluno_(ctx, pin);
  if (!a) return { ok: false, erro: 'Código de aluno não encontrado.' };
  // Ver a ficha é liberado em qualquer aparelho; a trava do celular vale para presença e foto
  return Object.assign({ ok: true }, painelAluno_(ctx, a));
}

/* ---------- Professor ---------- */

