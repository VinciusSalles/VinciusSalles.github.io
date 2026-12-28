// ==== Configuração: constantes, valores padrão da aba Config, instalação (configurar) e tabela do graduômetro ====
/**
 * PRESENÇA POR QR CODE + GPS + RANKING + XP — servidor (Google Apps Script)
 * ------------------------------------------------------------------------
 * Primeira instalação:
 * 1) Crie uma Planilha Google  →  Extensões  →  Apps Script
 * 2) Apague o que estiver lá e cole este arquivo inteiro
 * 3) Selecione a função "configurar" e clique em Executar (autorize)
 * 4) Implantar → Nova implantação → App da Web
 *      Executar como: Eu   |   Quem pode acessar: Qualquer pessoa
 * 5) Copie a URL que termina em /exec e cole no index.html (API_URL)
 *
 * Já tinha instalado a versão anterior?
 *   Cole este arquivo por cima, rode "configurar" de novo (não apaga nada) e faça
 *   Implantar → Gerenciar implantações → lápis → Versão: Nova versão → Implantar.
 */

const TZ = 'America/Sao_Paulo';
const JANELA_SEG = 20;      // o QR Code muda a cada 20 segundos
const JANELAS_ACEITAS = 3;  // um código lido vale por até ~60 s (tempo do GPS responder)
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho',
               'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

const CONFIG_PADRAO = [
  ['SENHA_PROFESSOR', 'troque-esta-senha', 'Senha da tela do professor. TROQUE!'],
  ['LAT', '', 'Latitude da academia (preenchida pelo botão na tela do professor)'],
  ['LNG', '', 'Longitude da academia (preenchida pelo botão na tela do professor)'],
  ['RAIO_M', '80', 'Distância máxima, em metros, entre o aluno e a academia'],
  ['PRECISAO_MAX_M', '150', 'Recusa se o GPS do aluno estiver mais impreciso que isso (metros)'],
  ['DIAS_SEMANA', '', 'Dias com aula: 1=seg ... 7=dom. Ex.: 1,2,3,4. Vazio = todos'],
  ['HORA_INICIO', '', 'Ex.: 19:40. Vazio = sem limite'],
  ['HORA_FIM', '', 'Ex.: 21:15. Vazio = sem limite'],
  ['XP_POR_TREINO', '10', 'Quanto de XP cada treino vale na barra do aluno'],
  ['QR_FIXO', '', 'Código do QR Code impresso (gerado sozinho; use o botão na tela do professor para trocar)'],
  ['INICIO_CONTAGEM', '', 'Início do ano de treinos (dd/mm/aaaa). A partir desse dia, ranking e graduômetro só contam presenças dessa data em diante. O histórico antigo fica guardado na aba Presencas. Vazio = conta tudo'],
  ['VENCIMENTO_PADRAO', '10', 'Dia do vencimento da mensalidade de quem não tem dia próprio'],
  ['AVISO_DIAS_ANTES', '3', 'Quantos dias antes do vencimento o aluno começa a ver o lembrete'],
  ['MENSALIDADE_INICIO', '01/01/2027', 'Primeiro mês com controle de mensalidade. Vazio = controle desligado'],
  ['DIAS_SUMIDO', '10', 'Dias sem treinar para o aluno aparecer em "Sentindo falta" na tela do professor'],
  ['SENHA_SECRETARIA', '', 'Senha de quem só confirma mensalidades. Vazio = sem acesso de secretaria. Use uma diferente da do professor']
];

// Colunas da aba Alunos achadas pelo título (podem mudar de lugar; não mude o texto do título)
const COLUNAS_ALUNO = {
  venc: 'Dia do vencimento (vazio = padrão)',
  isento: 'Isento de mensalidade (S)',
  meta: 'Meta de treinos por mês (o aluno escolhe)',
  cardOk: 'Card do Instagram liberado para menor (S)'
};
const ABAS_EXTRA = {
  Avisos: ['ID', 'Aviso', 'Mostrar até', 'Criado em', 'Situação'],
  Campeonatos: ['ID', 'Data', 'Nome', 'Local', 'Inscrição até', 'Link', 'Situação'],
  Interessados: ['Campeonato', 'Código', 'Nome', 'Situação', 'Registrado em'],
  Resultados: ['ID', 'Código', 'Nome', 'Data', 'Campeonato', 'Categoria', 'Colocação', 'Situação']
};

