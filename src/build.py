"""Monta o app: python3 src/build.py
Gera index.html (GitHub Pages) e dist/artifact.html (versão do Claude, sem instalação offline)."""
import json,re,unicodedata
from pathlib import Path
ROOT=Path(__file__).resolve().parent.parent
D=str(ROOT/'data')+'/'
def norm(s):
    for a in '‘’´': s=s.replace(a,"'")
    s=s.replace('–','-').replace('„','').replace('“','')
    return re.sub(r'\s+',' ',unicodedata.normalize('NFC',s).lower()).strip()
F={}
cur=None
for l in open(D+'fine.txt',encoding='utf8').read().split('\n'):
    if l.startswith('D|'):
        _,pk,d,c,h=l.split('|');cur=F.setdefault(pk,{}).setdefault(d,{'c':int(c),'h':h,'r':{}})
    elif '|' in l:
        n,v=l.rsplit('|',1);assert len(v)==36,(n,v);cur['r'][norm(n)]=(n,v)
E=['03/30','03/31','04/01','04/02','04/03','04/04','04/05','04/06','04/07']
SETS={'pl':[('Semana da Páscoa',E)],
 'hp':[('Depois da Páscoa',['04/08','04/09','04/10','04/14','04/15','04/16','04/17']),('Semana da Páscoa',E)],
 'ep':[('Depois da Páscoa',['04/13','04/14','04/15','04/16','04/17','04/20','04/21','04/22','04/23','04/24']),('Semana da Páscoa',E)]}
QT={'pl':'56','ep':'51','hp':'25'}
XY={'ep':{"EP Express station 'Greece' - 'Hotels' - 'Spain' - 'Alexanderplatz'":[45,-144],'Monorail Iceland':[39,328],'Monorail Luxembourg':[77,84],'Panorama Train Paddington Station - Germany - Russia - Spain':[188,-28],'Fairy Tale Gallery':[258,132],'Doctor Know It All':[280,215],'Adventure Playground':[260,418],'Root Slides':[360,113],"Paul's Playboat":[291,-167],'Limerick Castle':[318,-112],"Little Lamb's Land":[264,-129],"Würmchen Wies'n Playground":[249,260]},
 'pl':{'Avoras':[-161,-30],'Deep in Africa – Adventure Trail':[-26,204]},'hp':{}}
SHORT={"EP Express station 'Greece' - 'Hotels' - 'Spain' - 'Alexanderplatz'":'EP-Express','New Monaco at Europa-Park – Riviera glamour up close':'New Monaco','Panorama Train Paddington Station - Germany - Russia - Spain':'Panorama Train','Voltron Nevera powered by Rimac':'Voltron Nevera',"Josefina’s Magical Imperial Journey":'Josefina’s Journey','Water rollercoaster Poseidon':'Poseidon','Eurosat - CanCan Coaster':'Eurosat CanCan','WODAN - Timburcoaster':'WODAN','blue fire Megacoaster':'blue fire',"Vienna Wave Swing - 'Glückspilz'":'Vienna Wave Swing','Madame Freudenreich Curiosités':'Madame Freudenreich','Jim Button – Journey through Morrowland':'Jim Button','Whale Adventures - Northern Lights':'Whale Adventures','Arena of Football - Be Part of It!':'Arena of Football','YULLBE GO in the blue fire Dome':'YULLBE GO','Colossos - Kampf der Giganten':'Colossos','Chiapas – DIE Wasserbahn':'Chiapas','Deep in Africa – Adventure Trail':'Deep in Africa Trail','Das verrückte Hotel Tartüff':'Hotel Tartüff','Raffnuss & Taffnuss Wasserflieger':'Raffnuss & Taffnuss','Grobians Wolkenspringer Flugschule':'Grobians Flugschule','Rapunzel Interactiv musical challenge':'Rapunzel','Nikola Teslas Teorija Elektra':'Teorija Elektra'}
CLOSED={'ep':['Euro-Mir']}
TR=json.load(open(D+'tracks.json'))
P={}
for k,name,ent,hours in [('pl','Phantasialand',[-112,158],[540,1080]),('hp','Heide Park',[-409,269],[600,1020]),('ep','Europa-Park',[179,-415],[540,1080])]:
    mp=json.load(open(D+f'map_{k}.json'));osm={}
    for a in mp['at']:
        p=a.split('|');osm.setdefault(norm(p[0]),[int(p[3]),int(p[4])])
    rides=[];hist=0
    for i,l in enumerate(open(D+f'sheet_{k}.txt',encoding='utf8')):
        l=l.rstrip('\n')
        if not l: continue
        n,pr,du,rg,de,q,o,ty=l.split('|')
        qn=norm(n if q=='=' else q) if q else None
        r={'id':f'{k}{i}','n':n,'p':int(pr),'r':rg,'t':de,'ty':ty}
        if n in SHORT: r['s']=SHORT[n]
        if n.startswith('Show: '): r['s']=n[6:]
        if du: r['d']=float(du.replace(',','.'))
        if o:
            on=n if o=='=' else o
            if on.startswith('~'): r['ap']=1;on=on[1:]
            if norm(on) in osm: r['xy']=osm[norm(on)]
        if n in XY[k]: r['xy']=XY[k][n]
        if n in CLOSED.get(k,[]): r['x']=1
        if qn:
            H=[[F[QT[k]][d]['r'].get(qn,(0,''))[1] for d in ds] for _,ds in SETS[k]]
            if any(any(c not in '.-' for c in s) for x in H for s in x): r['h']=H;hist+=1
            for d in F[QT[k]].values():
                if qn in d['r']: r['q']=d['r'][qn][0];break
            if norm(r.get('q',n))==norm(n): r.pop('q',None)
        rides.append(r)
    P[k]={'id':k,'name':name,'ent':ent,'hours':hours,'sets':[{'l':lb,'d':[['2026-'+d.replace('/','-'),F[QT[k]][d]['c'],F[QT[k]][d]['h']] for d in ds]} for lb,ds in SETS[k]],'rides':rides,
      'map':{'ol':mp['ol'][0],'pw':mp['pw'],'bd':mp['bd'],'wa':mp['wa'],'tc':TR[k+'C'],'tm':TR[k+'M']},
      'food':[[a.split('|')[0],int(a.split('|')[3]),int(a.split('|')[4])] for a in mp['at'] if a.split('|')[2] in('restaurant','fast_food','cafe')]}
    print(k,len(rides),'hist',hist,'pins',sum('xy' in r for r in rides),'sem pino p>=4',[r['n'] for r in rides if 'xy' not in r and r['p']>=4])
js='const DATA='+json.dumps(P,ensure_ascii=False,separators=(',',':'))+';'
s=(ROOT/'src/index.template.html').read_text(encoding='utf8').replace('/*DATA*/',js).replace('/*APP*/',(ROOT/'src/app.js').read_text(encoding='utf8'))
(ROOT/'dist').mkdir(exist_ok=True)
(ROOT/'dist/artifact.html').write_text(s,encoding='utf8')
pwa='<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="icon-192.png">'
(ROOT/'index.html').write_text(s.replace('<!--PWA-->',pwa),encoding='utf8')
print('ok',len(s))
