#!/usr/bin/env python3
"""Aplica a camada de design sobre a BASE (versão ao vivo do app) e gera dist/inspecoes-ssma*.html.
As bases em inspecao/original/ nunca são modificadas: são os pontos de restauração.
uso: python3 build.py [arquivo-base]   (padrão: original/ao-vivo-2026-12-03-dala.html)"""
import re, pathlib, json, sys, os
R = pathlib.Path(__file__).resolve().parent.parent
BASE = R/(sys.argv[1] if len(sys.argv) > 1 else 'original/ao-vivo-2026-12-03-dala.html')
raw = BASE.read_text(encoding='utf8')
# o artefato vem embrulhado num documento-esqueleto: extrai só a página real
i = raw.index('<!doctype html>\n<html lang="pt-BR">')
orig = raw[i:]
orig = orig[:orig.index('</html>', orig.rindex('</script>')) + 7] + '\n'
D = R/'design'

# ---- ícones Lucide (ISC) embutidos: só os que usamos ----
ICONS = ['menu','search','bell','settings','chevron-left','chevron-right','chevron-down','layout-dashboard','list-checks','plus',
 'message-square-text','circle-user-round','sun','moon','monitor','log-out','type','panel-left-close','bone','circle','lock','check','circle-check','x',
 'triangle-alert','file-text','paperclip','graduation-cap','calendar','megaphone','alarm-clock','user','ban','file-pen','hourglass','hard-hat','pin',
 'chart-column','message-square','camera','pencil','trash-2','save','link','map-pin','timer','id-card','book-open','calculator','ruler',
 'message-circle','tag','undo-2','trending-down','trending-up','image','folder','star','zap','square-check','shield-check',
 'banknote','trophy','table','list','target','layout-list','columns-3','download','printer','eye','square-pen','arrow-right']
lucide = pathlib.Path('/tmp/lucide/package/icons')
if not lucide.exists():
    sys.exit('Baixe o pacote: npm pack lucide-static@0.468.0 && mkdir -p /tmp/lucide && tar xzf lucide-static-*.tgz -C /tmp/lucide')
LUC = {}
for n in ICONS:
    f = lucide/f'{n}.svg'
    if not f.exists(): print('ícone ausente:', n); continue
    inner = re.search(r'>\s*(<(?:path|circle|rect|line|polyline|polygon|ellipse).*)</svg>', f.read_text(), re.S).group(1)
    LUC[n] = re.sub(r'\s+', ' ', inner).strip()
ATTR = 'fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"'
def icon(n): return f'<svg viewBox="0 0 24 24" {ATTR} aria-hidden="true" focusable="false">{LUC[n]}</svg>'

shell = (D/'shell.html').read_text(encoding='utf8')
shell = re.sub(r'\{\{icon:([\w-]+)\}\}', lambda m: icon(m.group(1)), shell)

# 0) correções pontuais da base (cada uma deve casar exatamente 1 vez)
PATCHES = [
  ('["aet",IC.find,"AET"', '["aet",S(\'<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>\'),"AET"',
   'aba AET da Ergonomia exibia "undefined" (IC.find nunca foi definido)'),
]
for old, new, why in PATCHES:
    assert orig.count(old) == 1, f'remendo não casa 1x: {why}'
    orig = orig.replace(old, new)
# o bloco "Liquid Glass" (menus de vidro) sai: o menu passa a ser sólido (decisão do dono do app)
g = re.search(r'/\* ===== Redesign dos menus · Liquid Glass.*?(?=</style>)', orig, re.S)
if g: orig = orig.replace(g.group(0), '')

# o bloco "Dala" (Painel geral preto) sai: o painel segue o mesmo padrão claro do resto do app (decisão do dono)
d = re.search(r'<style id="dala-painel">.*?</style>\n?', orig, re.S)
assert d, 'bloco dala-painel não encontrado'
orig = orig.replace(d.group(0), '')
# 1) normaliza o CSS da base: poucos tamanhos, pesos 400/500/600, sem caixa-alta espaçada, raios e sombras contidos
a = orig.index('<style>') + 7; b = orig.index('</style>')
css = orig[a:b]
def snap_size(v):
    v = float(v)
    for lim, to in [(12.4, 12), (13.9, 13), (15.4, 14), (17.4, 16), (23, 20), (36, 28)]:
        if v <= lim: return to
    return 40
css = re.sub(r'(font-size:\s*)([\d.]+)px', lambda m: f'{m.group(1)}{snap_size(m.group(2))}px', css)
def fix_short(m):                                   # atalho "font:" (peso e tamanho)
    s = re.sub(r'\b(\d+(?:\.\d+)?)px', lambda x: f'{snap_size(x.group(1))}px', m.group(0), count=1)
    return re.sub(r'\b[78]00\b', '600', re.sub(r'\b600\b', '500', s))
