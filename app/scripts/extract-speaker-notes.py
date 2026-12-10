"""Extract speaker notes from the original PowerPoint, in presentation order.

Usage (from app/):
  python -I scripts/extract-speaker-notes.py source/presentation.pptx src/features/presentation/speaker-notes.json
With only the PPTX argument it prints each slide's first lines and its note for review.
Notes are copied verbatim; only invisible LRM/RLM direction marks are removed.
"""
import sys,json,zipfile,xml.etree.ElementTree as ET
sys.stdout.reconfigure(encoding='utf-8')
P='{http://schemas.openxmlformats.org/presentationml/2006/main}'
A='{http://schemas.openxmlformats.org/drawingml/2006/main}'
R='{http://schemas.openxmlformats.org/officeDocument/2006/relationships}'
RL='{http://schemas.openxmlformats.org/package/2006/relationships}'
z=zipfile.ZipFile(sys.argv[1])
def rels(p):
    d,f=p.rsplit('/',1); x=ET.fromstring(z.read(f'{d}/_rels/{f}.rels'))
    return {r.get('Id'):(r.get('Type').rsplit('/',1)[1],r.get('Target')) for r in x.iter(RL+'Relationship')}
pres=ET.fromstring(z.read('ppt/presentation.xml')); pr=rels('ppt/presentation.xml')
order=['ppt/'+pr[s.get(R+'id')][1] for s in pres.iter(P+'sldId')]
def paras(el):
    return [''.join(r.text or '' for r in p.iter(A+'t')).replace('‎','').replace('‏','').rstrip() for p in el.iter(A+'p')]
out={}
for i,sp in enumerate(order,1):
    s=ET.fromstring(z.read(sp))
    stext=[t for t in paras(s) if t.strip()][:3]
    nt=[v[1] for v in rels(sp).values() if v[0]=='notesSlide']
    notes=[]
    if nt:
        n=ET.fromstring(z.read('ppt/'+nt[0].replace('../','')))
        for shp in n.iter(P+'sp'):
            ph=shp.find(f'.//{P}ph')
            if ph is not None and ph.get('type')=='body': notes=paras(shp)
    text='\n'.join(notes).strip()
    while '\n\n\n' in text: text=text.replace('\n\n\n','\n\n')
    out[str(i)]=text
    if len(sys.argv)<3: print(f'=== {i} | {sp} | {" / ".join(stext)[:110]}\n{text or "(empty)"}')
if len(sys.argv)>2: open(sys.argv[2],'w',encoding='utf-8').write(json.dumps(out,ensure_ascii=False,indent=1)+'\n')
