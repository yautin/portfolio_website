"""Build the After Midnight garage in an isolated Blender 5.2 background job.

Run from repository root with blender --background --factory-startup
--python-exit-code 1 --python arcade/tools/garage.py -- 0
Use indices 0, 1 or 2. With none specified all three masters are rebuilt.
Coordinates in metres. X points right, Y points forward, Z is up.
"""
from collections import defaultdict
from math import cos, sin, pi, sqrt, radians
from pathlib import Path
import sys
import bpy
import bmesh
from mathutils import Vector, Euler

root = Path(__file__).resolve().parents[2]
masters = root.parent / 'Arcade-Studio' / 'After-Midnight' / 'Blender'
output = root / 'public' / 'arcade' / 'after-midnight'
for folder in [masters, output]:
    folder.mkdir(exist_ok=True, parents=True)

def finish(name, color, metal, rough):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    for prop, value in [('Base Color', (*color, 1)), ('Metallic', metal), ('Roughness', rough)]:
        mat.node_tree.nodes.get('Principled BSDF').inputs[prop].default_value = value
    mat.diffuse_color = (*color, 1)
    styles[name] = mat

def palette():
    finish('Pearl', (.95,.88,.77),.33,.22)
    finish('Glazing', (.024,.034,.074),.56,.11)
    finish('Tyre', (.013,.011,.022),0,.76)
    finish('Carbon', (.019,.021,.037),.5,.34)
    finish('Chrome', (.54,.62,.69),.87,.19)
    finish('Brake', (.98,.008,.015),.1,.21)
    finish('Reflector', (.33,.005,.012),.3,.22)
    finish('Stripe', (.85,.044,.006),.32,.25)
    finish('Amber', (1,.28,.024),.27,.25)
    finish('Headlight', (1,.86,.52),.14,.09)
    finish('Alloy', (.18,.20,.24),.81,.28)
    finish('Tag', (.77,.49,.14),.22,.27)

def mesh(material, points, faces, smooth=False, bevel=0):
    # Store by surface treatment. Combine parts before export to reduce draw calls.
    verts, polys = parts[pivot,material,smooth,bevel]
    offset = len(verts)
    verts.extend(points)
    polys.extend([tuple(offset+i for i in face) for face in faces])

def plate(material, points):
    mesh(material, points, [list(range(len(points)))])

def between(a,b,count,close=True):
    for i in range(count if close else count-1):
        j=(i+1)%count
        yield a+i,a+j,b+j,b+i

def section(material, rings, smooth=False, bevel=0, caps=True, closed=True):
    n=len(rings[0])
    last=(len(rings)-1)*n
    faces=[]
    for i in range(0,last,n):
        faces.extend(between(i,i+n,n,closed))
    if caps:
        faces.extend([tuple(reversed(range(n))),tuple(range(last,last+n))])
    mesh(material, [v for r in rings for v in r], faces, smooth, bevel)

def box(material,x,y,z,w,d,h,bevel=0,rot=(0,0,0)):
    rot = Euler(rot).to_matrix()
    origin = Vector((x,y,z))
    section(material, [[origin + rot @ Vector((a*w/2,b*d/2,c*h/2))
                        for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]] for c in [-1,1]], False, bevel)

def rod(material,start,end,radius,n=8):
    axis=(Vector(end)-Vector(start)).normalized()
    q=axis.orthogonal().normalized()*radius
    r=axis.cross(q)
    section(material, [[Vector(p)+q*cos(i*2*pi/n)+r*sin(i*2*pi/n) for i in range(n)]
                     for p in (start,end)],True)