/* ===================== Configuração inicial ===================== */

function configurar() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  const alunos = aba_(ss, 'Alunos', ['Nome', 'Código (PIN)', 'Aparelho (não mexa — apague só se o aluno trocar de celular)',
    'Faixa', 'Grau', 'Data da última graduação (dd/mm/aaaa)', 'Treinos extras (de antes do sistema)',
    'Data de nascimento (dd/mm/aaaa)', 'Sexo (M/F)', 'Peso com kimono (kg)']);
  // Colunas novas entram depois da última que já existe, sem escrever por cima de nada
  const cab = alunos.getDataRange().getValues()[0].map(function (c) { return String(c).trim(); });
  let livre = cab.length;
  Object.keys(COLUNAS_ALUNO).forEach(function (k) {
    if (cab.indexOf(COLUNAS_ALUNO[k]) < 0) alunos.getRange(1, ++livre).setValue(COLUNAS_ALUNO[k]).setFontWeight('bold');
  });
  alunos.getRange('B:C').setNumberFormat('@');
  alunos.getRange('F:F').setNumberFormat('@');
  alunos.getRange('H:I').setNumberFormat('@');
  if (alunos.getLastRow() < 2) {
    alunos.getRange(2, 1, 2, 10).setValues([
      ['Aluno Exemplo 1', '1111', '', 'Branca', 0, '', '', '22/05/1998', 'M', 79.5],
      ['Aluno Exemplo 2', '2222', '', 'Azul', 2, '', '', '10/02/1987', 'F', 61]
    ]);
  }

  const grad = aba_(ss, 'Graduacoes', ['Faixa', 'Grau', 'Treinos desde a graduação anterior',
    'Meses mínimos desde a graduação anterior (opcional)']);
  if (grad.getLastRow() < 2) aplicarGraduometro();

  const pres = aba_(ss, 'Presencas', ['Data', 'Hora', 'Nome', 'Código', 'Distância (m)', 'Precisão GPS (m)', 'Aparelho']);
  pres.getRange('A:D').setNumberFormat('@');
  pres.getRange('G:G').setNumberFormat('@');

  const tent = aba_(ss, 'Tentativas recusadas', ['Data/hora', 'Código', 'Motivo', 'Distância (m)', 'Precisão GPS (m)', 'Aparelho']);
  tent.getRange('A:B').setNumberFormat('@');
  tent.getRange('F:F').setNumberFormat('@');

  const profs = aba_(ss, 'Professores', ['Nome', 'Função', 'Faixa', 'Grau', 'Data da última graduação (dd/mm/aaaa)',
    'Data de nascimento (dd/mm/aaaa)', 'Sexo (M/F)', 'Peso com kimono (kg)', 'ID (automático, não mexa)']);
  profs.getRange('E:F').setNumberFormat('@');
  profs.getRange('I:I').setNumberFormat('@');

  const fotos = aba_(ss, 'Fotos', ['Código (PIN)', 'Foto 3x4 (não mexa — apague a linha para remover a foto)', 'Atualizada em']);
  fotos.getRange('A:A').setNumberFormat('@');
  fotos.getRange('C:C').setNumberFormat('@');

  const ped = aba_(ss, 'Pedidos', ['ID', 'Data/hora', 'Código', 'Nome', 'Distância (m)', 'Aparelho', 'Situação', 'Resolvido em']);
  ped.getRange('A:C').setNumberFormat('@');
  ped.getRange('F:H').setNumberFormat('@');

  const hist = aba_(ss, 'Historico de graduacoes', ['Data', 'Nome', 'Código', 'De', 'Para']);
  hist.getRange('A:C').setNumberFormat('@');

  // Tudo em texto: datas não mudam de formato e nada digitado vira fórmula
  aba_(ss, 'Avisos', ABAS_EXTRA.Avisos).getRange('A:E').setNumberFormat('@');
  aba_(ss, 'Campeonatos', ABAS_EXTRA.Campeonatos).getRange('A:G').setNumberFormat('@');
  aba_(ss, 'Interessados', ABAS_EXTRA.Interessados).getRange('A:E').setNumberFormat('@');
  aba_(ss, 'Resultados', ABAS_EXTRA.Resultados).getRange('A:H').setNumberFormat('@');

  const mens = aba_(ss, 'Mensalidades', ['Mês', 'Código', 'Nome', 'Situação', 'Registrado em', 'Por']);
  mens.getRange('A:F').setNumberFormat('@');

  const cfg = aba_(ss, 'Config', ['Chave', 'Valor', 'Explicação']);
  cfg.getRange('B:B').setNumberFormat('@');
  const chaves = cfg.getDataRange().getValues().map(function (l) { return String(l[0]).trim(); });
  CONFIG_PADRAO.forEach(function (l) { if (chaves.indexOf(l[0]) < 0) cfg.appendRow(l); });

  const linQr = cfg.getDataRange().getValues().findIndex(function (l) { return l[0] === 'QR_FIXO'; });
  if (linQr > 0 && !String(cfg.getRange(linQr + 1, 2).getValue()).trim()) cfg.getRange(linQr + 1, 2).setValue(novoCodigoQr_());

  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('SEGREDO')) props.setProperty('SEGREDO', Utilities.getUuid() + Utilities.getUuid());
  limparCache_();
  Logger.log('Pronto! Troque a senha na aba Config, cadastre os alunos e ajuste a aba Graduacoes.');
}

