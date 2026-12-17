"""Collect public pages/assets to temporary local storage; publish metadata only."""
import json, hashlib, pathlib, re, sys, time
from urllib.request import Request, build_opener, HTTPRedirectHandler
from urllib.error import HTTPError
from urllib.parse import urljoin, urlsplit
from html.parser import HTMLParser
ROOT='https://promer.ai'
MAX=12*1024*1024
def safe(url):
    p=urlsplit(url)
    return p.scheme=='https' and p.netloc=='promer.ai' and not p.query and not p.fragment
class Redirect(HTTPRedirectHandler):
    def redirect_request(self,req,fp,code,msg,headers,newurl):
        if not safe(newurl): raise HTTPError(req.full_url,code,'outside scope',headers,fp)
        return super().redirect_request(req,fp,code,msg,headers,newurl)
class Page(HTMLParser):
    def __init__(self):
        super().__init__();self.assets=[];self.flight=0;self.nextdata=0;self.in_script=False
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='script':
            self.in_script=True
            if a.get('id')=='__NEXT_DATA__':self.nextdata+=1
            if a.get('src'):self.assets.append(a['src'])
        if tag=='link' and a.get('href') and a.get('rel') in ('stylesheet','modulepreload','preload'):
            self.assets.append(a['href'])
    def handle_endtag(self,tag):
        if tag=='script':self.in_script=False
    def handle_data(self,data):
        if self.in_script:self.flight+=len(re.findall(r'\b(?:self|globalThis)\.__next_f\s*\.push\s*\(',data))
def chunk_path(ref,base):
    u=urljoin(base,ref)
    if safe(u) and re.fullmatch(r'/_next/static/chunks/[A-Za-z0-9_.~/-]+\.(?:js|css)',urlsplit(u).path) and '..' not in urlsplit(u).path.split('/'):
        return urlsplit(u).path
def run(out):
    out=pathlib.Path(out);out.mkdir(parents=True,exist_ok=True)
    baseline=json.load(open('evidence/v2/v1-baseline.json'))
    q=[(ROOT+p,'html') for p in baseline['routes']]
    q += [(ROOT+'/_next/static/chunks/'+n,'asset') for n in baseline['assets']]
    seen=set();rows=[];edges=set();halted=False
    opener=build_opener(Redirect)
    while q and len(seen)<120:
        u,kind=q.pop(0)
        if u in seen:continue
        seen.add(u);row={'url':u,'kind':kind};rows.append(row)
        try:
            with opener.open(Request(u,headers={'User-Agent':'PublicSourceRecoveryAudit/2.0'}),timeout=15) as r:
                data=r.read(MAX+1);row['status']=r.status
                if len(data)>MAX:row['error']='size-limit';continue
                row.update(bytes=len(data),sha256=hashlib.sha256(data).hexdigest())
                s=data.decode('utf-8',errors='replace')
                if kind=='html':
                    if 'html' not in r.headers.get('Content-Type','').lower():row['error']='content-type';continue
                    page=Page();page.feed(s);row.update(flightPushes=page.flight,nextDataScripts=page.nextdata)
                    name=hashlib.sha256(u.encode()).hexdigest()+'.html'
                    (out/name).write_bytes(data);row['local']=name
                    refs=page.assets
                else:
                    if 'html' in r.headers.get('Content-Type','').lower() or s.lstrip().lower().startswith(('<!doctype html','<html')):row['error']='html-fallback';continue
                    name=hashlib.sha256(u.encode()).hexdigest()+('.js' if u.endswith('.js') else '.css')
                    (out/name).write_bytes(data);row['local']=name
                    # Literal chunk paths only, not arbitrary endpoint or token strings.
                    refs=re.findall(r'["\x27]((?:/_next/)?static/chunks/[A-Za-z0-9_.~/-]+\.(?:js|css))["\x27]',s)
                    refs=[('/_next/'+v if v.startswith('static/') else v) for v in refs]
                for ref in refs:
                    p=chunk_path(ref,r.geturl())
                    if p:
                        edges.add((u,ROOT+p));q.append((ROOT+p,'asset'))
        except HTTPError as e:
            row['status']=e.code
            if e.code in (403,429):halted=True;break
        except Exception as e:row['error']=type(e).__name__
        finally:time.sleep(.25)
    report={'status':'HOLD','records':rows,'edges':sorted(edges),'stoppedOnRestriction':halted,'remainingQueue':len({u for u,k in q if u not in seen})}
    (out/'manifest.json').write_text(json.dumps(report))
if __name__=='__main__':run(sys.argv[1])
