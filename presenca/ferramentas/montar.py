"""Monta o sistema a partir dos blocos.

1. Junta os blocos do servidor (servidor/*.gs, em ordem) no código único da página codigo.html,
   que é o que se cola no Apps Script.
2. Atualiza o número de versão (?v=) do site, para o celular não misturar arquivos velhos e novos.

Uso:  python3 presenca/ferramentas/montar.py
"""
import glob, html, os, re, time

PASTA = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def montar_servidor():
    blocos = sorted(glob.glob(os.path.join(PASTA, 'servidor', '*.gs')))
    codigo = '\n\n'.join(open(b, encoding='utf-8').read().rstrip('\n') for b in blocos) + '\n'
    pag = os.path.join(PASTA, 'codigo.html')
    s = open(pag, encoding='utf-8').read()
    ini = s.index('<textarea id="t" readonly>') + len('<textarea id="t" readonly>')
    fim = s.index('</textarea>', ini)
    open(pag, 'w', encoding='utf-8').write(s[:ini] + html.escape(codigo, quote=False) + s[fim:])
    return len(blocos), codigo

def carimbar_versao():
    v = time.strftime('%Y%m%d%H%M')
    arqs = [os.path.join(PASTA, 'index.html')] + glob.glob(os.path.join(PASTA, 'js', '*.js'))
    for a in arqs:
        s = open(a, encoding='utf-8').read()
        n = re.sub(r'(\.(?:js|css))\?v=\d+', r'\1?v=' + v, s)
        if n != s: open(a, 'w', encoding='utf-8').write(n)
    return v

if __name__ == '__main__':
    n, codigo = montar_servidor()
    v = carimbar_versao()
    print(f'Servidor: {n} blocos juntados ({len(codigo)} caracteres) em codigo.html')
    print(f'Site: versão {v}')