css = re.sub(r'(?<![-\w])font:\s*[^;}]*\d+px[^;}]*', fix_short, css)
css = re.sub(r'(font-weight:\s*)600\b', r'\g<1>500', css)           # 600 original vira 500 (primeiro, para não colidir)
css = re.sub(r'(font-weight:\s*)(?:700|800)\b', r'\g<1>600', css)   # 700 e 800 viram 600
css = css.replace('text-transform:uppercase', 'text-transform:none')
css = re.sub(r'letter-spacing:\s*(?:\.\d+|\d+(?:\.\d+)?)(?:em|px)', 'letter-spacing:0', css)
css = re.sub(r'box-shadow:[^;}]*', 'box-shadow:none', css)
RAD = {'999px': '8px', '20px': '12px', '18px': '12px', '16px': '12px', '14px': '12px', '10px': '8px', '9px': '8px'}
css = re.sub(r'(border-radius:\s*)([^;}]+)', lambda m: m.group(1) + re.sub(r'\b\d+px', lambda x: RAD.get(x.group(0), x.group(0)), m.group(2)), css)
css = css.replace('"Barlow Condensed"', '"Public Sans"').replace('"Barlow"', '"Public Sans"')
orig = orig[:a] + css + orig[b:]
out = orig
# 2) fontes: uma família só (Public Sans)
out = out.replace('family=Barlow:wght@400;500;600;700&family=Barlow+Condensed:wght@600;700', 'family=Public+Sans:wght@400;500;600&family=Sora:wght@500;600')
head, body = out.split('<body>', 1)
# 3) camada de design depois do CSS original
GUI = os.environ.get('GLASSUI') == '1'   # prévia: Liquid Glass UI (bilalgursen) aplicado aos elementos do app
LG = os.environ.get('LIQUIDGLASS') == '1'   # prévia: biblioteca Liquid Glass (WebGL) no shell
IDENT = os.environ.get('IDENTIDADE') == '1'   # prévia da identidade azul-marinho + verde (não publica)
css_new = (D/'tokens.css').read_text(encoding='utf8') + '\n' + (D/'componentes.css').read_text(encoding='utf8') + '\n' + (D/'dashboard.css').read_text(encoding='utf8')
if IDENT: css_new += '\n' + (D/'identidade.css').read_text(encoding='utf8')
MOD = os.environ.get('MODERNO') == '1'
NEON = os.environ.get('NEON') == '1'
if NEON: css_new += '\n' + (D/'neon.css').read_text(encoding='utf8')
if MOD: css_new += '\n' + (D/'moderno.css').read_text(encoding='utf8')
head = head.replace('</head>', '<style id="camada-design">\n'+css_new+'\n</style>\n</head>')
# 4) shell novo: do <header class="top"> até o fim do <nav class="nav">…</nav>
a = body.index('<header class="top">'); b = body.index('</nav>', a) + len('</nav>')
body = body[:a] + shell + body[b:]
# 5) JS da camada de interface ao final do app
luc_js = '<script>window.__LUC=' + json.dumps(LUC, ensure_ascii=False) + ';</script>\n'
shell_js = '<script>\n' + (D/'shell.js').read_text(encoding='utf8') + '\n</script>\n<script>\n' + (D/'dashboard.js').read_text(encoding='utf8') + '\n</script>\n' + (('<script>\n' + (D/'identidade.js').read_text(encoding='utf8') + '\n</script>\n') if IDENT else '') + (('<script>\n' + (D/'moderno.js').read_text(encoding='utf8') + '\n</script>\n') if (MOD or NEON) else '')
if GUI:
    luc_js += '<script>\n' + (R/'glass-ui/dist/glass-ilhas.js').read_text(encoding='utf8').replace('</script','<\\/script') + '\n</script>\n'
if LG:
    lg = (D/'vendor/liquidglass.bundle.js').read_text(encoding='utf8') + '\nwindow.__LG={LiquidGlass};\n' + (D/'liquidglass-camada.js').read_text(encoding='utf8')
    luc_js += '<script type="module">\n' + lg.replace('</script', '<\\/script') + '\n</script>\n'
last = body.rindex('</body>')
body = body[:last] + luc_js + shell_js + body[last:]
out = head + '<body>' + body
dist = R/'dist'; dist.mkdir(exist_ok=True)
SUF = ('.identidade' if IDENT else '') + ('.moderno' if MOD else '') + ('.neon' if NEON else '') + ('.liquidglass' if LG else '') + ('.glassui' if GUI else '')
(dist/f'inspecoes-ssma{SUF}.html').write_text(out, encoding='utf8')
print('gerado', dist/f'inspecoes-ssma{SUF}.html', f'{len(out)/1024:.0f} KB')

# ---- versão para publicar como artefato: sem <!doctype>/<html>/<head>/<body> (a publicação já embrulha a página) ----
frag = out
for tag in [r'<!doctype html>', r'<html[^>]*>', r'</html>', r'<head>', r'</head>', r'<body>', r'</body>']:
    frag = re.sub(tag, '', frag, flags=re.I)
frag = frag.lstrip()
assert frag.startswith('<meta charset') or frag.startswith('<meta'), frag[:80]
assert '<title>Inspeções SSMA</title>' in frag[:8000]
(dist/f'inspecoes-ssma{SUF}.artefato.html').write_text(frag, encoding='utf8')
print('gerado', dist/f'inspecoes-ssma{SUF}.artefato.html', f'{len(frag)/1024:.0f} KB')
