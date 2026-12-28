// ==== Painel da academia: quem está ativo, perfil da turma e frequência (professor) ====
// Só lê o que já existe (abas Alunos e Presencas). As contas e os filtros são feitos no site.
function acaoPainel_(p) {
  exigeSenha_(p);
  const ctx = carregar_(), desde = somaMes_(ctx.hoje.slice(0, 7), -5) + '-01', aulas = diasDeAula_(ctx);
  return {
    ok: true, hoje: ctx.hoje, primeira: aulas[0] || '', aulas: aulas.filter(function (d) { return d >= desde; }),
    alunos: ctx.alunos.map(function (a) {
      return { pin: a.pin, nome: a.nome, faixa: a.faixa || 'Branca', idade: ficha_(ctx, a).idade,
               entrada: (ctx.entrada || {})[a.pin] || '', ultimo: (ctx.ultimo || {})[a.pin] || '',
               dias: Object.keys((ctx.datas || {})[a.pin] || {}).filter(function (d) { return d >= desde; }).sort() };
    })
  };
}
