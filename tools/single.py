from pathlib import Path
import base64,sys
p=Path(sys.argv[1])
def read(name):return (p/name).read_text(encoding='utf-8-sig')
page=read('index.html').replace('<link rel="stylesheet" href="style.css">','<style>'+read('style.css')+'</style>')
for f in ('app.js','report.js'):
 page=page.replace(f'<script src="{f}" defer></script>','')
 js=read(f)
 if f=='report.js':js=js.replace("if(location.protocol==='file:')","if(true)")
 page=page.replace('</body>','<script>'+js+'</script></body>')
for f in ('cafe.svg','streets.svg','pin.svg'):
 page=page.replace(f,'data:image/svg+xml;base64,'+base64.b64encode((p/f).read_bytes()).decode())
(p.parent/'03_商址智选_双击体验.html').write_text(page,encoding='utf-8')
