"""Build Shiomi's editable Blender asset library and offline Three.js meshes."""
from pathlib import Path
from math import sin, cos, tau, pi
import bpy
from mathutils import Vector
import bmesh
import base64
import json
import struct
import sys

ROOT = Path(__file__).resolve().parent.parent
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
palette = {}
models = {}
# Prefixes identify unlit and player-paintable surfaces.
cream, white, navy, glass = 'efdfb9', 'e9f2f3', '20334c', '25536b'
steel, wood, red, ink = '62819a', '9e5431', 'dd412a', '122238'
cyan, amber, pink, light = '!4cfff0', '!ffcd70', '!ff567f', '!fff6ce'
leaf, jade, brass = '7fc649', '149b75', 'e7ae56'

def begin(name):
    global bm, slots, label
    bm = bmesh.new()
    slots = []
    label = name

def mat(color):
    if color not in palette:
        m = bpy.data.materials.new(color)
        rgb = [int(color[-6:][i:i+2], 16) / 255 for i in (0, 2, 4)]
        m.diffuse_color = [v**2.2 for v in rgb] + [1]
        palette[color] = m
    if color not in slots:
        slots.append(color)
    return slots.index(color)

def loft(rings, color, bevel=0):
    # Author in game coordinates and convert to Blender Z-up.
    verts = [[bm.verts.new((x, -z, y)) for x,y,z in row] for row in rings]
    faces = [bm.faces.new(verts[0][::-1]), bm.faces.new(verts[-1])]
    for a,b in zip(verts, verts[1:]):
        for i in range(len(a)):
            faces.append(bm.faces.new((a[i-1],a[i],b[i],b[i-1])))
    bmesh.ops.recalc_face_normals(bm, faces=faces)
    for face in faces:
        face.material_index = mat(color)
    if bevel:
        edges = dict.fromkeys(e for f in faces for e in f.edges)
        bmesh.ops.bevel(bm, geom=list(edges), offset=bevel, segments=1,
                        affect='EDGES', material=mat(color), clamp_overlap=True)

def box(x,y,z,w,h,d,c,b=0):
    loft([[(x+i*w/2,Y,z+j*d/2) for i,j in ((1,1),(-1,1),(-1,-1),(1,-1))]
          for Y in (y-h/2,y+h/2)],c,b)

def lathe(x,z,profile,c,n=16):
    loft([[(x+r*cos(i*tau/n),y,z+r*sin(i*tau/n)) for i in range(n)]
          for y,r in profile],c)

def rod(a,b,r,c,n=6):
    a,b=Vector(a),Vector(b)
    axis=(b-a).normalized()
    u=axis.orthogonal().normalized()
    v=axis.cross(u)
    loft([[p+r*(u*cos(tau*j/n)+v*sin(tau*j/n)) for j in range(n)] for p in (a,b)],c)

