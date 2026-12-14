from pathlib import Path

root=Path(__file__).resolve().parents[1]; assets=root/'assets/v4.3'; html=(root/'scripts/index.template.html').read_text(); html=html.replace('<link rel="icon" type="image/svg+xml" href="assets/v4.3/favicon.svg">','<link rel="icon" type="image/svg+xml" href="data:image/svg+xml;base64,'+__import__('base64').b64encode((assets/'favicon.svg').read_bytes()).decode()+'">').replace('<link rel="stylesheet" href="assets/v4.3/style.css">','<style>'+ (assets/'style.css').read_text()+'</style>'); html=html.replace('Live derivatives intelligence · Intraday setups · Research & paper execution.','Live derivatives intelligence · Research only · V4 strategy has not passed profitability validation.')
import re
chunks=[]
for name in ['engine','coverage','replay','data','stream','app']:
 src=(assets/(name+'.mjs')).read_text()
 src=re.sub(r"import\s*\{([^}]+)\}\s*from\s*['\"]\./([\w-]+)\.mjs['\"];",lambda m:'const {'+m[1]+'}=M_'+m[2]+';',src)
 exports=re.findall(r'export\s+(?:async\s+)?(?:function|class|const|let|var)\s+(\w+)',src)
 src=re.sub(r'\bexport\s+(?=(?:async\s+)?(?:function|class|const|let|var)\b)','',src)
 assert not re.search(r'(^|\n)\s*(?:export|import)\s',src)
 chunks.append('const M_'+name+'=(()=>{\n'+src+'\nreturn {'+','.join(exports)+'};\n})();')
boot='''try {\n'''+ '\n'.join(chunks)+'''\ndocument.documentElement.dataset.scannerReady='4.3';
document.getElementById('scan').disabled=false;document.getElementById('auto').disabled=false;document.getElementById('notice').textContent='V4.3 standalone ready. Research / paper only.';
} catch(error){document.documentElement.dataset.scannerReady='error';document.getElementById('notice').textContent='V4.3 startup error: '+error.message;document.getElementById('health').textContent='STARTUP ERROR';console.error(error);}
'''
assert '</script' not in boot.lower(); html=html.replace('<script type="module" src="assets/v4.3/boot.mjs"></script>','<script type="module">\n'+boot+'</script>'); (root/'index.html').write_text(html); (root/'tests'/'standalone.mjs').write_text(boot)