def wheel(wid,depth,radius,side,front,model):
    global pivot
    pivot='Wheel'+('F' if front else 'R')+('R' if side==1 else 'L')
    positions[pivot]=(side*wid,depth,radius)
    tyre=.129 if front else .152
    r=radius
    face=tyre+.002
    def revolve(material,profile,n=36,smooth=True,full=False):
        section(material,[[(side*x,cos(2*pi*i/n)*size,sin(2*pi*i/n)*size) for i in range(n)]
                         for x,size in profile], smooth, 0, full)
    # Sidewall, crown and circumferential rain channels.
    revolve('Tyre',[(-tyre,.205),(-tyre,.270),(-tyre+.011,r-.018),(-tyre+.035,r),
                     (-.039,r),(-.033,r-.01),(-.026,r),(.023,r),(.03,r-.012),(.038,r),
                     (tyre-.028,r),(tyre-.005,r-.017),(tyre,r-.042),(tyre+.004,.23),
                     (tyre-.005,.212),(-tyre,.205)])
    revolve('Carbon',[(face,.213),(face+.004,.215),(face+.004,.219),(face,.221)])
    revolve('Chrome',[(-tyre+.03,.203),(face-.005,.21),(face+.006,.204),(face+.003,.193),(face-.038,.172)])
    revolve('Alloy',[(face-.065,.176),(face-.06,.176)],28,True,True)
    revolve('Carbon',[(face-.053,.102),(face-.04,.102)],24,True,True)
    box('Stripe',side*(face-.048),.119,0,.034,.068,.181,.008)
    spokes=[8,6,5][model]
    for i in range(spokes):
        a=2*pi*i/spokes
        def vertex(rad,ang,offset):
            return (side*(face+offset),rad*cos(a+ang),rad*sin(a+ang))
        section('Alloy' if model==0 else 'Chrome',[
            [vertex(.044,-.38,x),vertex(.196,-.16,x-.016),vertex(.196,.1,x-.016),vertex(.044,.26,x)]
            for x in [-.02,.005]])
        rod('Chrome',vertex(.055,-.25,.006),vertex(.19,-.14,-.01),.005,5)
        rod('Tyre',vertex(.154,.22,-.06),vertex(.154,.22,-.056),.009,6)
    revolve('Chrome',[(face-.012,.065),(face+.01,.057)],18,True,True)
    revolve('Carbon',[(face+.011,.046),(face+.015,.045)],16,True,True)
    for i in range(5):
        ang=i*2*pi/5
        rod('Chrome',(side*(face+.014),.031*cos(ang),.031*sin(ang)),
            (side*(face+.02),.031*cos(ang),.031*sin(ang)),.006,6)
    pivot='Chassis'

