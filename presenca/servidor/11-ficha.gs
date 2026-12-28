// ==== Ficha do atleta: idade e peso pelas tabelas da IBJJF ====
/* ===================== Ficha do atleta: idade e peso (tabelas IBJJF) ===================== */

// Categoria de idade IBJJF: idade = ano atual - ano de nascimento (não importa o dia do aniversário)
const IDADES_IBJJF = [
  [4, 'Pré-Mirim 1'], [5, 'Pré-Mirim 2'], [6, 'Pré-Mirim 3'], [7, 'Mirim 1'], [8, 'Mirim 2'], [9, 'Mirim 3'],
  [10, 'Infantil 1'], [11, 'Infantil 2'], [12, 'Infantil 3'], [13, 'Infanto-Juvenil 1'], [14, 'Infanto-Juvenil 2'],
  [15, 'Infanto-Juvenil 3'], [16, 'Juvenil 1'], [17, 'Juvenil 2'], [18, 'Adulto'], [30, 'Master 1'], [36, 'Master 2'],
  [41, 'Master 3'], [46, 'Master 4'], [51, 'Master 5'], [56, 'Master 6'], [61, 'Master 7']
];

// Pesos IBJJF com kimono (kg máximo de cada categoria; null = sem limite)
const PESOS_IBJJF = {
  adultoM: [['Galo', 57.5], ['Pluma', 64], ['Pena', 70], ['Leve', 76], ['Médio', 82.3], ['Meio-Pesado', 88.3], ['Pesado', 94.3], ['Super-Pesado', 100.5], ['Pesadíssimo', null]],
  adultoF: [['Galo', 48.5], ['Pluma', 53.5], ['Pena', 58.5], ['Leve', 64], ['Médio', 69], ['Meio-Pesado', 74], ['Pesado', 79.3], ['Super-Pesado', null]],
  juvenilM: [['Galo', 53.5], ['Pluma', 58.5], ['Pena', 64], ['Leve', 69], ['Médio', 74], ['Meio-Pesado', 79.3], ['Pesado', 84.3], ['Super-Pesado', 89.3], ['Pesadíssimo', null]],
  juvenilF: [['Galo', 44.3], ['Pluma', 48.3], ['Pena', 52.5], ['Leve', 56.5], ['Médio', 60.5], ['Meio-Pesado', 65], ['Pesado', 69], ['Super-Pesado', null]]
};

function ficha_(ctx, a) {
  const f = { nascimento: '', idade: null, categoriaIdade: '', sexo: a.sexo === 'F' ? 'Feminino' : (a.sexo === 'M' ? 'Masculino' : ''),
              peso: a.peso || null, categoriaPeso: '', faixaPeso: '', avisoPeso: '' };
  if (a.nascimento) {
    const n = a.nascimento.split('-').map(Number), h = ctx.hoje.split('-').map(Number);
    f.nascimento = ('0' + n[2]).slice(-2) + '/' + ('0' + n[1]).slice(-2) + '/' + n[0];
    f.idade = h[0] - n[0] - ((h[1] < n[1] || (h[1] === n[1] && h[2] < n[2])) ? 1 : 0);
    const idadeIbjjf = h[0] - n[0];
    for (let i = 0; i < IDADES_IBJJF.length; i++) if (idadeIbjjf >= IDADES_IBJJF[i][0]) f.categoriaIdade = IDADES_IBJJF[i][1];
    if (!f.categoriaIdade) f.categoriaIdade = 'Abaixo da idade mínima';
  }
  if (f.peso) {
    if (!a.sexo) f.avisoPeso = 'Preencha o sexo para calcular a categoria de peso.';
    else if (f.idade === null) f.avisoPeso = 'Preencha a data de nascimento para calcular a categoria de peso.';
    else {
      const idadeIbjjf = Number(ctx.hoje.slice(0, 4)) - Number(a.nascimento.slice(0, 4));
      const tabela = idadeIbjjf >= 18 ? PESOS_IBJJF['adulto' + a.sexo] : (idadeIbjjf >= 16 ? PESOS_IBJJF['juvenil' + a.sexo] : null);
      if (!tabela) f.avisoPeso = 'Categorias de peso infantis não estão no sistema.';
      else {
        let ant = null;
        for (let i = 0; i < tabela.length; i++) {
          const max = tabela[i][1];
          if (max === null || f.peso <= max) {
            f.categoriaPeso = tabela[i][0];
            f.faixaPeso = ant === null ? 'até ' + kg_(max) : (max === null ? 'acima de ' + kg_(ant) : kg_(ant + 0.1) + ' a ' + kg_(max));
            break;
          }
          ant = max;
        }
      }
    }
  }
  return f;
}

function kg_(n) { return String(Math.round(n * 10) / 10).replace('.', ',') + ' kg'; }
function num_(v) { const n = Number(String(v == null ? '' : v).replace(',', '.').replace(/[^\d.]/g, '')); return isFinite(n) && n > 0 ? n : 0; }

function nomeGrad_(faixa, grau) { return grau > 0 ? faixa + ' ' + grau + 'º grau' : 'Faixa ' + faixa; }

function norm_(s) {
  return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/^faixa\s+/, '').replace(/\s+/g, ' ').trim();
}

function diasEntre_(de, ate) {
  const a = de.split('-').map(Number), b = ate.split('-').map(Number);
  return Math.max(0, Math.round((Date.UTC(b[0], b[1] - 1, b[2]) - Date.UTC(a[0], a[1] - 1, a[2])) / 86400000));
}

function mesesEntre_(de, ate) {
  const a = de.split('-').map(Number), b = ate.split('-').map(Number);
  let m = (b[0] - a[0]) * 12 + (b[1] - a[1]);
  if (b[2] < a[2]) m--;
  return Math.max(0, m);
}

