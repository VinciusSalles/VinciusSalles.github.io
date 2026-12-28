// Tela do aluno ao ler o QR Code: confirma a presença com GPS
import { $, aparelho, api, guardado, ls, mostrar, msg, posicao } from './base.js?v=202612282220';
import { painelAluno } from './ficha.js?v=202612282220';
import { aoDigitar } from './inicio.js?v=202612282220';

/* ---------------- ALUNO ---------------- */
export const token = new URLSearchParams(location.search).get('t');

// Mostra a ficha do aluno na tela do QR antes mesmo de confirmar a presença
export async function fichaNaTelaDoQr(){
  const pin = $('pin').value.trim();
  if (pin.length < 4 || $('btnPresenca').textContent === 'Presença confirmada') return;
  const ant = guardado('presenca_ficha');
  if (ant && ant.pin === pin && !$('painelAluno').childElementCount) painelAluno($('painelAluno'), ant.r);
  try {
    const r = await api({ acao:'progresso', pin: pin, aparelho: aparelho() });
    if (r.ok) painelAluno($('painelAluno'), r);
    else $('painelAluno').textContent = '';
  } catch(e){}
}

export function telaAluno(){
  mostrar('vAluno');
  const salvo = ls.get('presenca_pin');
  if (salvo){ $('pin').value = salvo; fichaNaTelaDoQr(); }
  aoDigitar($('pin'), fichaNaTelaDoQr);
  $('btnPresenca').addEventListener('click', async () => {
    const pin = $('pin').value.trim();
    const m = $('msgAluno');
    $('msgLembrete').className = 'msg';
    if (!pin){ msg(m, 'erro', 'Digite o seu código.'); return; }
    const b = $('btnPresenca'); b.disabled = true; b.textContent = 'Conferindo localização…';
    try {
      const pos = await posicao();
      b.textContent = 'Registrando…';
      const r = await api({ acao:'presenca', t: token, pin: pin, aparelho: aparelho(),
        lat: pos.coords.latitude, lng: pos.coords.longitude, prec: pos.coords.accuracy });
      if (r.ok){
        ls.set('presenca_pin', pin);
        msg(m, 'ok', r.repetido ? 'Sua presença já estava registrada hoje às ' + r.hora + '.' : 'Registrada às ' + r.hora + '. Bom treino!', 'Oss, ' + r.nome + '!');
        b.textContent = 'Presença confirmada';
        if (r.lembrete) msg($('msgLembrete'), 'lembrete', r.lembrete);
        painelAluno($('painelAluno'), r);
        return;
      }
      msg(m, 'erro', r.erro || 'Não foi possível registrar.', 'Não registrado');
    } catch(e){
      msg(m, 'erro', e.message || 'Sem conexão. Tente de novo.', 'Não registrado');
    }
    b.disabled = false; b.textContent = 'Tentar de novo';
  });
}