def body(m):
    length=[4.48,4.08,4.85][m]
    half=length/2
    rear=-half
    base=[1.429,1.29,1.515][m]
    radius=[.33,.34,.351][m]
    wide=[.993,.964,1.007][m]
    trunk=[.872,.94,.852][m]
    nose=[.634,.747,.686][m]
    high=[1.264,1.337,1.21][m]
    glassback=[-1.76,-1.635,-2.06][m]
    glassfront=[1.04,1.18,1.22][m]
    topback=[-.725,-1.104,-.68][m]
    topfront=[.175,.387,.19][m]
    arch=radius+.066
    def envelope(y):
        t=(y+half)/length
        f=max(0,1-abs(abs(y)-base)/.63)
        w=wide-.048*(1-f)**2-.044*max(0,1-(half-abs(y))/.35)
        z=trunk+(nose-trunk)*t**1.6+.044*f
        return w,z
    ys=sorted({round(y,5) for y in [-half,-half+.04,-half+.18,half-.23,half-.055,half,0,glassfront,glassback,topfront,topback]+
               [s*base+t for s in [-1,1] for t in [-.62,-.46,.46,.62]+[arch*cos(i*pi/22) for i in range(23)]]})
    rings=[]
    for y in ys:
        w,z=envelope(y)
        a=abs(abs(y)-base)
        floor=.157 if abs(y)<base else (.315 if y<0 else .205)
        low=radius+sqrt(max(0,arch**2-a*a)) if a<=arch+.00001 else floor
        corner=.054 if a>arch else .012
        low=min(low,z-.035)
        right=[(w-.073,y,low),(w-.018,y,low+corner*.36),(w,y,low+corner),
               (w,y,max(z-.086,low+corner*1.21)),(w-.018,y,z-.029),(w-.065,y,z),(w*.7,y,z+.013)]
        rings.append(right+[(-x,y,z) for x,y,z in reversed(right)])
    section('Pearl',rings,True)
    box('Carbon',0,.263,.17,1.642,length-.999,.116,.024)
    for side in [-1,1]:
        # Wheel flares with a black inner liner.
        for wheelbase in [-base,base]:
            rod('Tyre',(side*(wide-.32),wheelbase,radius),
                (side*(wide-.064),wheelbase,radius),arch-.003,36)
            arc=[]
            inner=[]
            for i in range(25):
                a=pi*i/24
                strip=[]
                liner=[]
                for dr,dx in [(-.006,-.015),(.001,.011),(.019,.019),(.036,.002)]:
                    y=wheelbase+(arch+dr)*cos(a)
                    w,z=envelope(y)
                    strip.append((side*(w+dx),y,radius+(arch+dr)*sin(a)))
                for dx in [-.021,-.312]:
                    liner.append((side*(w+dx),wheelbase+(arch-.006)*cos(a),radius+(arch-.006)*sin(a)))
                arc.append(strip)
                inner.append(liner)
            section('Pearl',arc,True,0,False,False)
            section('Carbon',inner,True,0,False,False)
            wheel(wide-.15,wheelbase,radius,side,wheelbase>0,m)
        box('Carbon',side*(wide-.06),0,.145,.131,base*2-.803,.105,.022)
        box('Pearl',side*(wide-.043),0,.211,.098,base*2-.798,.1,.014)
        for start,end in [(-half,-base-.345),(-base+.357,base-.35),(base+.346,half)]:
            segment=[]
            for y in [start]+[s for s in ys if start<s<end]+[end]:
                w,z=envelope(y)
                segment.append([(side*(w+.007),y,.51+t) for t in [-.014,.015]])
            section('Stripe',segment,False,0,False,False)
        for y in [-base+.49,base-.48]:
            w,z=envelope(y)
            rod('Carbon',(side*(w+.005),y,.256),(side*(w+.004),y,z-.054),.004,5)
        box('Carbon',side*(wide-.019),-.551,.645,.032,.18,.04,.008)
        box('Chrome',side*(wide-.002),-.55,.648,.011,.128,.016)
        box('Amber',side*(wide-.029),half-.269,.512,.024,.135,.05,.006)

    def cabin(t,y):
        w,z=envelope(y)
        h=z-.035+t*(high-z+.035)
        x=w-.079-t*(w-.73)
        return x,h

    sections=[]
    for t,y in [(0,glassback),(.91,topback-.093),(1,topback),(1,topfront),(.93,topfront+.074),(0,glassfront)]:
        w,z=cabin(t,y)
        sections.append([(-w,y,z-.082),(-w+.071,y,z-.013),(-w+.16,y,z), (0,y,z+.023),
                        (w-.16,y,z),(w-.071,y,z-.013),(w,y,z-.082),(w,y,.695),(-w,y,.695)])
    section('Glazing',sections)
    # Roof skin, pillars, quarter glass, bead trims and mirrors.
    roof=[]
    for y,h in [(topback-.08,-.024),(topback,.009),(topfront,.012),(topfront+.063,-.019)]:
        roof.append([(-.7,y,high+h-.044),(-.649,y,high+h),(-.38,y,high+h+.026),
                     (.38,y,high+h+.026),(.649,y,high+h),(.7,y,high+h-.044)])
    section('Pearl',roof,True,0,False,False)
    for side in [-1,1]:
        x1,z1=cabin(0,glassback)
        x2,z2=cabin(0,glassfront)
        rear_top=(side*.689,topback,high-.036)
        front_top=(side*.689,topfront,high-.036)
        rear_base=(side*(x1+.015),glassback,z1)
        front_base=(side*(x2+.025),glassfront,z2)
        plate('Glazing',[rear_base,rear_top,front_top,front_base])
        rod('Pearl',front_base,front_top,.037)
        rod('Pearl',rear_base,rear_top,.046)
        rod('Pearl',rear_top,front_top,.039)
        rod('Carbon',rear_base,front_base,.024)
        rod('Chrome',rear_base,front_base,.011,5)
        rod('Carbon',(side*.708,topback+.091,high-.051),(side*.89,topback+.035,.814),.033)
        plate('Pearl',[rear_base,rear_top,(side*.708,topback+.07,high-.074),(side*.892,topback-.084,.824)])
        rod('Carbon',(side*.846,.705,.826),(side*1.015,.674,.886),.022)
        box('Carbon',side*1.056,.692,.904,.203,.136,.105,.028,(0,0,side*.17))
        box('Pearl',side*1.06,.719,.924,.21,.102,.076,.023,(0,0,side*.17))
        box('Glazing',side*1.056,.622,.902,.154,.018,.065,.006,(0,0,side*.17))
    if m!=1:
        n=8 if m==0 else 10
        slope=(high-trunk)/(topback-glassback)
        # Louvres float just above the rear glass.
        for i in range(n):
            f=(i+.68)/(n+.3)
            y=glassback+(topback-glassback)*f
            z=trunk+(high-trunk)*f+.037
            w=.816-.161*f
            box('Carbon',0,y,z,2*w,.107,.036,.008,(slope*.33,0,0))
            box('Alloy',0,y-.048,z+.013,2*w-.028,.007,.011)
    else:
        box('Carbon',0,-1.19,high+.013,1.59,.21,.074,.014)
        rod('Carbon',(-.64,-1.61,1.007),(.24,-1.39,1.122),.019)

    # Thick sweeping bumper. Twin inset combination lamps are independently emissive.
    back=rear-.034
    box('Pearl',0,rear-.014,.431,1.888,.214,.196,.052)
    box('Carbon',0,rear-.017,.331,1.575,.158,.061,.02)
    box('Carbon',0,back-.088,.482,1.862,.018,.043,.007)
    box('Carbon',0,back,.674,1.821,.089,.299,.029)
    box('Pearl',0,back,.841,1.832,.082,.063,.016)
    box('Chrome',0,back-.048,.788,1.683,.01,.008)
    box('Carbon',0,back-.091,.375,.601,.04,.189,.008)
    box('Tag',0,back-.117,.375,.43,.011,.139,.004)
    box('Glazing',0,back-.052,.667,.45,.012,.107,.004)
    # Stamped tag on the painted rear bumper.
    glyphs={'A':[2,5,7,5,5],'M':[5,7,7,5,5],'0':[7,5,5,5,7],'8':[7,5,7,5,7],'6':[7,4,7,5,7],
            'S':[7,4,7,1,7],'T':[7,2,2,2,2],'7':[7,1,1,1,1],'1':[2,6,2,2,7]}
    for i,letter in enumerate(['AM 086','AM S71','AM T80'][m]):
        if letter==' ': continue
        for j,row in enumerate(glyphs[letter]):
            for k in range(3):
                if row&(4>>k):
                    box('Carbon',(i-2.5)*.062+(k-1)*.016,back-.126,.375+(2-j)*.018,.016,.002,.018)
    for a in [-1,1]:
        rod('Chrome',(a*.051,back-.066,.699),(a*.011,back-.066,.643),.009,6)
        rod('Chrome',(a*.02,back-.066,.669),(a*.094,back-.066,.669),.006,6)
    for i in range(8):
        box('Tyre',0,back-.05,.56+.024*i,.552,.014,.009)
    for side in [-1,1]:
        box('Reflector',side*.588,back-.05,.664,.533,.026,.205,.011)
        box('Amber',side*.864,back-.053,.659,.036,.024,.18,.005)
        if m==1:
            for x in [.409,.559,.709]:
                box('Brake',side*x,back-.073,.669,.109,.023,.168,.009)
        else:
            for i in [0,1]:
                x=(.579 if m==0 else .524)+(.0 if m==0 else .065)*i
                box('Brake',side*x,back-.071,.617+.091*i,.487 if m==0 else .57,.018,.055,.009)
                for n in range(4):
                    box('Reflector',side*(x-.18+.12*n),back-.083,.617+.091*i,.004,.004,.047)
        box('Reflector',side*.761,back-.097,.361,.16,.013,.039,.004)
        box('Alloy',side*.721,back-.059,.305,.122,.064,.055,.009)
        if side==1 or m!=1:
            for x in [.421,.578] if m==2 else [.549]:
                rod('Chrome',(x*side,rear-.017,.247),(x*side,rear-.201,.247),.077,20)
                rod('Tyre',(x*side,rear-.198,.247),(x*side,rear-.206,.247),.061,20)
        for i in range(3):
            box('Carbon',side*(.045+.13*i),rear-.068,.247,.026,.296,.115,.009,(.09,0,0))

        box('Carbon',side*.59,half+.003,nose-.112,.597,.126,.19,.015)
        box('Headlight',side*.555,half+.072,nose-.091,.437,.024,.101,.009)
        box('Amber',side*.823,half+.072,nose-.091,.076,.021,.102,.009)
        for j in range(6):
            box('Carbon',side*(.341+j*.062),half+.09,nose-.092,.007,.015,.104)
    box('Carbon',0,half+.08,.215,1.942,.19,.075,.022)
    box('Pearl',0,half+.03,.294,1.901,.195,.131,.03)
    box('Tyre',0,half+.131,.347,.921,.048,.139,.012)
    for i in range(5):
        box('Alloy',0,half+.158,.302+.023*i,.897,.01,.008)
    if m==0:
        box('Carbon',0,rear+.057,trunk+.073,1.885,.163,.061,.013,(-.091,0,0))
        for side in [1,-1]:
            box('Carbon',side*.674,rear+.084,trunk+.033,.086,.103,.099,.008)
    else:
        spoiler=trunk+(.29 if m==1 else .185)
        for side in [-1,1]:
            box('Alloy',side*.603,rear+.126,(trunk+spoiler)*.5,.062,.117,spoiler-trunk,.009,(.16,0,0))
            box('Carbon',side*.943,rear+.058,spoiler,.028,.328,.121,.01,(-.177,0,0))
        box('Carbon',0,rear+.061,spoiler,1.922,.252,.058,.014,(-.15,0,0))
        box('Stripe',0,rear-.06,spoiler+.01,1.844,.028,.032)
    if m==1:
        for side in [-1,1]:
            for i in range(2):
                x=side*(.123+.26*i)
                rod('Chrome',(x,half+.051,.632),(x,half+.179,.632),.123,20)
                rod('Headlight',(x,half+.177,.632),(x,half+.19,.632),.102,20)
        box('Carbon',0,1.52,.825,.68,.38,.125,.032)
    if m==2:
        for side in [-1,1]:
            for i in range(4):
                box('Carbon',side*.976,-.916+i*.059,.642,.044,.031,.165,.008,(.24,0,0))

