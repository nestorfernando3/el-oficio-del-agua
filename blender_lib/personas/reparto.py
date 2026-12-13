"""Blender 4.2. Piezas en metros, +Y hacia la cara, Z vertical."""
import bpy, math, sys, random
from math import sin,cos,pi
from mathutils import Vector
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
from rostros import sculpt
out=Path(sys.argv[-1])
(out/'glb').mkdir(exist_ok=True,parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
materials={}
def material(h):
    if h not in materials:
        m=bpy.data.materials.new('Tinte_'+h)
        m.diffuse_color=tuple((int(h[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,)
        m.roughness=.78
        materials[h]=m
    return materials[h]
def grid(rings,color,caps=True):
    n=len(rings[0]);a=len(V)
    V.extend(p for ring in rings for p in ring)
    for i in range(len(rings)-1):
        for j in range(n):
            p=a+i*n+j;q=a+i*n+(j+1)%n
            F.append(((p,q,q+n,p+n),color))
    if caps:
        F.append((tuple(reversed(range(a,a+n))),color))
        b=len(V)-n
        F.append((tuple(range(b,b+n)),color))
def form(c,profile,x=0,y=0,n=20,fold=0):
    rings=[]
    for z,w,d,*offset in profile:
        ring=[]
        for j in range(n):
            a=2*pi*j/n
            k=1+fold*cos(10*a+.7*z)
            ring.append((x+w*cos(a)*k,y+d*sin(a)*k+(offset[0] if offset else 0),z))
        rings.append(ring)
    grid(rings,c)
def oval(c,x,y,z,w,d,h,n=10):
    form(c,[(z+h*sin(t),w*cos(t),d*cos(t)) for t in [-1.48,-1.05,-.56,0,.56,1.05,1.48]],x,y,n)
def line(c,a,b,r,r2=None,n=8):
    a,b=Vector(a),Vector(b);v=(b-a).normalized();u=v.orthogonal().normalized();w=v.cross(u)
    grid([[tuple(p+(cos(2*pi*i/n)*u+sin(2*pi*i/n)*w)*k) for i in range(n)] for p,k in [(a,r),(b,r2 or r)]],c)
def weave(c,x,y,z,w,d,r):
    for i in range(24):
        a=i*pi/12;b=a+pi/12
        line(c,(x+w*cos(a),y+d*sin(a),z),(x+w*cos(b),y+d*sin(b),z),r,n=5)
def finish(part):
    name=who+'_'+part
    m=bpy.data.meshes.new(name)
    m.from_pydata(V,[],[p for p,c in F])
    if part=='head':
        color=m.color_attributes.new(name="Pigmento", type='FLOAT_COLOR', domain='POINT')
        for point,c in zip(color.data,pigments):
            point.color=tuple((v/255)**2.2 for v in c)+(1.,)
    palette=list(dict.fromkeys(c for p,c in F))
    for c in palette:
        if part=='head':
            mat=bpy.data.materials.get(c)
            if not mat:
                mat=bpy.data.materials.new(c)
                mat.use_nodes=True
                tree=mat.node_tree
                tint=tree.nodes.new('ShaderNodeVertexColor')
                tint.layer_name='Pigmento'
                base=tree.nodes.get('Principled BSDF')
                base.inputs['Roughness'].default_value=.27 if c=='Ojo' else .64
                tree.links.new(tint.outputs['Color'],base.inputs['Base Color'])
            m.materials.append(mat)
        else:
            m.materials.append(material(c))
    for poly,(_,c) in zip(m.polygons,F):
        poly.material_index=palette.index(c);poly.use_smooth=True
    m.validate();m.update()
    obj=bpy.data.objects.new(name,m);col.objects.link(obj);obj.select_set(True)
    V.clear();F.clear()
V=[];F=[]
cast=[
('viajero','ae6241','ffedc3','264250','251716','b1321f'),
('elena','743820','fff3db','237778','221516','ef9a23'),
('ines','bd7151','ffce62','a43332','472629','fff3dd'),
('saul','935137','80ac9f','303743','453a34','774027'),
('tomasa','864228','f3b8a0','22476b','281a23','b62436'),
('jacinta','ab6c4a','bc6742','693753','a29b8b','f6d297'),
('remero','693021','fff4da','81401e','211b20','204e55'),
('alfarera','d79562','37867e','873349','452a21','f2cb59')]
cream='ffedcb';metal='e9a43f';ink='261619';hide='6d331b';light='c37031'
for i,(who,skin,shirt,pants,hair,accent) in enumerate(cast):
    col=bpy.data.collections.new(who.title());bpy.context.scene.collection.children.link(col)
    girl=i in (1,2,4,5,7)
    bpy.ops.object.select_all(action='DESELECT')
    for k,side in [(-1,'L'),(1,'R')]:
        x=.099*k
        form(pants,[(.456,.061,.065),(.502,.077,.076),(.526,.074,.078),(.746,.096,.109),(.847,.106,.12),(.937,.094,.099)],x)
        finish('thigh'+side)
        form(skin if girl else pants,[(.096,.054,.06),(.14,.074,.079),(.15,.072,.072),(.17,.078,.072),(.215,.056,.059),(.365,.077,.076,-.012),(.445,.067,.067),(.514,.069,.068)],x)
        form(ink,[(.004,.069,.128),(.033,.078,.142),(.041,.077,.139)],x,.055)
        form(hide,[(.037,.076,.14,.055),(.075,.078,.138,.055),(.098,.068,.109,.034),(.141,.065,.07)],x)
        for a in range(3):line(light,(x-.04,.115-a*.014,.097+a*.01),(x+.04,.115-a*.014,.097+a*.01),.004)
        finish('shin'+side)
        x=k*(.196 if girl else .216)
        form(shirt,[(1.074,.069,.072),(1.11,.074,.075),(1.15,.067,.072),(1.2,.076,.081),(1.32,.087,.095),(1.377,.075,.078),(1.408,.051,.057),(1.419,.019,.022)],x)
        form(accent if girl else cream,[(1.069,.075,.075),(1.09,.081,.084),(1.127,.078,.08)],x)
        finish('arm'+side)
        form(skin,[(.795,.032,.038,.046),(.84,.04,.043,.038),(.97,.057,.06,.015),(1.061,.059,.061),(1.113,.053,.055)],x)
        oval(skin,x,.053,.761,.037,.05,.068)
        for j in range(4):
            line(skin,(x,.02+j*.021,.748),(x-k*.013,.032+j*.019,.671+abs(j-2)*.012),.012,.009)
        line(skin,(x-k*.018,.081,.783),(x-k*.035,.111,.725),.018,.011)
        if girl:weave(metal,x,.04,.841,.042,.045,.007)
        finish('forearm'+side)
    if girl:
        form(pants,[(.184,.333,.258),(.232,.312,.24),(.36,.288,.229),(.64,.244,.196),(.86,.213,.154),(.983,.164,.134)],n=40,fold=.065)
        for z,w,d in [(.192,.342,.267),(.256,.317,.245),(.33,.301,.237)]:
            form(accent,[(z,w,d),(z+.019,w-.003,d-.003)],n=40,fold=.065)
    else:
        form(pants,[(.816,.198,.129),(.888,.204,.141),(.96,.185,.114)])
        form(hide,[(.896,.207,.144),(.948,.199,.14)])
    profile=[(.888,.198,.145),(.962,.183,.137),(1,.194,.147),(1.032,.178,.137),(1.056,.184,.138),(1.12,.179,.137),(1.253,.214,.153,.009),(1.345,.234,.135),(1.38,.224,.123),(1.418,.16,.096),(1.45,.079,.082)]
    form(shirt,[(z,w*(.91 if girl else 1),d,*v) for z,w,d,*v in profile],n=30,fold=.017)
    for z in [1.07,1.14,1.21,1.28,1.35]:
        oval(metal,0,.163-abs(z-1.25)*.16,z,.009,.006,.009)
    form(skin,[(1.398,.075,.072),(1.535,.06,.068)])
    form(accent,[(1.398,.177,.117),(1.42,.159,.119),(1.434,.137,.093),(1.464,.101,.093)])
    if girl:
        form(accent,[(.91,.204,.156),(.966,.182,.147),(.982,.181,.147)])
        for j in range(13):
            a=j*pi/12
            oval(metal,.151*cos(a),.073+.09*sin(a),1.406-.114*sin(a),.011,.011,.013)
    if i==0:
        for k in (-1,1):
            points=[(-.175,k*.083,1.406),(-.092,k*.145,1.289),(.01,k*.165,1.165),(.105,k*.133,1.021),(.202,k*.083,.886)]
            for a,b in zip(points,points[1:]):line(hide,a,b,.029)
        oval(hide,.217,-.08,.826,.147,.107,.156,18)
        oval(light,.214,-.157,.867,.133,.05,.088,18)
        for t in [-.06,-.02,.02,.06]:
            line(cream,(.214+t,-.207,.859),(.23+t,-.207,.898),.005)
        oval(metal,.214,-.209,.84,.019,.01,.019)
        line(accent,(-.039,-.107,1.431),(-.137,-.146,1.213),.034,.048)
    if i==3:
        form(hide,[(.65,.223,.175),(.88,.219,.165),(.96,.21,.158)])
        for k in [-1,1]:line(hide,(.162*k,.091,1.39),(.092*k,.162,.94),.019)
    finish('torso')
    # Hair cap, locks and earrings. The facial surfaces are added last.
    oval(hair,0,-.044,1.667,.094,.105,.11,32)
    for k in (-1,1):
        if girl:
            oval(metal,k*.103,.014,1.56,.006,.006,.006)
            line(metal,(k*.103,.014,1.558),(k*.106,.014,1.539),.0017)
            oval(metal,k*.106,.014,1.534,.008,.008,.014,14)
            oval('ffed9c',k*.105,.021,1.536,.003,.0018,.005)
    if girl:
        if i in (2,4,7):
            for j in range(10):
                oval(hair,.016*cos(j*pi),-.131,1.645-j*.035,.056-.002*j,.054,.051)
            oval(accent,0,-.132,1.33,.053,.044,.02)
        else:oval(hair,0,-.129,1.65,.094,.096,.092)
        if i in (2,5):
            for j in range(8):
                t=j*pi/4
                oval('e83756' if j%2==0 else 'ff6163',.101+.018*sin(t),.093+.014*sin(t),1.684+.025*cos(t),.017,.016,.017,18)
            oval('ffe274',.114,.115,1.683,.013,.016,.016)
    if i==6:
        form('edbb65',[(1.698,.128,.145),(1.689,.211,.215),(1.7,.302,.312),(1.727,.345,.352),(1.74,.344,.35),(1.708,.294,.305),(1.706,.159,.171),(1.782,.152,.17),(1.841,.122,.136),(1.859,.105,.125),(1.841,.066,.086)],n=40)
        for j in range(5):weave('946032',0,0,1.711+j*.004,.244+.021*j,.251+.021*j,.0029)
        form(ink,[(1.708,.161,.175),(1.754,.157,.174)],n=32)
        for j in range(22):
            a=pi*j/11
            oval(cream,.158*cos(a),.175*sin(a),1.731,.009,.009,.009,6)
    # Bake the full head palette to a vertex colour attribute for glTF.
    pigments=[None]*len(V)
    for face,c in F:
        for idx in face:
            pigments[idx]=tuple(int(c[j:j+2],16) for j in (0,2,4))
    F[:]=[(face,'Tocado') for face,_ in F]
    verts,faces=sculpt(i,hair)
    offset=len(V)
    for v,c in verts:
        V.append(v)
        pigments.append(c)
    for face,kind in faces:F.append((tuple(offset+j for j in face),kind))
    finish('head')
    bpy.ops.export_scene.gltf(filepath=str(out/'glb'/(who+'.glb')),export_format='GLB',use_selection=True,export_yup=True,export_animations=False)
    for ob in col.objects:ob.location.x=(i-3.5)*.94
bpy.ops.wm.save_as_mainfile(filepath=str(out/'reparto.blend'))
