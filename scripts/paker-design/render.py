import bpy, math, sys, os
from mathutils import Vector
from math import sin,cos,pi
out=os.path.dirname(os.path.abspath(__file__))
ids=['backup','speedtest','monitor','downloads','cad','notepad','books','termo-s0-40']
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
ids=args or ids
def mat(n,c,metal=0,rough=.35,em=0):
 m=bpy.data.materials.new(n);m.diffuse_color=(*c,1);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
 if em: p.inputs['Emission Color'].default_value=(*c,1);p.inputs['Emission Strength'].default_value=em
 return m
def addmat(o,m): o.data.materials.append(m);return o
def cube(n,p,s,m,b=.08):
 bpy.ops.mesh.primitive_cube_add(size=1,location=p);o=bpy.context.object;o.name=n;o.dimensions=s;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 if b:
  mod=o.modifiers.new('Precision bevel','BEVEL');mod.width=b;mod.segments=4
  o.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
 return addmat(o,m)
def cyl(n,p,r,d,m,rot=None):
 bpy.ops.mesh.primitive_cylinder_add(vertices=64,radius=r,depth=d,location=p);o=bpy.context.object;o.name=n
 if rot:o.rotation_euler=rot
 v=o.modifiers.new('Machined edges','BEVEL');v.width=.035;v.segments=3;o.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
 return addmat(o,m)
def ball(n,p,r,m):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=12,radius=r,location=p);o=bpy.context.object;
 for p in o.data.polygons:p.use_smooth=(n=="Cartoon bomb")
 return addmat(o,m)
def line(n,pts,r,m):
 d=bpy.data.curves.new(n,'CURVE');d.dimensions='3D';d.resolution_u=12;d.bevel_depth=r;d.bevel_resolution=4
 sp=d.splines.new('POLY');sp.points.add(len(pts)-1)
 for p,co in zip(sp.points,pts):p.co=(*co,1)
 o=bpy.data.objects.new(n,d);bpy.context.collection.objects.link(o);return addmat(o,m)
def arc(n,x,y,z,r,a,b,m,w=.05):
 return line(n,[(x+r*cos(a+(b-a)*i/60),y+r*sin(a+(b-a)*i/60),z) for i in range(61)],w,m)