def build(idx):
    global parts, positions, pivot, styles
    bpy.ops.wm.read_factory_settings(use_empty=True)
    parts = defaultdict(lambda: ([],[]))
    positions={'Chassis':(0,0,0)}
    pivot='Chassis'
    styles={}
    palette()
    body(idx)
    nodes={}
    for name,xyz in positions.items():
        node=bpy.data.objects.new(name,None)
        node.empty_display_size=.1
        node.location=xyz
        nodes[name]=node
        bpy.context.scene.collection.objects.link(node)
    for (name,material,smooth,bevel),(verts,faces) in parts.items():
        geo=bpy.data.meshes.new(material)
        geo.from_pydata(verts,[],faces)
        bm=bmesh.new()
        bm.from_mesh(geo)
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
        bm.to_mesh(geo)
        bm.free()
        geo.validate()
        geo.update()
        obj=bpy.data.objects.new(material,geo)
        obj.parent=nodes[name]
        bpy.context.scene.collection.objects.link(obj)
        obj.data.materials.append(styles[material])
        if smooth:
            for p in geo.polygons:
                p.use_smooth=True
        if bevel:
            mod=obj.modifiers.new('Edge radius','BEVEL')
            mod.width=bevel
            mod.segments=2
            mod.limit_method='ANGLE'
            mod.angle_limit=radians(28)
            mod.harden_normals=True
            mod=obj.modifiers.new('Highlight','WEIGHTED_NORMAL')
            mod.keep_sharp=True
    slug=['arc','kite','tempest'][idx]
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(masters/(slug+'.blend')),compress=True)
    bpy.ops.export_scene.gltf(filepath=str(output/(slug+'.glb')), export_format='GLB',
        export_apply=True,export_animations=False,export_yup=True,export_texcoords=False,export_extras=False,
        export_cameras=False,export_lights=False,export_tangents=False)
    print('GARAGE',slug,'GLB bytes',(output/(slug+'.glb')).stat().st_size)
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
for idx in [int(i) for i in args] or range(3):
    build(idx)
