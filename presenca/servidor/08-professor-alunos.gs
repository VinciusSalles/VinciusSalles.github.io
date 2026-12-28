// ==== Ações do professor sobre alunos e professores: liberar celular, professores, QR fixo, ficha, graduar ====
function acaoLiberarCelular_(p) {
  exigeSenha_(p);
  const ctx = carregarDaPlanilha_();
  const a = acharAluno_(ctx, String(p.pin || '').trim());
  if (!a) throw new Error('Aluno não encontrado.');
  planilha_('Alunos').getRange(a.linha, 3).setValue('');
  limparCache_();
  return { ok: true, nome: a.nome, tinha: !!a.aparelho };
}

// Professores da equipe: aparecem para os alunos (sem data de nascimento e sem peso exato).
// Cada um ganha um ID (P01, P02...) só para guardar a foto; professor não marca presença.
function lerProfessores_() {
  let lista = cacheLer_('prof');
  if (lista) return lista;
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Professores');
  const dados = sh ? sh.getDataRange().getValues() : [];
  const hoje = agora_('yyyy-MM-dd');
  let maior = 0;
  for (let i = 1; i < dados.length; i++) { const m = String(dados[i][8] || '').match(/^P(\d+)$/); if (m) maior = Math.max(maior, Number(m[1])); }
  lista = [];
  for (let i = 1; i < dados.length; i++) {
    const nome = String(dados[i][0] || '').trim();
    if (!nome) continue;
    let id = String(dados[i][8] || '').trim();
    if (!/^P\d+$/.test(id)) { id = 'P' + ('0' + (++maior)).slice(-2); sh.getRange(i + 1, 9).setValue(id); }
    const faixa = String(dados[i][2] || '').trim(), grau = int_(dados[i][3]);
    const a = { nascimento: parseData_(dados[i][5]), sexo: String(dados[i][6] || '').trim().toUpperCase().charAt(0), peso: num_(dados[i][7]) };
    const f = ficha_({ hoje: hoje }, a);
    lista.push({ id: id, nome: nome, funcao: String(dados[i][1] || '').trim() || 'Professor', faixa: faixa, grau: grau,
                 graduacao: faixa ? nomeGrad_(faixa, grau) : '', desde: parseData_(dados[i][4]),
                 idade: f.idade, categoriaIdade: f.categoriaIdade, categoriaPeso: f.categoriaPeso, sexo: f.sexo,
                 nascimento: f.nascimento, peso: f.peso, faixaPeso: f.faixaPeso, foto: fotoDe_(id) });
  }
  cacheGravar_('prof', lista);
  return lista;
}

function acaoProfessores_(p) {
  const lista = lerProfessores_();
  const ehProf = !!p.senha && String(p.senha) === String(lerConfig_().SENHA_PROFESSOR || '');
  return { ok: true, professores: lista.map(function (x) {
    if (ehProf) return x;
    const o = Object.assign({}, x); delete o.nascimento; delete o.peso; delete o.faixaPeso; delete o.desde; return o;
  }) };
}

// QR Code impresso: devolve o código fixo (e gera um novo se o professor pedir)
function acaoQrFixo_(p) {
  exigeSenha_(p);
  const sh = planilha_('Config');
  const dados = sh.getDataRange().getValues();
  let linha = -1;
  for (let i = 1; i < dados.length; i++) if (dados[i][0] === 'QR_FIXO') { linha = i + 1; break; }
  if (linha < 0) { sh.appendRow(['QR_FIXO', '', 'Código do QR Code impresso']); linha = sh.getLastRow(); }
  let cod = String(sh.getRange(linha, 2).getValue() || '').trim();
  if (!cod || String(p.novo) === '1') { cod = novoCodigoQr_(); sh.getRange(linha, 2).setValue(cod); limparCache_(); }
  const cfg = lerConfigDaPlanilha_();
  return { ok: true, codigo: cod, horario: { dias: cfg.DIAS_SEMANA || '', inicio: fmtHora_(cfg.HORA_INICIO), fim: fmtHora_(cfg.HORA_FIM) } };
}

// Ficha completa de um aluno para o professor (com foto e graduômetro)
function acaoFichaProf_(p) {
  exigeSenha_(p);
  const ctx = carregar_();
  const a = acharAluno_(ctx, String(p.pin || '').trim());
  if (!a) throw new Error('Aluno não encontrado.');
  return Object.assign({ ok: true, pin: a.pin, desde: a.desde }, painelAluno_(ctx, a));
}

function acaoGraduar_(p) {
  exigeSenha_(p);
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const ctx = carregarDaPlanilha_();
    const a = acharAluno_(ctx, String(p.pin || '').trim());
    if (!a) throw new Error('Aluno não encontrado.');
    const idx = indiceGrad_(ctx.grads, a);
    if (idx < 0) throw new Error('A graduação atual de ' + a.nome + ' não está na aba Graduacoes.');
    const atual = ctx.grads[idx], prox = ctx.grads[idx + 1];
    if (!prox) throw new Error(a.nome + ' já está na última graduação da tabela.');
    // Nova faixa/grau, data de hoje e zera os treinos extras: a barra recomeça.
    planilha_('Alunos').getRange(a.linha, 4, 1, 4).setValues([[prox.faixa, prox.grau, agora_('dd/MM/yyyy'), '']]);
    limparCache_();
    planilha_('Historico de graduacoes').appendRow([agora_('yyyy-MM-dd'), a.nome, a.pin,
      nomeGrad_(atual.faixa, atual.grau), nomeGrad_(prox.faixa, prox.grau)]);
    limparExtra_();
    return { ok: true, nome: a.nome, nova: nomeGrad_(prox.faixa, prox.grau) };
  } finally {
    lock.releaseLock();
  }
}

