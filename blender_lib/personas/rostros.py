"""Superficies del rostro en mm. Origen a la altura de los ojos, +Y anterior."""
from math import asin as math_asin, pi, sin, cos, sqrt, exp
from random import Random
from functools import lru_cache

def rgb(h):
    return tuple(int(h[i:i+2],16) for i in (0,2,4))

def mix(c,d,t):
    t=max(0,min(1,t))
    return tuple(a+(b-a)*t for a,b in zip(c,d))

def light(c,f):
    return tuple(min(255,v*f) for v in c)

def g(x,w):
    return exp(-(x/w)**2)

def curve(points,t):
    # Interpolación cúbica con tangentes centradas.
    j=min(len(points)-2,max(0,int(t)))
    u=t-j
    a,b,c,d=[points[max(0,min(len(points)-1,k))] for k in range(j-1,j+3)]
    return tuple(y+.5*u*(z-x+u*(2*x-5*y+4*z-w+u*(3*(y-z)+w-x))) for x,y,z,w in zip(a,b,c,d))

def sculpt(i,hair):
    # Anchura, mandíbula, distancia de los ojos, abertura, inclinación,
    # nariz, boca, sonrisa, labios, piel, iris.
    W,J,E,H,T,N,M,S,L,tone,iris=[
        (1,.99,38,9,1,1,33,5,.85,'bd7353','995532'),
        (.975,.96,39,10,2.6,1.14,36,8,1.18,'914f37','904a23'),
        (.96,.91,37,10.4,1.5,.89,32,6,.98,'d08a69','866031'),
        (1.06,1.12,39,7.7,.7,1.04,34,3,.80,'a16049','865a32'),
        (1,.98,38,9.6,3,1.05,34,4,1.12,'a75d42','713c29'),
        (.985,1.05,37,7.4,.4,.95,33,7,.77,'be8160','79523a'),
        (1.045,1.07,40,8.6,1.6,1.22,37,7,1.05,'81432f','693421'),
        (.95,.95,37,9.3,2.3,.90,32,8,.95,'e1a077','80672c')][i]
    female=i not in (0,3,6)
    skin=rgb(tone); iris=rgb(iris); hair=rgb(hair)
    brow=hair if i!=5 else rgb('694e47')
    liner=rgb('2a151b'); shadow=rgb('60232a')
    rng=Random(27+i)
    V=[]; F=[]
    def surface(n,m,fn,kind='Piel',reverse=False):
        base=len(V)
        for j in range(m+1):
            for k in range(n+1):
                x,y,z,c=fn(k/n,j/m)
                V.append(((x/1000,y/1000,1.61+z/1000),c))
                if j and k:
                    a=base+j*(n+1)+k
                    ids=(a,a-n-1,a-n-2,a-1)
                    F.append((ids[::-1] if reverse else ids,kind))
    def oval(x,y,z,w,d,h,col,kind='Piel',n=14,m=8,tilt=0):
        def vertex(u,v):
            a=u*2*pi;b=(v-.5)*pi; dx=w*cos(a)*cos(b)
            return x+dx,y+d*sin(a)*cos(b),z+h*sin(b)+dx*tilt,col
        surface(n,m,vertex,kind,True)
    # Horizontal cross sections from chin to crown. Separate front and back depths.
    profile=[(-126,2,73,70),(-123,24,95,42),(-115,39,107,7),
             (-101,55,110,-26),(-81,71,110,-60),(-56,84,109,-87),
             (-30,93,109,-109),(-11,97,108,-121),(10,97,106,-128),
             (30,96,110,-132),(60,97,108,-130),(90,94,98,-118),
             (117,81,78,-100),(140,58,51,-81),(152,33,26,-49),(157,2,-8,-12)]
    @lru_cache(maxsize=4096)
    def section(z):
        j=next((j for j in range(len(profile)-1) if profile[j+1][0]>=z),len(profile)-2)
        t=max(0,min(1,(z-profile[j][0])/(profile[j+1][0]-profile[j][0])))
        _,w,d,b=curve(profile,j+t)
        return w*W*(1+(J-1)*g(z+85,34)),d,b
    def front(x,z):
        w,d,b=section(z)
        r=abs(x); a=min(1,r/w); f=sqrt(max(0,1-a*a))
        depth=(b+d)/2+(d-b)/2*f*(1+.28*a*a)
        # Brow plane, sockets, upper cheeks and muzzle.
        relief= -10*g(r-E,24)*g(z-2,15)+5*g(r-E,31)*g(z-23,10)
        relief+= 9*g(r-53,29)*g(z+21,21)+6*g(r,39)*g(z+65,26)
        relief+= 3.5*g(r,24)*g(z+101,15)-2.8*g(r,21)*g(z+86,7)
        relief+= 1.2*g(r-5,3)*g(z+55,8)
        # A single continuous bridge, tip, columella and paired alae.
        relief+= (17 if female else 21)*g(r,12*N)*g(z+13,32)
        relief+= 22*g(r,14*N)*g(z+30,11)+5*g(r,6)*g(z+40,5)
        relief+= 12*g(r-14*N,7*N)*g(z+36,8)-2*g(r-22*N,3)*g(z+37,8)
        relief-= (1 if i!=5 else 2.6)*g(r-(23*N-.43*(z+40)),4)*g(z+54,18)
        return depth+relief*f
    def paint(x,z):
        r=abs(x)
        c=light(skin,1-.18*g(r-E,29)*g(z-4,16)-.19*g(r,19)*g(z+43,5)
                -.16*g(r,23)*g(z+85,7)-.23*g(r-M,5)*g(z+69-S,5)
                -.14*g(r-86,25)-.15*g(z-80,20))
        c=mix(c,(204,68,65),(.235 if female else .13)*g(r-58,26)*g(z+27,16))
        c=mix(c,(176,56,46),.15*g(r,17)*g(z+34,10))
        c=mix(c,shadow,.17*g(r-E,25)*g(z-11,7))
        if i in (0,3,6):
            c=mix(c,(46,34,37),(.45 if i==3 else .235)*g(z+95,38)*(1-g(r,37)*g(z+66,18)))
        return c
    def skull(u,v):
        z=-126+283*v
        w,d,b=section(z)
        a=(u-.5)*pi
        x=w*sin(a)
        return x,front(x,z),z,paint(x,z)
    surface(96,100,skull)
    def back(u,v):
        z=-126+283*v;w,d,b=section(z);a=pi*(u-.5)
        return -w*sin(a),(b+d)/2-(d-b)/2*cos(a),z,light(skin,.86)
    surface(32,100,back)
    for k in [-1,1]:
        def strip(n,m,fn,kind='Piel'):
            surface(n,m,fn,kind,k<0)
        # Ear helix and concha.
        ex=k*W*97
        oval(ex,1,-20,18,14,34,light(skin,.96))
        oval(ex+k*6,11,-17,10,5,22,mix(skin,shadow,.44))
        oval(ex+k*2,15,-21,6,4,13,light(skin,1.04))
        # Nostrils follow the curvature of the underside of the nose.
        def nostril(u,v):
            x=(11+4.25*cos(pi*u))*N
            z=-40+(v-.5)*3.35*sin(pi*u)+.16*(x/N-11)
            return k*x,front(x,z)+.8,z,mix(mix(shadow,skin,.25),liner,sin(pi*u)*.4)
        surface(12,4,nostril,reverse=k>0)
        # Eye patches share one boundary with the top and bottom lids.
        A=(20.3 if female else 19.2)*(1 if i!=5 else .93)
        def eyelid(t):
            f=max(0,1-t*t)**.75
            return T*t- .64*H*f, T*t+.92*H*f*(1-.14*t)
        def globe(t,z):
            x=E+A*t
            return front(x,z)+1.3+max(0,1-t*t)*(6.4-.026*z*z)
        def sclera(u,v):
            t=2*u-1;lo,hi=eyelid(t);z=lo+(hi-lo)*v
            c=mix(rgb('fce9d8'),rgb('a3635b'),.62*abs(t)**4)
            return k*(E+A*t),globe(t,z),z,light(c,1-.28*v**4)
        strip(32,10,sclera,'Ojo')
        R=H*1.058
        def disc(radius,offset,fn,dx=-1.05,dz=1.05):
            def patch(u,v):
                s=2*u-1;t=(radius*s+dx)/A
                lo,hi=eyelid(t)
                dy=radius*sqrt(max(0,1-s*s))
                z=max(lo,dz-dy)*(1-v)+min(hi,dz+dy)*v
                r=sqrt(s*s+((z-dz)/radius)**2)
                return k*(E+A*t),globe(t,z)+offset,z,fn(r,s,z)
            strip(32 if radius>6 else 14,20 if radius>6 else 8,patch,'Ojo')
        def color(r,s,z):
            c=light(iris,1.05-.7*z/R+.09*cos(38*s))
            return mix(c,liner,max((r-.79)*5,(.6-r)*6))
        disc(R,.42,color)
        disc(.51*R,.78,lambda *args:rgb('150f17'))
        disc(1.95,1.08,lambda *args:rgb('ffffff'),-1.05+3.2*k,3.6)
        disc(.8,1.08,lambda *args:rgb('ffdfa6'),-1.05-3.5*k,-3.3)
        def lash(u,v):
            t=u*2-1;lo,hi=eyelid(t)
            z=hi+(v-.22)*(1.1+(2.65 if female else 1.65)*u)*sin(pi*u)**.32
            return k*(E+A*t),globe(t,hi)+1.32,z,liner
        strip(36,3,lash,'Pestaña')
        def lid(u,v):
            t=2*u-1;lo,hi=eyelid(t)
            z=lo-v*4*sin(pi*u)
            c=mix(mix(skin,shadow,.53),paint(E+A*t,z),sqrt(v))
            return k*(E+A*t),globe(t,lo)*(1-v)+(front(E+A*t,z)+.24)*v+.65*sin(v*pi),z,c
        surface(32,5,lid,reverse=k>0)
        def fold(u,v):
            t=u*1.9-.93; x=E+A*t
            z=eyelid(t)[1]+(3.5+v*1.65)*sin(pi*u)**.6
            return k*x,front(x,z)+.48,z,mix(paint(x,z),shadow,.59*sin(pi*u))
        strip(26,2,fold)
        def eyebrow(u,v):
            x=17.5+51*u
            z=25+(7 if female else 4.8)*sin(pi*(u**1.34)) + 1.2*k*(1-u)-(6 if female else 5)*u**3
            z+=(v-.5)*(7 if female else 9)*sin(pi*u)**.25*(1.24-.89*u)
            return k*x,front(x,z)+1.1+.7*sin(pi*v),z,mix(brow,skin,.29*v+.23*g(u,.15))
        strip(28,5,eyebrow)
        if female:
            for j in range(6):
                t=.43+.093*j; hi=eyelid(t)[1];x=E+A*t
                def flick(u,v):
                    return k*(x+u*(2+j*.77)),globe(t,hi)+1.4+2*u,hi+u*u*4+(v-.5)*(1-u)*2,liner
                strip(5,1,flick,'Pestaña')
        if i in (3,5):
            for j in range(2):
                def crease(u,v):
                    x=E+19+13*u
                    z=-3-j*3-u*(2+j*6)+(v-.5)*1.2
                    return k*x,front(x,z)+.45,z,light(paint(x,z),1-.23*sin(pi*u))
                strip(10,1,crease)
    # Cupid's bow, vermilion border and the shadow at the corners.
    lip=mix(skin,rgb('a1283d'),.58 if female else .22)
    def mouth(t):
        return -69+(S+1)*t*t+.72*g(abs(t)-.28,.17)-.43*g(t,.14)+.95*t
    def lips(u,v):
        t=2*u-1;x=M*t; q=1-t*t
        dz=(v-.5)*2; upper=dz>0
        h=(7+2*g(abs(t)-.28,.19) if upper else 10)*L
        z=mouth(t)+dz*h*q**.7*(1 if female else .8)
        y=front(x,z)+.47+q*(1-abs(dz))**.7*(4+(5 if upper else 7)*sin(abs(dz)*pi))
        c=light(lip,.91 if upper else 1.10+.10*g(dz+.5,.25))
        return x,y,z,mix(c,paint(x,z),abs(dz)**6)
    surface(46,14,lips)
    def seam(u,v):
        t=2*u-1; x=t*M; z=mouth(t)+(v-.5)*1.86*(1-t*t)**.4
        return x,front(x,z)+1.1+5.6*(1-t*t),z,mix(shadow,liner,.38)
    surface(46,2,seam)
    if i in (2,7,0):
        for j in range(42):
            x=rng.choice([-1,1])*rng.uniform(23,68)
            z=rng.uniform(-32,-14)
            r=rng.uniform(.4,1.28)
            oval(x,front(x,z)+.45,z,r,.3,r,light(paint(x,z),.76),'Piel',6,3)
    if i in (3,6):
        for k in [-1,1]:
            def moustache(u,v):
                x=1+37*u
                z=-53-10*u**1.8+12*(v-.5)*sin(pi*u)**.4
                return k*x,front(x,z)+2+2*sin(v*pi),z,light(hair,.75+.35*v+.16*cos(u*47))
            surface(34,6,moustache,reverse=k<0)
    # Follow the skull from the temples to the crown. Each lock sweeps back
    # along the surface, tapering to the part. Vary the curl for every sitter.
    def locks(u,v):
        a=(u-.5)*2*pi
        flow=[.63,.23,-.63,.9,.26,-.43,.42,.78][i]
        fringe=[63,69,64,67,68,62,67,64][i]
        root=-43+fringe*max(0,cos(a))**.5+44*max(0,cos(a))**.13
        root+=6*sin(4*a+i)+3*cos(9*a)+8*sin(2*a)*flow
        curl=22 if i in (1,4,6) else 15
        wave=curl*a+.62*sin(5*a)+.83*sin(10*v+i)
        tilt=math_asin((root-26)/158)*(1-v)+v*pi*.5
        th=a+flow*(sin(2.3*v)+.08*sin(8*v))
        height=(3.3*cos(wave)+1.2*sin(2*wave)+3*sin(3*a+7*v))*sin(pi*(v**.55))
        thick=(1-exp(-v*36))*(1-v**6)
        r=(1+.17*thick+.01*height)*cos(tilt)
        x=W*99*r*sin(th)
        y=-8+125*r*cos(th)
        z=26+(158+height+6*thick)*sin(tilt)
        if v<.045:
            # Tuck roots under the skin at the hairline.
            f=1-.093*max(0,1-v/.045)
            x*=f;y*=f
        if i in (1,4):
            # Compress the hair underneath the wrapped fabric.
            gather=max(0,min(1,(z-42)/22))
            x*=1-.15*gather
            y*=1-.2*gather
        dye=1+.15*cos(wave)+.07*sin(wave*3)+.075*cos(7*a)
        c=mix(light(hair,dye),(228,172,120),.13*g(v-.36,.12)*(.7+.3*cos(wave)))
        return x,y,z,c
    surface(182,32,locks,'Tocado')
    if i in (1,4):
        fabric=rgb('ec9c25' if i==1 else 'bf2846')
        gold=rgb('ffcc60')
        # Three draped folds with a woven selvedge around the lower edge.
        def wrap(u,v):
            a=u*2*pi
            swing=sin(a+i*.6)
            r=1+.095*sin(v*pi)+.022*sin(3*a+v*5)
            z=61+v*112+14*swing*cos(v*pi)
            relief=sin(v*6*pi+1.3*cos(a))
            r+=.024*relief+.021*sin(5*a)
            line=(v*54+1.3*cos(a)*9/pi)%18
            c=light(fabric,.94+.09*relief+.032*sin(34*a))
            if v<.09 and v>.034:c=mix(c,gold,.86)
            if line<1:c=mix(c,gold,.15)
            return 133*r*cos(a),-13+147*r*sin(a),z,c
        surface(96,54,wrap,'Tocado',True)
        oval(0,-14,151,135,148,59,fabric,'Tocado',40,16)
        for j in range(7):
            a=j*2*pi/7
            oval(-84+26*cos(a),110+11*sin(a),151+28*sin(a),32,32,31,
                 light(fabric,.9+.13*sin(a)),'Tocado',20,12)
        oval(-84,139,150,24,18,24,light(fabric,1.07),'Tocado',20,12)
        oval(-84,155,151,10,6,10,gold,'Tocado',18,10)
    return V,F
