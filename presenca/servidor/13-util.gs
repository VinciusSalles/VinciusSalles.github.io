// ==== Utilitários: segredo, token, horário, distância, configuração, datas ====
/* ===================== Utilitários ===================== */

let segredoMemo_ = null;   // lido uma vez por requisição (ler a cada uso deixava tudo lento)
function segredo_() {
  if (segredoMemo_) return segredoMemo_;
  const s = PropertiesService.getScriptProperties().getProperty('SEGREDO');
  if (!s) throw new Error('Rode a função "configurar" antes de usar.');
  segredoMemo_ = s;
  return s;
}

function tokenPara_(janela) {
  const sig = Utilities.computeHmacSha256Signature('qr:' + janela, segredo_());
  return Utilities.base64EncodeWebSafe(sig).replace(/=+$/, '').slice(0, 16);
}

function novoCodigoQr_() {
  return 'A' + Utilities.getUuid().replace(/-/g, '').slice(0, 15).toUpperCase();
}

function tokenValido_(t) {
  if (!t) return false;
  const fixo = String(lerConfig_().QR_FIXO || '').trim();
  if (fixo && t === fixo) return true;   // QR Code impresso na academia
  const j = Math.floor(Date.now() / 1000 / JANELA_SEG);
  for (let k = 0; k < JANELAS_ACEITAS; k++) if (tokenPara_(j - k) === t) return true;
  return false;
}

function dentroDoHorario_(cfg) {
  const dias = String(cfg.DIAS_SEMANA || '').replace(/\s/g, '');
  if (dias && dias.split(',').indexOf(agora_('u')) < 0) return false;
  const h = agora_('HH:mm');
  const ini = fmtHora_(cfg.HORA_INICIO), fim = fmtHora_(cfg.HORA_FIM);
  if (ini && h < ini) return false;
  if (fim && h > fim) return false;
  return true;
}

function distanciaM_(lat1, lng1, lat2, lng2) {
  const R = 6371000, rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad, dLng = (lng2 - lng1) * rad;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function lerConfig_() {
  const guardado = cacheLer_('cfg');
  if (guardado) return guardado;
  const cfg = lerConfigDaPlanilha_();
  cacheGravar_('cfg', cfg);
  return cfg;
}

function lerConfigDaPlanilha_() {
  const dados = planilha_('Config').getDataRange().getValues();
  const cfg = {};
  for (let i = 1; i < dados.length; i++) {
    const v = dados[i][1];
    // Data completa (ex.: INICIO_CONTAGEM) vira aaaa-mm-dd; célula só de hora (HORA_INICIO) vira HH:mm
    cfg[String(dados[i][0]).trim()] = v instanceof Date
      ? Utilities.formatDate(v, TZ, v.getFullYear() > 1900 ? 'yyyy-MM-dd' : 'HH:mm')
      : String(v).trim();
  }
  return cfg;
}

function planilha_(nome) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(nome);
  if (!sh) throw new Error('Aba "' + nome + '" não existe. Rode a função "configurar" no Apps Script.');
  return sh;
}

function int_(v) {
  const n = parseInt(String(v == null ? '' : v).replace(/[^\d-]/g, ''), 10);
  return isFinite(n) ? n : 0;
}
// Telefone brasileiro com DDD, no formato do WhatsApp (55 + DDD + número). Incompleto = vazio
function foneBr_(v) {
  let n = String(v == null ? '' : v).replace(/\D/g, '').replace(/^0+/, '');
  if (n.length === 10 || n.length === 11) n = '55' + n;
  return /^55\d{10,11}$/.test(n) ? n : '';
}
function intOuNulo_(v) { return String(v == null ? '' : v).trim() === '' ? null : int_(v); }

function parseData_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, TZ, 'yyyy-MM-dd');
  const s = String(v || '').trim();
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return m[1] + '-' + m[2] + '-' + m[3];
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/);
  if (m) return (m[3].length === 2 ? '20' + m[3] : m[3]) + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
  return '';
}

function agora_(formato) { return Utilities.formatDate(new Date(), TZ, formato); }
function fmtData_(v) { return v instanceof Date ? Utilities.formatDate(v, TZ, 'yyyy-MM-dd') : String(v).trim(); }
function fmtHora_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, TZ, 'HH:mm');
  const m = String(v || '').trim().match(/^(\d{1,2}):(\d{2})/);
  return m ? ('0' + m[1]).slice(-2) + ':' + m[2] : '';
}

