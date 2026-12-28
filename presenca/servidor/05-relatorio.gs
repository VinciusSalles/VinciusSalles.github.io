// ==== Relatório mensal de presença (professor) ====
/* ---------- Relatório mensal de presença (professor) ---------- */
// Todos os alunos com os treinos do mês, do que mais treinou para o que menos treinou (quem não veio fica no fim).
// Lê o histórico completo da aba (vale também para meses antes da virada do ano).
function acaoRelatorio_(p) {
  exigeSenha_(p);
  const ctx = carregar_();
  const mes = /^\d{4}-\d{2}$/.test(String(p.mes || '')) ? String(p.mes) : ctx.hoje.slice(0, 7);
  const sh = planilha_('Presencas'), ult = sh.getLastRow();
  const dias = {}, porPin = {}, meses = {};
  meses[ctx.hoje.slice(0, 7)] = true;
  if (ult > 1) {
    const v = sh.getRange(2, 1, ult - 1, 4).getValues();
    for (let i = 0; i < v.length; i++) {
      const d = fmtData_(v[i][0]), pin = String(v[i][3] || '').trim();
      if (!d || !pin || d.length < 10) continue;
      meses[d.slice(0, 7)] = true;
      if (d.slice(0, 7) !== mes) continue;
      dias[d] = true;
      (porPin[pin] = porPin[pin] || {})[d] = true;
    }
  }
  const diasAula = Object.keys(dias).length;
  const alunos = ctx.alunos.map(function (a) {
    const ds = Object.keys(porPin[a.pin] || {}).sort();
    return { pin: a.pin, nome: a.nome, faixa: a.faixa, grau: a.grau, treinos: ds.length,
             dias: ds.map(function (d) { return Number(d.slice(8, 10)); }),
             pct: diasAula ? Math.round(100 * ds.length / diasAula) : 0 };
  }).sort(function (x, y) { return y.treinos - x.treinos || x.nome.localeCompare(y.nome, 'pt-BR'); });
  const total = alunos.reduce(function (s, a) { return s + a.treinos; }, 0);
  return {
    ok: true, mes: mes, mesNome: MESES[Number(mes.slice(5, 7)) - 1] + ' de ' + mes.slice(0, 4),
    diasAula: diasAula, totalPresencas: total,
    media: alunos.length ? Math.round(10 * total / alunos.length) / 10 : 0,
    semTreino: alunos.filter(function (a) { return !a.treinos; }).length,
    meses: Object.keys(meses).sort(), alunos: alunos
  };
}