def finish():
    mesh = bpy.data.meshes.new(label)
    bm.to_mesh(mesh)
    bm.free()
    for color in slots:
        mesh.materials.append(palette[color])
    obj = bpy.data.objects.new(label,mesh)
    scene.collection.objects.link(obj)
    obj.location = (len(models)%5*10,-(len(models)//5)*10,0)
    models[label] = obj

# Interlocking balcony floors. Rooftop gardens and balcony dividers catch light.
begin('terrace')
box(0,.57,0,3.25,1.1,2.6,cream,.1)
box(0,.51,0,3.36,.76,2.7,glass,.08)
box(0,.09,0,3.94,.18,3.22,'?ebd9bb',.065)
for side in (-1,1):
    for j in range(-2,3):
        box(j*.61,.59,side*1.36,.50,.51,.04,amber if (j+side)%3 else '416584')
        box(j*.61+.18,.59,side*1.39,.036,.57,.04,navy)
    box(0,.32,side*1.55,3.72,.23,.09,'?d68250')
    box(0,.49,side*1.55,3.74,.05,.08,cream)
    box(side*1.43,.54,side*1.49,.8,.24,.28,leaf,.07)
    box(side*1.82,.63,0,.17,1.08,3.08,white)
finish()
begin('penthouse')
box(0,.12,0,3.9,.24,3.22,cream,.08)
box(0,.31,0,3.48,.14,2.9,jade)
box(-.71,.64,-.31,1.72,.83,1.65,white,.1)
for j in range(4):
    box(-.71,1.08,-.86+j*.37,1.54,.055,.32,'25518e')
for j in range(3):
    lathe(1.08,-.78+j*.8,[(.37,.3),(.79,.25),(.81,.2)],steel,10)
    lathe(1.08,-.78+j*.8,[(.81,.18),(.84,.18)],ink,10)
box(-.1,.52,1.14,2.9,.38,.4,leaf,.1)
finish()

# A research capsule with an equatorial light strip and a ribbed radome.
begin('labFloor')
lathe(0,0,[(0,1.85),(.22,2.25),(1.33,2.18),(1.55,1.85)],'174468',24)
lathe(0,0,[(.03,2.21),(.13,2.42),(.27,2.43),(.35,2.22)],'?d8f2ff',24)
lathe(0,0,[(.37,2.245),(.47,2.245)],cyan,24)
for i in range(16):
    a=i*tau/16
    rod((2.23*cos(a),.46,2.23*sin(a)),(2.15*cos(a+.17),1.54,2.15*sin(a+.17)),.052,steel,4)
finish()
begin('observatory')
lathe(0,0,[(0,1.85),(.26,2.62),(.52,2.6),(.84,1.78)],white,24)
lathe(0,0,[(.48,2.63),(.59,2.6)],cyan,24)
lathe(0,0,[(.75+1.86*sin(i*pi/16),1.84*cos(i*pi/16)) for i in range(8)]+[(2.61,.07)],'53bfdb',20)
for i in range(8):
    a=i*tau/8
    def point(j):
        return (1.85*cos(j*pi/10)*cos(a),.76+1.86*sin(j*pi/10),1.85*cos(j*pi/10)*sin(a))
    for j in range(5):
        rod(point(j),point(j+1),.044,white,4)
lathe(0,0,[(2.6,.13),(3.7,.045)],steel,8)
lathe(0,0,[(3.68,.10),(3.86,.08)],pink,8)
finish()

# Low timber shop, illuminated noren and a tiled gable.
begin('merchant')
box(0,1.28,0,2.52,2.56,2.3,wood,.08)
for side in (-1,1):
    box(0,1.2,1.16*side,2.28,2.24,.06,ink)
    for j in range(-3,4):
        box(j*.305,1.98,1.205*side,.243,.58,.055,amber)
        box(j*.305,.65,1.205*side,.245,1.03,.05,glass if j%2 else amber)
    for x in (-1.19,1.19):
        box(x,1.27,1.21*side,.105,2.46,.12,cream)
    box(0,1.52,1.31*side,2.85,.16,.64,navy,.05)
    for j in range(6):
        box((j-2.5)*.39,1.29,side*1.56,.37,.37,.045,'?d73052' if j%2 else cream)
    for j in (-1,1):
        lathe(j*1.08,side*1.57,[(.69,.09),(.82,.17),(1.1,.17),(1.21,.09)],pink,8)
for half in (-1,1):
    loft([[(0,3.4+d,z),(half*1.48,2.49+d,z),(half*1.48,2.32+d,z),(0,3.21+d,z)]
          for z,d in [(-1.36,0),(1.36,0)]],navy)
    for j in range(-4,5):
        rod((0,3.42,j*.32),(half*1.5,2.49,j*.32),.055,steel,5)
rod((0,3.41,-1.46),(0,3.41,1.46),.116,brass,8)
finish()

# Swept eaves, articulated ridge and brackets for a Japanese pagoda.
begin('pagoda')
box(0,.55,0,2.46,1.1,2.46,'?bb342a')
for side in (-1,1):
    for j in range(-2,3):
        box(j*.42,.52,side*1.235,.31,.65,.035,amber)
        box(side*1.235,.52,j*.42,.035,.65,.31,amber)
    for j in (-1,1):
        box(j*1.34,.53,side*1.34,.17,1.1,.17,red)
        box(j*1.34,1.03,side*1.34,.48,.15,.48,brass)
def eaves(r,y,rise):
    points=[]
    for side in range(4):
        for j in range(-4,4):
            f=j/4
            x,z=[(f,1),(1,-f),(-f,-1),(-1,f)][side]
            points.append((r*x,y+rise*f**4,r*z))
    return points
loft([eaves(2.01,1.08,.36),eaves(2.04,1.18,.36)],brass)
loft([eaves(2.1,1.18,.36),eaves(1.61,1.29,.24),eaves(.78,1.9,.09)],ink)
finish()

# Arch greenhouse with visible planting beds and segmented hoops.
begin('greenhouse')
box(0,.26,0,1.76,.52,5.0,glass,.09)
box(0,.52,0,1.82,.09,5.12,cyan)
for k in range(7):
    for j in (-1,1):
        lathe(j*.38,(k-3)*.67,[(.53,.18),(.82,.38),(1.11,.14)],leaf if k%2 else jade,6)
for k in range(6):
    z=k-2.5
    for j in range(8):
        def arc(i):
            return (.88*cos(i*pi/8),.55+1.02*sin(i*pi/8),z)
        rod(arc(j),arc(j+1),.043,cream,4)
box(0,1.58,0,.11,.11,5.1,white)
finish()


# Tapered station truss and observation decks.
begin('beacon')
for j in range(6):
    a,b=j*tau/6,(j+1)*tau/6
    def corner(k,theta):
        r=2.12-.187*k
        return (r*cos(theta),k*1.32,r*sin(theta))
    rod(corner(0,a),corner(7,a),.117,red)
    for k in range(7):
        rod(corner(k,a),corner(k,b),.066,cream if k%3==0 else red)
        rod(corner(k,a),corner(k+1,b),.061,red)
        rod(corner(k,b),corner(k+1,a),.061,red)
lathe(0,0,[(0,.51),(9.4,.34)],white)
for k in (3,8):
    lathe(0,0,[(k,1.51),(k+.52,2.36),(k+.74,2.38)],red,24)
    lathe(0,0,[(k+.74,2.26),(k+1.42,2.26)],glass,24)
    lathe(0,0,[(k+1.4,2.41),(k+1.59,2.35)],amber,24)
    lathe(0,0,[(k+1.6,2.36),(k+1.9,1.44)],white,24)
    for j in range(16):
        a=j*tau/16
        rod((2.24*cos(a),k+.74,2.24*sin(a)),(2.24*cos(a),k+1.4,2.24*sin(a)),.052,cream,4)
finish()

begin('blade')
loft([[(cx+u*w,h,z) for u,z in ((-1,-.04),(.6,-.055),(1,.02),(-.68,.07))]
      for h,w,cx in [(0,.07,0),(.64,.23,0),(1.5,.176,.12),(2.88,.048,.41)]],white)
rod((.41,2.87,0),(.45,3.07,0),.061,red,5)
finish()

begin('express')
def train_section(z,w,b,t):
    return [(u*w,b+v*(t-b),z) for u,v in [(-.78,0),(.78,0),(1,.2),(1,.76),(.72,1),(-.72,1),(-1,.76),(-1,.2)]]
loft([train_section(z,w,b,t) for z,w,b,t in
      [(-1.03,.16,.32,.58),(-.76,.4,.22,.88),(.68,.4,.22,.88),(.96,.3,.28,.67),(1.11,.16,.32,.49)]],white)
loft([train_section(z,w,b,t) for z,w,b,t in
      [(-.94,.28,.5,.59),(-.75,.409,.48,.82),(.67,.409,.48,.82),(.99,.29,.48,.63)]],ink)
for side in (-1,1):
    box(side*.405,.45,0,.03,.096,1.52,'!48f8db')
    for j in range(5):
        box(side*.407,.624,(j-2)*.27,.025,.18,.205,glass)
        box(side*.417,.71,(j-2)*.27,.012,.018,.19,light)
box(0,.88,0,.41,.06,.79,steel,.025)
box(0,.38,1.09,.32,.074,.06,light)
box(0,.42,-1.015,.32,.07,.05,pink)
finish()

begin('ferry')
loft([[(x*w,y,z) for x,z in [(-.7,-2.56),(.7,-2.56),(1,-2.15),(1,1.15),(.7,1.95),(0,2.8),(-.7,1.95),(-1,1.15),(-1,-2.15)]]
      for y,w in [(-.46,.59),(.26,.92),(.58,.96)]],navy)
box(0,.58,-.39,1.93,.16,3.72,white,.07)
box(0,.95,-.39,1.54,.66,3.16,glass,.15)
box(0,1.32,-.44,1.73,.12,3.4,cream,.05)
box(0,1.61,.07,1.28,.5,1.57,navy,.12)
box(0,1.68,.86,1.03,.17,.03,cyan)
box(0,1.88,.07,1.41,.1,1.57,white)
rod((0,1.87,-.37),(0,2.59,-.37),.048,white)
for i in (-1,1):
    for j in range(6):
        box(i*.777,.95,j*.46-1.56,.03,.32,.32,amber)
    lathe(i*.44,-1.42,[(1.37,.19),(2.05,.16)],red,8)
finish()

# Ascending koi weather station, modelled from docs/koi.png.
begin('koi')
lathe(0,0,[(-2,2.85),(2.25,2.8),(2.62,2.43)],navy,32)
lathe(0,0,[(2.55,2.48),(3.09,2.28)],amber,32)
lathe(0,0,[(3,2.84),(3.24,2.84)],steel,32)
lathe(0,0,[(3.24,2.5),(3.28,2.5)],cyan,32)
lathe(0,0,[(3.28,2.32),(3.32,2.32)],navy,32)
for i in range(24):
    a=i*tau/24
    def edge(t,y,r=2.74):
        return (r*cos(t),y,r*sin(t))
    rod(edge(a,3.21),edge(a,3.69),.039,navy)
    rod(edge(a,3.68),edge(a+tau/24,3.68),.035,steel)
    rod(edge(a,2.5,2.51),edge(a,3.01,2.36),.076,navy)
    if i%3==0:
        rod(edge(a,3.69),edge(a,3.92),.09,amber)
for i in range(6):
    a=i*tau/6
    def curl(y,d,r):
        return [(d*cos(a)+r*cos(t*tau/8),y,d*sin(a)+r*sin(t*tau/8)) for t in range(8)]
    loft([curl(3.3,.72,.58),curl(4.1,1.23,.55),curl(4.48,1.7,.36)],'!16bcb5')
    loft([curl(4.48,1.7,.36),curl(4.55,2.11,.26),curl(4.22,2.36,.07)],light)
lathe(0,0,[(3.3,.28),(9.38,.11)],brass)
for y,r in [(5.43,1.24),(9.23,.54)]:
    lathe(0,0,[(y,r),(y+.11,r)],amber,24)
    lathe(0,0,[(y+.11,r),(y+.19,r*.97)],navy,24)
lathe(0,0,[(9.4,.23),(9.81,.16)],amber)
lathe(0,0,[(9.8,.045),(10.31,.02)],navy)
# Cross-sections follow the spine, with a separate ivory belly.
spine=[(-2.01,4.97,.19,.13),(-1.38,4.53,.31,.28),(-.69,4.62,.44,.45),
       (-.45,5.34,.63,.52),(-.6,6.29,.79,.66),(-.25,7.15,1.02,.78),
       (.58,7.97,1.06,.81),(1.49,8.55,.77,.64),(2.14,9.06,.23,.25)]
orange='!ff6915'
ivory='!ffdfa9'
def section(i):
    x,y,w,d=spine[i]
    a,b=spine[max(0,i-1)],spine[min(i+1,len(spine)-1)]
    tangent=Vector((b[0]-a[0],b[1]-a[1])).normalized()
    return [(x-tangent.y*w*cos(j*pi/6),y+tangent.x*w*cos(j*pi/6),d*sin(j*pi/6)) for j in range(12)]
for i in range(len(spine)-1):
    loft([section(i),section(i+1)],ivory)
    for j,f in enumerate(list(bm.faces)[-12:]):
        if j in (4,5,6,7,8):
            f.material_index=mat(['!ffdfaf','!f5bc90','!ebb68b','!f5bc90','!ffdfaf'][j-4])
        if j in (0,1,2,11) or (i in (0,3,5,7) and j in (3,4,9,10)):
            f.material_index=mat(orange if (i+j)%3 else '!ec4319')
def fin(points,c):
    loft([[(x,y,z+t) for x,y,z in points] for t in [-.055,.055]],c)
fin([(-1.8,4.89,0),(-2.74,5.28,0),(-3.15,6.54,0),(-2.16,5.91,0)],orange)
fin([(-1.84,4.85,0),(-3.38,4.79,0),(-2.69,5.39,0)],ivory)
fin([(-1.23,6.22,0),(-1.73,7.34,0),(-.11,8.51,0),(.39,8.38,0)],orange)
for side in [-1,1]:
    fin([(.64,7.71,.69*side),(-.34,7.42,1.23*side),(-1.12,6.44,1.62*side),(.27,6.95,1.24*side)],ivory)
    fin([(.66,7.81,.72*side),(-.3,7.51,1.24*side),(-.79,6.99,1.49*side)],orange)
    for z,r,c in [(.62,.225,brass),(.72,.16,ink),(.79,.05,light)]:
        rod((1.25,8.63,z*side),(1.25,8.63,(z+.09)*side),r,c,12)
    rod((2.04,9,.22*side),(2.46,8.6,.42*side),.033,brass)
    rod((2.46,8.6,.42*side),(2.36,8.01,.53*side),.025,brass)
finish()

def encode(obj):
    """Indexed triangles keep the library small and usable via file://."""
    mesh=obj.data
    mesh.calc_loop_triangles()
    # Blender can reorder mesh elements between processes. Keep the committed
    # representation independent of vertex order and polygon start indices.
    coords=[tuple(round(k*1000) for k in (v.co.x,v.co.z,-v.co.y)) for v in mesh.vertices]
    ordered=sorted(set(coords))
    lookup={p:i for i,p in enumerate(ordered)}
    vertices=b''.join(struct.pack('<3h',*p) for p in ordered)
    records=[]
    for tri in mesh.loop_triangles:
        vs=tuple(lookup[coords[j]] for j in tri.vertices)
        if len(set(vs))!=3:
            continue
        face=min(vs,vs[1:]+vs[:1],vs[2:]+vs[:2])
        records.append((*face,tri.material_index))
    triangles=b''.join(struct.pack('<3HB',*r) for r in sorted(records))
    return [[m.name for m in mesh.materials],
            base64.b64encode(vertices).decode(),base64.b64encode(triangles).decode()]

def export(objects):
    data={k:encode(v) for k,v in objects.items()}
    js='// Generated by tools/city_kit.py using Blender.\nconst shiomiMeshes='+json.dumps(data,indent=1)+'\n'
    (ROOT/'dist'/'models.js').write_text(js,encoding='utf8',newline='\n')
    print(len(data),'models',sum(len(obj.data.loop_triangles) for obj in objects.values()),'triangles')

export(models)
if '--blend' in sys.argv:
    scene.render.engine='BLENDER_WORKBENCH'
    scene.display.shading.color_type='MATERIAL'
    bpy.context.preferences.filepaths.save_version=0
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == 'VIEW_3D':
                view = area.spaces.active
                view.shading.color_type = 'MATERIAL'
                view.region_3d.view_location = (19,-10,4)
                view.region_3d.view_distance = 52
    bpy.ops.wm.save_as_mainfile(filepath=str(ROOT.parent/'ShiomiKit.blend'),compress=True)
