"""Fetch public official headlines for event awareness; no inferred sentiment."""
import json, datetime, urllib.request, xml.etree.ElementTree as ET
sources=[('Federal Reserve','https://www.federalreserve.gov/feeds/press_all.xml'),('SEC','https://www.sec.gov/news/pressreleases.rss')]
items=[]; errors=[]
for name,url in sources:
    try:
        req=urllib.request.Request(url,headers={'User-Agent':'Personal market research dashboard research@example.com'})
        with urllib.request.urlopen(req,timeout=12) as response: root=ET.fromstring(response.read(2000000))
        for entry in root.findall('.//item')[:12]:
            title=entry.findtext('title','').strip(); link=entry.findtext('link','').strip(); date=entry.findtext('pubDate','').strip()
            if title and link.startswith('https://'): items.append({'source':name,'title':title,'url':link,'published':date})
    except Exception as e: errors.append(name+': '+type(e).__name__)
with open('news.json','w') as f: json.dump({'generated':datetime.datetime.now(datetime.timezone.utc).isoformat(),'items':items,'errors':errors},f)
