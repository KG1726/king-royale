# Divide king/index.html nei file dell'app (app/). Icone, manifest, sw.js e README restano quelli già presenti.
s=open('/home/claude/king/index.html',encoding='utf8').read()
css=s[s.index('<style>')+7:s.index('</style>')]
js=s[s.index('<script>')+8:s.rindex('</script>')]
a=js.index('//<ENGINE>');b=js.index('//</ENGINE>')+len('//</ENGINE>')
engine=js[a:b].strip()+'\n';app=(js[:a]+js[b:]).strip()+'\n'
app+="\n/* app installabile: funziona senza rete dopo la prima apertura */\nif('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost'))window.addEventListener('load',()=>{navigator.serviceWorker.register('sw.js').catch(()=>{});});\n"
html=s[:s.index('<style>')]+'<link rel="stylesheet" href="css/style.css">'+s[s.index('</style>')+8:s.index('<script>')]+'<script src="js/engine.js"></script>\n<script src="js/app.js"></script>\n<script src="js/online.js"></script>\n'+s[s.rindex('</script>')+9:]
head='''<meta name="description" content="King Royale: il gioco di carte King contro bot, con Arcade, tornei, King Points e sigilli.">
<meta name="theme-color" content="#0a0b10">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icons/icon-192.png">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="King Royale">
'''
i=html.index('<title>');html=html[:i]+head+html[i:]
B='/home/claude/app/'
open(B+'index.html','w',encoding='utf8').write(html)
open(B+'css/style.css','w',encoding='utf8').write(css.strip()+'\n')
open(B+'js/engine.js','w',encoding='utf8').write("/* King Royale: regole del gioco e intelligenza dei bot. Nessuna dipendenza dalla pagina. */\n"+engine)
open(B+'js/app.js','w',encoding='utf8').write("/* King Royale: interfaccia, profilo, King Points, sigilli, modalità. Usa js/engine.js. */\n"+app)
import re,json
m=json.load(open(B+'manifest.webmanifest',encoding='utf8'));m['orientation']='any';json.dump(m,open(B+'manifest.webmanifest','w',encoding='utf8'),ensure_ascii=False,indent=2)
sw=open(B+'sw.js').read();v=int(re.search(r"king-royale-(\d+)",sw).group(1));open(B+'sw.js','w').write(sw.replace('king-royale-%d'%v,'king-royale-%d'%(v+1)))
print('build ok, cache version',v+1)

import shutil
shutil.copy('/home/claude/online/online.js',B+'js/online.js');shutil.copy('/home/claude/online/pkg/node_modules/@supabase/supabase-js/dist/umd/supabase.js',B+'js/supabase.js')