def aim(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
def light(n,p,energy,color,size):
 bpy.ops.object.light_add(type='AREA',location=p);o=bpy.context.object;o.name=n;o.data.energy=energy;o.data.color=color;o.data.shape='DISK';o.data.size=size;aim(o,(0,0,0))
def base():
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 global dark,edge,orange,gold,steel,glass,white,cyan,black
 dark=mat('Graphite ceramic',(.028,.046,.069),.55,.27);edge=mat('Titanium rim',(.18,.24,.31),.83,.24)
 orange=mat('Anodized copper',(.92,.20,.025),.6,.24);gold=mat('Amber light',(1,.43,.045),.28,.25,.6)
 steel=mat('Satin titanium',(.42,.53,.66),.72,.28);white=mat('Porcelain',(.78,.87,.96),.25,.25)
 glass=mat('Obsidian display',(.01,.027,.049),.49,.18);cyan=mat('Ice blue',(.10,.65,.90),.25,.27,.5);black=mat('Black polymer',(.018,.021,.029),.1,.38)
 cube('Forged metal edge',(0,0,0),(3.55,3.55,.33),edge,.24);cube('Graphite shell',(0,0,.19),(3.47,3.47,.37),dark,.25);cube('Inset ceramic',(0,0,.365),(3.16,3.16,.045),glass,.18)
 light('Large softbox',(-3,-2,7),620,(1,.86,.72),5);light('Cool fill',(4,1,5),510,(.57,.79,1),4);light('Rim',(0,4,4),650,(1,.44,.17),3)
 bpy.ops.object.camera_add(location=(0,-2.4,12.0));cam=bpy.context.object;aim(cam,(0,0,.35));cam.data.type='ORTHO';cam.data.ortho_scale=4.05;bpy.context.scene.camera=cam
 s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=32;s.cycles.use_denoising=False;s.render.resolution_x=256;s.render.resolution_y=256;s.render.resolution_percentage=100;s.render.film_transparent=True;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.world.color=(.20,.20,.20);s.view_settings.view_transform='AgX';s.render.threads_mode='FIXED';s.render.threads=7
def scene(id):
 anim=[]
 if id=='backup':
  for z in [.54,.82,1.10]:
   cyl('Drive platter',(-.4,.15,z),.89,.23,steel);cyl('Copper band',(-.4,.15,z+.095),.90,.055,orange);cyl('Machined cap',(-.4,.15,z+.135),.77,.05,dark)
  cyl('Central hub',(-.4,.15,1.28),.25,.12,steel)
  arc('Backup path',.10,0,.65,1.25,-.6,1.15,orange,.075)
  p=ball('Moving backup data',(0,0,.82),.12,gold)
  anim=lambda t:setattr(p,'location',(.10+1.25*cos(-.60+1.75*t),1.25*sin(-.60+1.75*t),.82))
 elif id=='speedtest':
  cyl('Bezel',(0,0,.61),1.32,.42,steel);cyl('Dial',(0,0,.86),1.15,.12,glass)
  for i in range(13):
   a=pi*.14+pi*1.72*i/12
   line('Dial tick',[(.88*cos(a),.88*sin(a),.97),(1.04*cos(a),1.04*sin(a),.97)],.034,gold if i<5 else steel)
  arc('Orange gauge',0,0,.96,1.01,pi*.13,pi*.75,orange,.045)
  n=line('Needle',[(0,0,1.07),(.81,0,1.07)],.065,gold);cyl('Hub',(0,0,1.08),.17,.12,orange)
  anim=lambda t:setattr(n,'rotation_euler',(0,0,pi*(1.55-1.25*sin(pi*t))))
 elif id=='monitor':
  cube('Display shell',(0,.30,.67),(2.62,1.95,.49),steel,.14);cube('Glass',(0,.30,.94),(2.37,1.69,.06),glass,.10)
  cube('Foot',(0,-1.03,.62),(1.1,.35,.27),orange,.07);cube('Stand',(0,-.72,.62),(.33,.55,.26),edge,.07)
  for i in range(5):line('Grid',[(-1.03,-.39+.34*i,.99),(1.03,-.39+.34*i,.99)],.009,edge)
  line('Heartbeat',[(-1,-.04,1.02),(-.58,-.04,1.02),(-.35,.61,1.02),(-.08,-.43,1.02),(.22,.27,1.02),(.44,-.04,1.02),(1,-.04,1.02)],.055,gold)
  p=ball('Live reading',(0,0,1.10),.095,cyan)
  anim=lambda t:setattr(p,'location',(-.95+1.9*t,-.04+.28*sin(4*pi*t),1.10))
 elif id=='downloads':
  cube('Dock',(0,-.60,.65),(2.52,1.10,.42),steel,.16);cube('Dock inset',(0,-.60,.9),(2.16,.70,.09),glass,.09)
  a=[]
  a.append(cube('Arrow spine',(0,.48,1.12),(.42,1.35,.30),orange,.10))
  for x,rot in [(-.30,pi/4),(.30,-pi/4)]:
   o=cube('Arrow wing',(x,-.21,1.12),(.42,.85,.30),gold,.09);o.rotation_euler.z=rot;a.append(o)
  orig=[o.location.copy() for o in a]
  def anim(t):
   for o,p in zip(a,orig):o.location=p+Vector((0,-.34*sin(pi*t),0))
 elif id=='cad':
  cube('Blueprint',(0,.04,.57),(2.48,2.50,.27),steel,.09);cube('Drawing surface',(0,.04,.72),(2.30,2.30,.04),dark,.05)
  for i in range(7):
   d=-.96+i*.32;line('Grid',[(d,-1,.76),(d,1,.76)],.008,edge);line('Grid',[(-1,d,.76),(1,d,.76)],.008,edge)
  line('CAD dimension',[(-.78,-.67,.82),(-.78,.74,.82),(.85,-.67,.82),(-.78,-.67,.82)],.055,cyan)
  line('Compass legs',[(-.68,-.72,1.12),(.02,.84,1.12),(.77,-.72,1.12)],.085,orange);cyl('Compass hinge',(.02,.84,1.15),.14,.20,gold)
  p=ball('Plot cursor',(.0,0,1.02),.085,gold);anim=lambda t:setattr(p,'location',(-.65+1.3*t,-.58+1.2*sin(pi*t),1.02))
 elif id=='notepad':
  cube('Notebook cover',(-.14,.10,.62),(1.92,2.45,.42),orange,.12);cube('Paper stack',(-.14,.10,.88),(1.78,2.29,.19),white,.065)
  for i in range(5):line('Writing',[(-.78,.77-i*.34,1),(.48,.77-i*.34,1)],.025,edge)
  o=cube('Copper stylus',(.73,-.03,1.12),(.25,1.85,.29),orange,.09);o.rotation_euler.z=-.42
  p=ball('Pen nib',(.36,-.87,1.12),.10,gold)
  def anim(t):o.location.y=-.03+.16*sin(2*pi*t);p.location.y=-.87+.16*sin(2*pi*t)
 elif id=='books':
  for i,(x,ang,m) in enumerate([(-.72,.16,orange),(0,-.09,steel),(.65,-.25,orange)]):
   o=cube('Book cover',(x,.08,.72),(.65,2.35,.48),m,.10);o.rotation_euler.z=ang
   o=cube('Page block',(x,.02,.98),(.49,2.11,.12),white,.035);o.rotation_euler.z=ang
   line('Spine band',[(x-.13,-.84,1.05),(x+.13,-.84,1.05)],.045,gold)
  p=cube('Bookmark',(0,-.96,1.13),(.23,.40,.06),cyan,.025)
  anim=lambda t:setattr(p,'location',(0,-.96-.19*sin(pi*t),1.13))
 elif id=='termo-s0-40':
  cube('Thermal camera body',(0,.12,.66),(2.48,2.20,.52),steel,.16);cube('Sensor housing',(0,.35,1.00),(1.42,1.42,.22),black,.13)
  cyl('Lens rim',(0,.35,1.15),.58,.22,orange);cyl('Infrared lens',(0,.35,1.28),.43,.09,glass);ball('Lens glass',(0,.35,1.29),.23,cyan)
  colors=[(.08,.14,.46),(.37,.08,.64),(.94,.15,.13),(1,.57,.03),(1,.88,.36)]
  for i,c in enumerate(colors):cube('Thermal scale',(-.8+.4*i,-.75,1.02),(.37,.32,.05),mat('Heat '+str(i),c,.1,.3,.2),.035)
  p=cube('Scan line',(-.8,-.75,1.12),(.07,.38,.07),white,.025)
  anim=lambda t:setattr(p,'location',(-.8+1.6*t,-.75,1.12))
 elif id=='labirynt':
  for (x,y,w,h) in [(0,1.08,2.4,.15),(-1.12,0,.15,2.3),(1.12,.42,.15,1.4),(0,-1.08,2.4,.15),(-.49,.43,.15,1.20),(.45,.0,.15,1.4),(0,-.55,1.05,.15),(.47,.67,1.0,.15)]:
   cube('Maze wall',(x,y,.68),(w,h,.42),steel,.04)
  p=ball('Runner',(-.79,-.76,.70),.15,gold);anim=lambda t:setattr(p,'location',(-.79,-.76+1.35*t,.70))
 elif id=='wyscig':
  cube('Road',(0,0,.45),(2.6,2.9,.12),dark,.08)
  for y in [-1,0,1]:cube('Lane marking',(0,y,.54),(.09,.47,.03),white,.01)
  car=[]
  car.append(cube('Race car body',(0,0,.77),(1.10,1.88,.42),orange,.19))
  car.append(cube('Cockpit',(0,.20,1.03),(.74,.82,.22),glass,.13))
  car.append(cube('Spoiler',(0,-.85,1.0),(1.30,.26,.12),steel,.045))
  for x in [-.58,.58]:
   for y in [-.61,.62]:car.append(cube('Tire',(x,y,.69),(.29,.50,.30),black,.09))
  orig=[o.location.copy() for o in car]
  def anim(t):
   for o,p in zip(car,orig):o.location=p+Vector((.22*sin(2*pi*t),.25*sin(pi*t),0))
 elif id=='galaktyka':
  for x,y in [(-1,-.8),(.96,.57),(-.83,.62),(.72,-.44),(-.34,1.02)]:ball('Star',(x,y,.57),.055,cyan)
  ship=[]
  ship.append(cube('Spacecraft hull',(0,0,.78),(.58,1.65,.43),steel,.25))
  for x in [-.47,.47]:ship.append(cube('Wing',(x,-.27,.68),(.62,.85,.23),orange,.16))
  ship.append(cube('Canopy',(0,.40,1.02),(.38,.47,.18),glass,.10))
  p=ball('Ion drive',(0,-.89,.77),.18,cyan)
  anim=lambda t:setattr(p,'scale',(1,1+.65*sin(pi*t),1))
 elif id=='tanki':
  for x in [-.71,.71]:
   cube('Rubber tracks',(x,0,.63),(.54,2.12,.39),black,.13)
   for y in [-.78,-.26,.26,.78]:cube('Track tread',(x,y,.86),(.51,.11,.08),steel,.02)
  cube('Toy armored chassis',(0,0,.75),(1.32,1.82,.44),orange,.16)
  turret=cyl('Toy swivel',(0,.03,1.06),.58,.27,steel)
  barrel=cube('Toy barrel',(0,.56,1.18),(.22,1.02,.21),orange,.07)
  def anim(t):
   a=.38*sin(2*pi*t);barrel.rotation_euler.z=a;barrel.location=(-.53*sin(a),.03+.53*cos(a),1.18)
 elif id=='bomby':
  ball('Cartoon bomb',(0,-.10,.99),.90,edge)
  cyl('Fuse socket',(0,.49,1.59),.22,.14,orange)
  line('Cartoon fuse',[(0,.49,1.65),(.20,.75,1.59),(.48,.92,1.42)],.055,white)
  spark=ball('Spark',(.48,.92,1.42),.14,gold)
  anim=lambda t:setattr(spark,'scale',(1+.4*sin(2*pi*t),1+.4*sin(2*pi*t),1))
 elif id=='wieze':
  for x,y in [(-.71,-.68),(.71,-.68),(0,.68)]:
   cyl('Defense tower',(x,y,.80),.40,.64,steel);cyl('Tower cap',(x,y,1.19),.46,.21,orange);cyl('Beacon',(x,y,1.34),.12,.11,cyan)
  p=ball('Moving signal',(-.65,.0,.75),.11,gold);anim=lambda t:setattr(p,'location',(-.65+1.3*t,.02+.45*sin(pi*t),.75))
 elif id=='lochy':
  for x in [-.88,.88]:
   cube('Stone column',(x,.18,.77),(.50,1.86,.64),steel,.09)
   for y in [-.35,.20,.75]:line('Masonry',[(x-.24,y,1.10),(x+.24,y,1.10)],.015,black)
  arc('Dungeon arch',0,.41,1.0,.83,0,pi,orange,.13)
  cube('Wooden door',(0,.02,.69),(1.08,1.42,.18),dark,.09)
  for x in [-.36,0,.36]:line('Door plank',[(x,-.65,.80),(x,.65,.80)],.025,edge)
  p=ball('Lantern',(.36,-.10,.96),.17,gold);anim=lambda t:setattr(p,'scale',(1+.30*sin(pi*t),1+.30*sin(pi*t),1))
 elif id=='przygoda':
  cube('Treasure chest',(0,-.16,.71),(2.12,1.46,.57),orange,.14)
  cube('Lid',(0,.10,1.03),(2.12,.78,.26),edge,.10)
  for x in [-.74,.74]:cube('Chest band',(x,-.10,1.12),(.18,1.35,.10),steel,.04)
  cyl('Treasure seal',(0,-.54,1.13),.27,.12,gold)
  p=ball('Discovery jewel',(0,.52,1.25),.22,cyan);anim=lambda t:setattr(p,'location',(0,.52,1.25+.32*sin(pi*t)))
 elif id=='komando':
  cube('Mission board',(0,0,.58),(2.4,2.5,.20),edge,.10)
  for x,y in [(-.72,.70),(.73,.65),(-.35,-.65),(.43,-.45)]:
   cube('Terrain',(x,y,.8),(.47,.49,.30),dark,.08)
  line('Mission route',[(-.92,-.90,.84),(-.48,-.10,.84),(.2,-.10,.84),(.68,.84,.84)],.055,cyan)
  p=cyl('Player marker',(-.9,-.9,.92),.20,.12,orange);anim=lambda t:setattr(p,'location',(-.9+1.57*t,-.9+1.74*t,.92))
 elif id=='miotla':
  stick=cube('Broom handle',(0,.11,.89),(.18,2.25,.18),steel,.07);stick.rotation_euler.z=-.55
  for x in [-.32,-.16,0,.16,.32]:
   o=cube('Broom bristles',(-.52+x,-.75,.88),(.22,.84,.18),orange,.09);o.rotation_euler.z=-.55
  for x,y in [(-.8,.65),(.78,-.53),(.54,.91)]:ball('Magic mote',(x,y,.72),.07,cyan)
  p=ball('Magic trail',(-.60,-.70,.96),.12,gold);anim=lambda t:setattr(p,'location',(-.60-.25*sin(pi*t),-.70-.42*t,.96))
 return anim
for id in ids:
 base();animate=scene(id);os.makedirs(out+'/frames/'+id,exist_ok=True)
 for j,t in enumerate([0,.20,.40,.60,.80,1]):
  animate(t);bpy.context.scene.render.filepath=f'{out}/frames/{id}/{j:02}.png';bpy.ops.render.render(write_still=True)