/**
 * GRADUÔMETRO — tempos mínimos da IBJJF (adulto) adaptados para 2 a 3 treinos por semana.
 * Regra: cada mês de tempo mínimo = 8 treinos (quem treina 2x/semana gradua no tempo mínimo).
 * Faixa branca (IBJJF não exige tempo): 10 meses mínimos e 96 treinos → gradua entre 10 e 12 meses.
 *   Branca → Azul: 10 meses / 96 treinos     Azul → Roxa: 24 meses / 192 treinos
 *   Roxa → Marrom: 18 meses / 144 treinos    Marrom → Preta: 12 meses / 96 treinos
 * Cada linha = [faixa, grau, treinos desde a graduação anterior, meses mínimos desde a graduação anterior]
 */
const GRADUOMETRO = [
  ['Branca', 0, '', ''],
  ['Branca', 1, 19, 2], ['Branca', 2, 19, 2], ['Branca', 3, 19, 2], ['Branca', 4, 19, 2],
  ['Azul', 0, 20, 2],
  ['Azul', 1, 40, 5], ['Azul', 2, 40, 5], ['Azul', 3, 40, 5], ['Azul', 4, 40, 5],
  ['Roxa', 0, 32, 4],
  ['Roxa', 1, 32, 4], ['Roxa', 2, 32, 4], ['Roxa', 3, 32, 4], ['Roxa', 4, 24, 3],
  ['Marrom', 0, 24, 3],
  ['Marrom', 1, 24, 3], ['Marrom', 2, 24, 3], ['Marrom', 3, 16, 2], ['Marrom', 4, 16, 2],
  ['Preta', 0, 16, 2]
];

// Rode esta função para (re)escrever a aba Graduacoes com a tabela do graduômetro.
function aplicarGraduometro() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = aba_(ss, 'Graduacoes', ['Faixa', 'Grau', 'Treinos desde a graduação anterior',
    'Meses mínimos desde a graduação anterior (opcional)']);
  const ultima = sh.getLastRow();
  if (ultima > 1) sh.getRange(2, 1, ultima - 1, 4).clearContent();
  sh.getRange(2, 1, GRADUOMETRO.length, 4).setValues(GRADUOMETRO);
  sh.getRange('F1').setValue('Graduômetro: tempos mínimos da IBJJF adaptados para 2 a 3 treinos por semana (1 mês = 8 treinos). A ordem das linhas é a ordem das graduações.');
}

function aba_(ss, nome, cabecalho) {
  const sh = ss.getSheetByName(nome) || ss.insertSheet(nome);
  sh.getRange(1, 1, 1, cabecalho.length).setValues([cabecalho]).setFontWeight('bold');
  sh.setFrozenRows(1);
  return sh;
}

