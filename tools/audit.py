"""Bounded public production metadata audit. No raw source publication."""
import base64, collections, hashlib, json, re, sys, time
from html.parser import HTMLParser
from urllib.parse import urljoin, urlsplit, urlunsplit
from urllib.request import Request, urlopen, HTTPRedirectHandler, build_opener
from urllib.error import HTTPError

ORIGIN='https://promer.ai'
LIMIT=150
MAX_BYTES=12*1024*1024
def allowed(u):
    p=urlsplit(u)
    return p.scheme=='https' and p.netloc=='promer.ai' and not p.username and not p.password and not p.query and not p.fragment
def clean(u):
    p=urlsplit(u)
    return urlunsplit((p.scheme,p.netloc,p.path,'',''))
class Redirect(HTTPRedirectHandler):
    def redirect_request(self,req,fp,code,msg,headers,newurl):
        if not allowed(newurl): raise HTTPError(req.full_url,code,'redirect outside scope',headers,fp)
        return super().redirect_request(req,fp,code,msg,headers,newurl)
opener=build_opener(Redirect)
class HTML(HTMLParser):
    def __init__(self): super().__init__();self.assets=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='script' and a.get('src'):self.assets.append(a['src'])
        if tag=='link' and (a.get('rel') in ('modulepreload','stylesheet') or (a.get('rel')=='preload' and a.get('as') in ('script','style'))) and a.get('href'):self.assets.append(a['href'])
def map_summary(data):
    try:
        m=json.loads(data)
        if m.get('version')!=3 or not ('mappings' in m or 'sections' in m):return {'valid':False}
        return {'valid':True,'sources':len(m.get('sources',[])),'sourcesContentPresent':sum(isinstance(x,str) for x in (m.get('sourcesContent') or [])),'indexedSections':len(m.get('sections',[]))}
    except (ValueError,AttributeError,TypeError):return {'valid':False}
def audit():
    routes=json.load(open('src/config/routes.json'))
    q=collections.deque([(ORIGIN+r['path'],'html',None) for r in routes])
    seen=set();records=[];edges=[];external=0;stopped=False
    def enqueue(base,ref,kind):
        nonlocal external
        u=urljoin(base,ref)
        if not allowed(u):external+=1;return
        edges.append({'from':clean(base),'to':clean(u),'kind':kind})
        if u not in seen:q.append((u,kind,base))
    while q and len(seen)<LIMIT:
        u,kind,parent=q.popleft()
        if u in seen or not allowed(u):continue
        seen.add(u);r={'url':clean(u),'kind':kind};records.append(r)
        try:
            with opener.open(Request(u,headers={'User-Agent':'PublicSourceRecoveryAudit/1.0','Accept':'*/*'}),timeout=15) as resp:
                r.update(status=resp.status,contentType=resp.headers.get('Content-Type',''))
                data=resp.read(MAX_BYTES+1)
                if len(data)>MAX_BYTES:r['error']='size limit';continue
                r.update(bytes=len(data),sha256=hashlib.sha256(data).hexdigest())
                base=resp.geturl()
                if kind=='map':r.update(map_summary(data));continue
                s=data.decode('utf-8',errors='replace')
                if kind=='html':
                    if 'html' not in r['contentType'].lower():r['error']='unexpected content type';continue
                    parser=HTML();parser.feed(s)
                    for a in parser.assets:enqueue(base,a,'css' if urlsplit(a).path.endswith('.css') else 'js')
                    continue
                if 'html' in r['contentType'].lower() or s.lstrip().lower().startswith(('<!doctype html','<html')):r['error']='HTML fallback';continue
                refs=[resp.headers.get('SourceMap'),resp.headers.get('X-SourceMap')]
                refs+=re.findall(r'(?://[#@]|/\*[#@])\s*sourceMappingURL\s*=\s*([^\s*]+)',s)
                for ref in filter(None,refs):
                    if ref.startswith('data:'):
                        try:
                            head,payload=ref.split(',',1)
                            if ';base64' in head:r['inlineMap']=map_summary(base64.b64decode(payload))
                            else:r['inlineMap']={'valid':False,'reason':'non-base64 inline map not parsed'}
                        except Exception:r['inlineMap']={'valid':False}
                    else:enqueue(base,ref,'map')
                if urlsplit(base).path.endswith(('.js','.mjs','.css')):enqueue(base,base+'.map','map')
                if kind=='js':
                    r['markers']={k:k in s for k in ['__vitePreload','__vite__mapDeps','webpackChunk','react-router','__NEXT_DATA__']}
                    for ref in re.findall(r'''(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s*)["']([^"']+\.(?:m?js|css))["']''',s):
                        if ref.startswith(('./','../','/','https://')):enqueue(base,ref,'css' if ref.endswith('.css') else 'js')
        except HTTPError as e:
            r['status']=e.code
            if e.code in (403,429):stopped=True;break
        except Exception as e:r['error']=type(e).__name__
        finally:time.sleep(.25)
    return {'status':'HOLD','records':records,'edges':edges,'externalOrQueryRefsExcluded':external,'remainingQueue':len(q),'stoppedOnRestriction':stopped,'limitations':'Same-origin only; heuristic static imports; no runtime crawl; no source contents; no bypass.'}
if __name__=='__main__':
    report=audit()
    with open(sys.argv[1] if len(sys.argv)>1 else 'audit.json','w') as f:json.dump(report,f,indent=2)
    print(json.dumps({'status':report['status'],'requests':len(report['records']),'validMaps':sum(r.get('valid',False) for r in report['records']),'stopped':report['stoppedOnRestriction']}))
