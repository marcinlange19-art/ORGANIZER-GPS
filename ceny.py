# Średnie ceny paliw w Polsce z podatkami: Weekly Oil Bulletin Komisji Europejskiej, ostatnie 60 tygodni. Zapisuje ceny.json
# Wiersz: [dzień, ON, PB95, LPG, VAT ON, VAT PB95, VAT LPG], ceny w zł za litr
import datetime,io,json,re,sys,urllib.request,zipfile
import xml.etree.ElementTree as E
AD='https://energy.ec.europa.eu/document/download/906e60ca-8b6a-44e7-8589-652854d2fd3f_en'
N='{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'
def pobierz():
    if len(sys.argv)>1:return open(sys.argv[1],'rb').read()
    with urllib.request.urlopen(urllib.request.Request(AD,headers={'User-Agent':'Mozilla/5.0'}),timeout=120) as r:return r.read()
z=zipfile.ZipFile(io.BytesIO(pobierz()))
S=[''.join(t.text or '' for t in s.iter(N+'t')) for s in E.fromstring(z.read('xl/sharedStrings.xml'))]
def arkusz(nr):
    gl,w=None,{}
    for r in E.fromstring(z.read(f'xl/worksheets/sheet{nr}.xml')).iter(N+'row'):
        d={}
        for c in r:
            v=c.find(N+'v')
            if v is not None and v.text:d[re.match('[A-Z]+',c.get('r')).group()]=S[int(v.text)] if c.get('t')=='s' else v.text
        if gl is None:gl={x:k for k,x in d.items()};continue
        if re.fullmatch(r'\d{5}(\.0)?',d.get('A','')):w[int(float(d['A']))]=d
    return gl,w
gz,zp=arkusz(1);gb,bp=arkusz(2)
def liczba(d,k):
    try:return float(d[k])
    except (KeyError,ValueError):return None
# akcyza z opłatą paliwową po każdej ze stawek VAT: w Polsce to 1,2-2 zł na litrze benzyny i oleju, więc fałszywa stawka daje kwotę poza tym zakresem
def vat(br,ne):
    a={v:br/(1+v/100)-ne for v in (23,8)}
    return min(a,key=lambda v:abs(a[v]-1.55))
t=[]
for n in sorted(zp,reverse=True)[:60]:
    a,b=zp[n],bp.get(n,{});k=liczba(a,gz['PL_exchange_rate']);w=[]
    if not k:continue
    for p in ('diesel','euro95','LPG'):
        x,y=liczba(a,gz['PL_price_with_tax_'+p]),liczba(b,gb['PL_price_wo_tax_'+p]);w.append((x/k/1000,y/k/1000) if x and y else None)
    if None in w:continue
    t.append([(datetime.date(1899,12,30)+datetime.timedelta(n)).isoformat(),*[round(x,2) for x,_ in w],vat(*w[0]),vat(*w[1]),23])
t.sort()
if len(t)<50 or not all(1<c<20 for w in t for c in w[1:4]):sys.exit('dziwne dane, zostaje poprzedni plik')
open('ceny.json','w').write('{"t":[\n'+',\n'.join(json.dumps(w) for w in t)+'\n]}\n');print(t[-1],len(t))
