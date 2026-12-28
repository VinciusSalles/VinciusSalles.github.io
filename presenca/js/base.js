// Base: atalhos, memória do celular, servidor (api), mensagens, GPS e troca de telas
import { API_URL } from './config.js?v=202612282101';


export const $ = id => document.getElementById(id);
export const ls = {
  get(k){ try { return localStorage.getItem(k); } catch(e){ return null; } },
  set(k,v){ try { localStorage.setItem(k,v); } catch(e){} },
  del(k){ try { localStorage.removeItem(k); } catch(e){} }
};
// Última resposta guardada no celular, para a tela aparecer na hora enquanto o servidor responde
export const guardado = k => { try { return JSON.parse(ls.get(k) || 'null'); } catch(e){ return null; } };
export const guardar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} };
// Fichas abertas ficam guardadas no celular para abrir na hora da próxima vez (se a memória encher, limpa as antigas)
export const guardarFicha = (k, v) => {
  const txt = JSON.stringify(v);
  try { localStorage.setItem(k, txt); return; } catch(e){}
  try {
    Object.keys(localStorage).filter(x => /^presenca_(f[px]|rel)_/.test(x)).forEach(x => localStorage.removeItem(x));
    localStorage.setItem(k, txt);
  } catch(e){}
};
export const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
export const plural = (n, um, varios) => n + ' ' + (n === 1 ? um : varios);

export async function api(params){
  if (API_URL.indexOf('https://') !== 0) throw new Error('O site ainda não foi ligado à planilha (API_URL).');
  const r = await fetch(API_URL + '?' + new URLSearchParams(params).toString());
  return r.json();
}

export async function apiPost(dados){
  if (API_URL.indexOf('https://') !== 0) throw new Error('O site ainda não foi ligado à planilha (API_URL).');
  const r = await fetch(API_URL, { method: 'POST', body: JSON.stringify(dados) });
  return r.json();
}

export function msg(alvo, tipo, texto, titulo){
  alvo.className = 'msg ' + tipo;
  alvo.textContent = '';
  if (titulo) alvo.appendChild(el('span', 'grande', titulo));
  alvo.appendChild(document.createTextNode(texto));
}

export function posicao(){
  return new Promise((ok, falha) => {
    if (!navigator.geolocation) return falha(new Error('Este navegador não tem localização.'));
    navigator.geolocation.getCurrentPosition(ok, e => {
      const t = {1:'Você não permitiu a localização. Libere nas configurações do navegador e tente de novo.',
                 2:'Não foi possível achar sua localização. Ligue o GPS.',
                 3:'O GPS demorou demais. Tente de novo.'};
      falha(new Error(t[e.code] || 'Erro de localização.'));
    }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
  });
}

export function aparelho(){
  let id = ls.get('presenca_aparelho');
  if (!id){
    id = (crypto.randomUUID ? crypto.randomUUID() : (Date.now().toString(36) + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2)));
    ls.set('presenca_aparelho', id);
  }
  return id;
}

export function mostrar(v){ ['vAluno','vLogin','vProf','vInicio','vFichaProf','vCartaz','vSec'].forEach(x => $(x).classList.toggle('oculto', x !== v)); }

export const dataBr = d => d ? d.split('-').reverse().join('/') : '';
export const bot = (cls, txt, ao) => { const b = el('button', cls, txt); b.type = 'button'; if (ao) b.addEventListener('click', ao); return b; };
// Rótulo com o campo dentro
export function campo(rot, tipo, nome, mais){
  const l = el('label', '', rot), i = el(tipo === 'select' || tipo === 'textarea' ? tipo : 'input');
  if (i.tagName === 'INPUT') i.type = tipo;
  i.name = nome; Object.assign(i, mais || {}); l.appendChild(i); return l;
}
