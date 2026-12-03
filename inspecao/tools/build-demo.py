#!/usr/bin/env python3
"""Gera dist/inspecoes-ssma.demo.html: o app completo com dados de exemplo (seed.json) e um
simulador do banco/usuário em memória. Abre direto no navegador, sem login. Nada é salvo."""
import pathlib
R = pathlib.Path(__file__).resolve().parent.parent
app = (R/'dist/inspecoes-ssma.html').read_text(encoding='utf8')
seed = (R/'tools/seed.json').read_text(encoding='utf8')
mock = (R/'tools/mock-claude.js').read_text(encoding='utf8').replace('SOMENTE PARA TESTE LOCAL','VERSÃO DE DEMONSTRAÇÃO').replace('Nunca publicar.','Dados de exemplo, em memória.')
head = '<script>window.__SEED=' + seed.replace('</', '<\\/') + ';</script>\n<script>\n' + mock + '\n</script>\n'
faixa = '''<div id="demo-faixa" role="note" style="position:fixed;left:50%;bottom:76px;transform:translateX(-50%);z-index:60;background:#2A2F2B;color:#fff;font:500 13px/1.4 'Public Sans',system-ui,sans-serif;padding:8px 16px;border-radius:8px;max-width:92vw;text-align:center;pointer-events:none;opacity:.92">Dados de exemplo · alterações não são salvas</div>'''
assert '<head>' in app and '</body>' in app
out = app.replace('<head>', '<head>\n' + head, 1)
out = out[:out.rindex('</body>')] + faixa + '\n</body>' + out[out.rindex('</body>')+7:]
(R/'dist/inspecoes-ssma.demo.html').write_text(out, encoding='utf8')
print('gerado dist/inspecoes-ssma.demo.html', f'{len(out)/1024:.0f} KB')
