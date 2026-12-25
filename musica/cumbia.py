"""Cumbia original para el juego. Todo se sintetiza acá: güiro, conga, bombo, bajo, teclado, trompetas y guitarra."""
import numpy as np, subprocess, sys
from scipy.signal import butter, sosfilt, fftconvolve
SR=44100; BPM=101; C8=30/BPM; COMPAS=8*C8; rng=np.random.default_rng(1405)
N={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def hz(n):
    a=N[n[0]]+(1 if '#' in n else -1 if 'b' in n else 0); return 440*2**((a+12*(int(n[-1])+1)-69)/12)
FORMA=[('riff',1),('A',1),('B',1),('riff',1),('A2',1),('quiebre',1),('B2',1)]
AC={'riff':['Dm','Gm','A7','Dm'],'A':['Dm','Dm','Gm','Gm','C','F','A7','Dm'],'B':['Bb','F','C','Dm','Bb','F','A7','Dm'],'quiebre':['Dm','Gm','A7','A7']}
AC['A2']=AC['A'];AC['B2']=AC['B']
TRI={'Dm':['D','F','A'],'Gm':['G','Bb','D'],'A7':['A','C#','G'],'C':['C','E','G'],'F':['F','A','C'],'Bb':['Bb','D','F']}
QUINTA={'Dm':'A','Gm':'D','A7':'E','C':'G','F':'C','Bb':'F'}; TERC={'Dm':'F','Gm':'Bb','A7':'C#','C':'E','F':'A','Bb':'D'}
# melodías propias: (nota, corcheas); r = silencio
MEL={'riff':"A4 1 D5 1 F5 2 E5 1 D5 1 A4 2 | Bb4 1 D5 1 G5 2 F5 1 E5 1 D5 2 | C#5 1 E5 1 G5 1 E5 1 F5 1 E5 1 C#5 2 | D5 3 r 1 A4 1 A4 1 D5 2",
'A':"r 1 D5 1 D5 1 E5 1 F5 2 E5 1 D5 1 | A5 3 F5 1 E5 2 D5 2 | r 1 G5 1 G5 1 A5 1 Bb5 2 A5 1 G5 1 | F5 3 D5 1 G5 4 | r 1 E5 1 E5 1 G5 1 C6 2 Bb5 1 G5 1 | A5 3 F5 1 C5 2 F5 2 | E5 1 F5 1 G5 1 E5 1 C#5 2 E5 2 | D5 4 r 4",
'B':"D5 2 F5 2 Bb5 3 A5 1 | A5 2 G5 1 F5 1 C5 2 F5 2 | E5 2 G5 2 C6 3 Bb5 1 | A5 4 r 1 D5 1 E5 1 F5 1 | F5 2 D5 1 F5 1 Bb5 2 A5 1 G5 1 | A5 2 F5 2 C5 2 F5 2 | G5 1 F5 1 E5 1 C#5 1 E5 2 G5 2 | F5 1 E5 1 D5 2 r 4",
'quiebre':"D4 1 F4 1 A4 1 D5 1 r 1 A4 1 F4 1 D4 1 | G4 1 Bb4 1 D5 1 G5 1 r 1 F5 1 D5 1 Bb4 1 | A4 1 C#5 1 E5 1 G5 1 r 1 E5 1 C#5 1 A4 1 | E5 1 r 1 E5 1 r 1 G5 1 E5 1 C#5 1 A4 1"}
MEL['A2']=MEL['A'];MEL['B2']=MEL['B']
def notas(s):
    r=[]
    for i,c in enumerate(s.split('|')):
        t=c.split(); p=0
        for n,d in zip(t[::2],t[1::2]):
            d=int(d)
            if n!='r': r.append((i*8+p,n,d))
            p+=d
        assert p==8,(i,c,p)
    return r
ncomp=sum(len(AC[f])*k for f,k in FORMA); LARGO=int(round(ncomp*COMPAS*SR)); print('compases',ncomp,'segundos',round(LARGO/SR,2))
seco=np.zeros((LARGO,2),np.float32); eco=np.zeros((LARGO,2),np.float32)
GR={}
def pon(x,t,vol,pan=0.,rev=0.):
    """Suma x en el segundo t. Lo que se pasa del final vuelve al principio, para que la vuelta no se note."""
    i=int(round(t*SR))%LARGO; g=np.array([np.cos((pan+1)*np.pi/4),np.sin((pan+1)*np.pi/4)],np.float32)*vol; k=0; import inspect
    if 'medir' in sys.argv: li=inspect.getframeinfo(inspect.currentframe().f_back).code_context[0]; key=(nom,next((w for w in('trompeta','acordeon','guitarra','bajo','teclado','BOMBO','GL','CENC','APL') if w in li),'perc')); GR[key]=GR.get(key,0)+float((x*x).sum())*vol*vol
    while k<len(x):
        n=min(len(x)-k,LARGO-i); b=x[k:k+n,None]*g; seco[i:i+n]+=b
        if rev: eco[i:i+n]+=b*rev
        k+=n;i=0
def fil(x,t,f,o=2): return sosfilt(butter(o,np.array(f)/(SR/2),t,output='sos'),x)
def env(n,a,s,r,ds=0.):
    """ataque, sostén (con caída ds por segundo) y salida, en segundos"""
    t=np.arange(n)/SR; e=np.minimum(1,t/max(a,1e-4))*np.exp(-ds*t); f=np.clip(1-(t-s)/max(r,1e-4),0,1); return e*np.where(t<s,1,f*f)
def T(d): return np.arange(int(d*SR))/SR
def sierra(f,t,fase=0.,arm=26):
    f0=float(np.max(f)); ph=np.cumsum(np.broadcast_to(f,t.shape))/SR+fase; y=np.zeros_like(t)
    for k in range(1,arm+1):
        if k*f0>15000: break
        y+=np.sin(2*np.pi*k*ph)/k
    return y*0.6
# ---- percusión, cada golpe se fabrica una vez con un par de variantes
def guiro(d,sube):
    t=T(d+0.03); r=70+60*t/d if sube else np.full_like(t,125.); p=np.cumsum(r)/SR%1; y=rng.standard_normal(len(t))*np.exp(-p*9)*(0.55+0.45*np.minimum(1,t/d)); return fil(y,'band',[2600,7800])*env(len(t),.004,d,.03)
GL=[guiro(.235,True) for _ in range(4)]; GC=[guiro(.055,False) for _ in range(5)]
t=T(.26); BOMBO=np.sin(2*np.pi*np.cumsum(50+95*np.exp(-t*34))/SR)*np.exp(-t*13)+fil(rng.standard_normal(len(t)),'low',2400)*np.exp(-t*190)*.35
def conga(f,d,golpe):
    t=T(.34); return np.sin(2*np.pi*np.cumsum(f*(1+.10*np.exp(-t*60)))/SR)*np.exp(-t*d)+.35*np.sin(2*np.pi*f*1.51*t)*np.exp(-t*d*1.9)+fil(rng.standard_normal(len(t)),'band',[900,4200])*np.exp(-t*140)*golpe
CA,CB,CS=conga(232,13,.35),conga(172,11,.3),conga(330,42,1.5)
t=T(.2); CENC=fil(np.sign(np.sin(2*np.pi*562*t))+np.sign(np.sin(2*np.pi*845*t)),'band',[600,4200])*np.exp(-t*19)*.5
t=T(.07); MARA=[fil(rng.standard_normal(len(t)),'high',6200)*env(len(t),.012,.02,.04) for _ in range(4)]
def aplauso():
    t=T(.2); y=np.zeros(len(t))
    for d in (0,.009,.019,.027): k=int(d*SR); y[k:]+=rng.standard_normal(len(t)-k)*np.exp(-t[:len(t)-k]*(150 if d<.027 else 26))
    return fil(y,'band',[950,3400])
APL=[aplauso() for _ in range(3)]
def timbal(f): t=T(.32); return (np.sin(2*np.pi*np.cumsum(f*(1+.06*np.exp(-t*50)))/SR)+.5*np.sin(2*np.pi*f*1.62*t)+.3*np.sin(2*np.pi*f*2.4*t))*np.exp(-t*15)+fil(rng.standard_normal(len(t)),'high',1800)*np.exp(-t*80)*.5
TA,TB=timbal(318),timbal(236)
# ---- instrumentos
def bajo(f,d): t=T(d+.08); y=.75*np.sin(2*np.pi*f*t)+fil(sierra(f,t,arm=12),'low',560)*.75+fil(rng.standard_normal(len(t)),'low',900)*np.exp(-t*120)*.25; return np.tanh(y*1.3)*env(len(t),.006,d,.07,1.5)
def teclado(fs,d):
    t=T(d+.05); y=sum(np.sin(2*np.pi*f*t*h+.3*h)*v for f in fs for h,v in ((1,.8),(2,.7),(3,.45),(4,.3),(6,.16))); return fil(y,'high',260)*env(len(t),.004,d,.04)*(1+.12*np.sin(2*np.pi*6.6*t))
def acordeon(f,d):
    t=T(d+.09); v=1+.0045*np.sin(2*np.pi*5.4*t)*np.clip((t-.14)*6,0,1); y=sierra(f*1.004*v,t)+sierra(f*.996*v,t,.37)+.55*sierra(f*2.003*v,t,.2,12); y=fil(fil(y,'high',300),'low',5200); return (y+.35*fil(y,'band',[1500,2900]))*env(len(t),.018,d,.08,.25)
def trompeta(f,d):
    t=T(d+.1); g=1-.045*np.exp(-t*38)+.004*np.sin(2*np.pi*5.8*t)*np.clip((t-.2)*5,0,1); y=sum(sierra(f*g*k,t,p) for k,p in ((1,0),(1.0035,.4),(.9965,.7))); osc=fil(y,'low',1300); bri=fil(y,'low',5400); a=np.clip(t/.05,0,1)*np.exp(-t*2.2); return fil(osc*(1-a)+bri*a,'high',220)*env(len(t),.016,d,.08,.35)
def guitarra(f,d):
    p=max(2,int(SR/f-.5)); af=f*(p+.5)/SR; n=int((d+.35)*SR*max(1,af))+2; b=fil(rng.uniform(-1,1,p+64),'low',6500)[64:]; y=np.empty(n); y[:p]=b
    for k in range(p,n,p):
        a=y[k-p:k]; q=.992*(.5*a+.5*np.concatenate(([y[k-p-1] if k>p else a[-1]],a[:-1]))); m=min(p,n-k); y[k:k+m]=q[:m]
    n=int((d+.35)*SR); y=np.interp(np.arange(n)*af,np.arange(len(y)),y); t=np.arange(n)/SR; return fil(np.tanh(y*1.7),'band',[180,5200])*(1+.35*np.sin(2*np.pi*7.2*t))*env(n,.002,d+.12,.2)
ACORDE={**{k:list(v) for k,v in TRI.items()},'A7':['A','C#','E','G']}
def tercera(n,a='Dm'):
    """segunda voz: la nota del acorde que queda justo debajo; si la melodía va de paso, una tercera más abajo"""
    if n[:-1] in ACORDE[a]:
        return max((x+str(o) for x in ACORDE[a] for o in (3,4,5,6) if hz(x+str(o))<hz(n)*.99),key=hz)
    esc=['D','E','F','G','A','Bb','C']; b,o=n[:-1],int(n[-1]); alt=b=='C#'; b='C' if alt else b; i=esc.index(b); j=(i-2)%7; f=hz(n); g=esc[j]
    for oo in (o,o-1):
        if hz(g+str(oo))<f: return g+str(oo)
hum=lambda s=.005: rng.normal(0,s)
c0=0
for nom,_ in FORMA:
    ac=AC[nom]; L=len(ac); t0=c0*COMPAS; coro=nom[0]=='B'; qb=nom=='quiebre'
    for i,a in enumerate(ac):
        tb=t0+i*COMPAS; ult=i==L-1
        for p in range(4):
            q=tb+p*2*C8; pon(GL[rng.integers(4)],q+hum(.003),.60,.35,.05); pon(GC[rng.integers(5)],q+C8+hum(.003),.48,.35,.05); pon(GC[rng.integers(5)],q+1.5*C8+hum(.003),.38,.35,.05)
            pon(MARA[rng.integers(4)],q+C8,.24,-.45)
            if coro: pon(CENC,q,.26 if p%2 else .35,-.2,.08)
            if (coro or qb) and p%2: pon(APL[rng.integers(3)],q+hum(.004),.52,.1,.25)
        for p in ((0,4) if not qb else (0,)): pon(BOMBO,tb+p*C8,.74)
        for p,s,v in ((2,CS,.33),(3,CB,.20),(6,CA,.40),(7,CA,.34),(4,CB,.18)): pon(s,tb+p*C8+hum(),v,-.3,.12)
        r=a.rstrip('m7'); f=hz(r+'2'); f=f if f>62 else f*2; q5=hz(QUINTA[a]+'2'); q5=q5*2 if q5<f*.99 else q5; q3=hz(TERC[a]+'2'); q3=q3*2 if q3<f*.99 else q3
        sig=ac[(i+1)%L]
        for p,ff,d in ((0,f,2.6),(4,q3 if q3<150 else q5/1,1.6),(6,q5 if q5<190 else q5/2,1.5)): pon(bajo(ff,d*C8*.92),tb+p*C8+hum(.003),.33)
        tri=[hz(n+'4') for n in TRI[a]]; tri=[x if x<470 else x/2 for x in tri]
        if not qb:
            for p,v in ((2,1),(3,.6),(6,1),(7,.6)): pon(teclado(tri,.085),tb+p*C8+hum(.003),0.115*v,-.38,.12)
        if ult or (L==8 and i==3):
            for p,s,v in (((4,TA,.4),(5,TA,.45),(5.5,TB,.42),(6,TA,.5),(6.5,TA,.4),(7,TB,.5),(7.5,TB,.55)) if ult else ((6,TA,.34),(6.5,TA,.3),(7,TB,.42))): pon(s,tb+p*C8,v*.62,.25,.22)
    for p,n,d in notas(MEL[nom]):
        q=t0+p*C8+hum(.004); D=d*C8*(.9 if d>1 else .78); f=hz(n)
        if nom in('riff','B','B2'): pon(trompeta(f,D),q,.215,.18,.2); pon(trompeta(hz(tercera(n,ac[p//8])),D),q+.006,.145,.42,.2)
        if nom in('A','A2','B2'): pon(acordeon(f,D),q,.215 if nom[0]=='A' else .13,-.12,.2)
        if nom=='A2': pon(acordeon(hz(tercera(n,ac[p//8])),D),q,.12,-.4,.2)
        if qb: pon(guitarra(f,D),q,.52,-.05,.35); pon(guitarra(f*2,D),q+.004,.17,.3,.35)
    if nom in('A','A2'): # la guitarra contesta donde la melodía descansa
        for cb,s in ((1,"r 4 A4 1 D5 1 F5 1 A5 1"),(3,"r 4 D5 1 Bb4 1 A4 1 G4 1"),(7,"r 4 A4 1 D5 1 F5 1 E5 1")):
            for p,n,d in notas(s): pon(guitarra(hz(n),d*C8*.8),t0+(cb*8+p)*C8+hum(.004),.38,.5,.35)
    if nom in('A','A2'):
        for cb in (3,7): # y las trompetas pican
            for p in (4,5.5,7): [pon(trompeta(x*2,.09),t0+(cb*8+p)*C8,.085,.3,.2) for x in [hz(n+'4') for n in TRI[ac[cb]]]]
    if coro:
        for p in (4,6): [pon(trompeta(hz(n)*1,.12),t0+(7*8+p)*C8,.09,.3,.25) for n in ('D5','F5','A5')]
    c0+=L
# ---- sala y mezcla
t=T(1.25); ir=np.stack([fil(rng.standard_normal(len(t)),'band',[350,6500])*np.exp(-t*5.2)*np.minimum(1,t/.012) for _ in range(2)],1); ir/=np.sqrt((ir**2).sum(0))
rev=np.stack([fftconvolve(np.concatenate([eco[:,c],np.zeros(len(t))]),ir[:,c]) for c in (0,1)],1); r2=rev[:LARGO].copy(); cola=rev[LARGO:LARGO*2]; r2[:len(cola)]+=cola
m=seco+r2*.9; dob=np.concatenate([m,m]); dob=np.stack([fil(dob[:,c],'high',32) for c in (0,1)],1); m=dob[LARGO:]
m=m/np.sqrt((m**2).mean())*10**(-15.5/20); m=np.tanh(m*1.15)/1.05; pic=np.abs(m).max(); m*=min(1,.93/pic)
BORDE=int(.25*SR); sal=np.concatenate([m[-BORDE:],m,m[:BORDE]]) # orilla de sobra para que la vuelta calce en cualquier teléfono
(sal*32767).astype('<i2').tofile('/tmp/cumbia.raw')
subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar',str(SR),'-ac','2','-i','/tmp/cumbia.raw','-c:a','libmp3lame','-b:a','96k','-joint_stereo','1','cumbia.mp3'],check=True)
print('LARGO_SEG',LARGO/SR,'pico',round(float(np.abs(sal).max()),3)); np.save('/tmp/m.npy',m.astype(np.float32))

if 'medir' in sys.argv:
    du={f:len(AC[f])*COMPAS*SR for f,_ in FORMA}
    for f in ('riff','A','B','quiebre'): print(f,{k[1]:round(10*np.log10(v/du[f]),1) for k,v in sorted(GR.items(),key=lambda z:-z[1]) if k[0]==f})
    M=m.mean(1); F=np.abs(np.fft.rfft(M))**2; fr=np.fft.rfftfreq(len(M),1/SR); tot=F.sum(); print({f'{a}-{b}':round(10*np.log10(F[(fr>=a)&(fr<b)].sum()/tot),1) for a,b in ((30,80),(80,160),(160,320),(320,640),(640,1280),(1280,2560),(2560,5120),(5120,10000),(10000,16000))})
