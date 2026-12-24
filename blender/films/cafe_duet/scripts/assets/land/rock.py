"""rock.py film|game|vr [out folder]: the granite round the lake as a REAL VOLUME, not a height field. Every pillar is a body of its own between two directions of joints: rounded and sheeted at the top, cracks that
close downwards, blocks that step in and out, scoops where a shell came off, soil wedged on ledges, talus and boulders at the foot, the lake's floor. The mesh of every level is drawn in quads from the same volume
(surface nets on a grid that grows coarser with distance), then pushed onto the exact surface. Writes near.npz (mesh + what the material and the trees need). Metres, z up, lake at z = 0, +y into the gorge."""
import os, sys, time
import numpy as np, cupy as cp
from PIL import Image, ImageDraw
from scipy import ndimage as nd
HERE = os.path.dirname(os.path.abspath(__file__)); LEVEL = (sys.argv[1:] or ['film'])[0]; OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(HERE, 'out'); os.makedirs(OUT, exist_ok=True); T0 = time.time()
VOX = dict(draft=.7, film=.36, game=1.5, vr=2.5)[LEVEL]; say = lambda *a: print(f'{time.time() - T0:6.1f} s', *a, flush=True)
rng = np.random.default_rng(1229)

# ------------------------------------------------------------------------------------------------ the plan: shores, massifs, spurs (see briefs/land.md)
GX0, GY0, GS, GNX, GNY = -300., -200., .5, 1160, 1300      # the plan grid: origin, spacing, size
gx = GX0 + np.arange(GNX) * GS; gy = GY0 + np.arange(GNY) * GS; XX, YY = np.meshgrid(gx, gy, indexing='ij'); AZ = np.degrees(np.arctan2(XX, YY))
def h2(i, j, s): q = (i.astype(np.int64) * 374761393 + j.astype(np.int64) * 668265263 + s * 1274126177) & 0xffffffff; q = ((q ^ (q >> 13)) * 1274126177) & 0xffffffff; q = ((q ^ (q >> 16)) * 2246822519) & 0xffffffff; return ((q ^ (q >> 13)) & 0xffffff) / 0xffffff
def vn(x, y, s): i, j = np.floor(x), np.floor(y); u, v = x - i, y - j; u, v = u * u * u * (u * (u * 6 - 15) + 10), v * v * v * (v * (v * 6 - 15) + 10); return (h2(i, j, s) * (1 - u) + h2(i + 1, j, s) * u) * (1 - v) + (h2(i, j + 1, s) * (1 - u) + h2(i + 1, j + 1, s) * u) * v
def fb(x, y, l, s, o=4, g=.5): return sum(g ** k * (vn(x / l * 2 ** k + 17.3 * k, y / l * 2 ** k + 9.1 * k, s + k) - .5) for k in range(o)) * 2
def sst(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def curve(P, n=14):
    P = np.array(P, float); Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); o = []
    for i in range(1, len(Q) - 2):
        for t in np.arange(n) / n: a, b, c, d = Q[i - 1:i + 3]; o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(o + [P[-1]])
LEFT = [(-150, -96), (-118, -74), (-88, -54), (-69, -36), (-60, -19), (-57, -3), (-53, 12), (-50, 26), (-45, 39), (-44, 52), (-51, 64), (-52, 78), (-41, 91), (-30, 103), (-34, 116), (-49, 127), (-45, 143), (-28, 158), (-20, 172), (-25, 190), (-33, 206), (-25, 223), (-18, 240), (-26, 262), (-62, 292), (-150, 326), (-300, 352)]
RIGHT = [(150, -88), (112, -64), (86, -45), (67, -26), (57, -8), (54, 8), (50, 21), (42, 33), (31, 44), (22, 55), (20, 66), (27, 78), (34, 92), (30, 109), (17, 124), (13, 137), (18, 151), (26, 166), (22, 186), (17, 206), (14, 226), (11, 246), (1, 262), (-18, 281), (-62, 316), (-150, 348), (-300, 372)]
def land(P, close):
    im = Image.new('L', (GNY, GNX)); q = [((y - GY0) / GS, (x - GX0) / GS) for x, y in np.vstack([curve(P), close])]; ImageDraw.Draw(im).polygon(q, fill=1); return np.array(im) > 0
LAND = land(LEFT, [(-300, 352), (-320, 352), (-320, -220), (-150, -220)]) | land(RIGHT, [(-300, 372), (-300, 470), (300, 470), (300, -220), (150, -220)])
q0 = nd.distance_transform_edt(LAND) * GS - nd.distance_transform_edt(~LAND) * GS; q0 = q0 + 5.5 * fb(XX, YY, 26, 51, 4) + 1.6 * fb(XX, YY, 6, 57, 3); Q = nd.gaussian_filter(q0, .8)      # metres inland (+) or out in the water (-)
def table(P): a = np.array(P, float); return lambda x: np.interp(x, a[:, 0], a[:, 1])
SKY = table([(-180, 0), (-140, 4), (-128, 12), (-120, 26), (-112, 44), (-104, 62), (-96, 80), (-88, 92), (-80, 80), (-73, 95), (-65, 90), (-58, 84), (-53, 66), (-49.5, 40), (-47, 20), (-45, 8), (-43, 0), (16, 0), (18, 9), (20, 24), (23, 46), (28, 66), (34, 90), (42, 84), (50, 96), (58, 88), (66, 95), (75, 78), (84, 74), (93, 60), (102, 44), (110, 26), (120, 12), (134, 4), (160, 0)])      # how high the massif stands in each direction from the stage
RIDGES = [      # spurs: (x, y, height) from the high end down to the tip in the water; how steep the sides are
    ([(-170, 128, 66), (-128, 118, 40), (-98, 112, 22), (-76, 107, 15), (-56, 104, 19), (-42, 103, 13), (-28, 103, 1)], .95), ([(-190, 206, 92), (-140, 192, 66), (-98, 184, 43), (-62, 177, 25), (-38, 172, 19), (-19, 172, 1)], 1.0), ([(-230, 300, 110), (-150, 272, 78), (-96, 257, 52), (-58, 247, 36), (-34, 242, 24), (-17, 240, 1)], 1.0),
    ([(150, 148, 88), (100, 146, 60), (66, 142, 40), (40, 138, 25), (26, 137, 15), (12, 137, 1)], 1.0), ([(210, 232, 120), (130, 240, 88), (80, 250, 62), (46, 262, 45), (18, 276, 34), (-24, 294, 26), (-80, 330, 38), (-150, 366, 60), (-300, 410, 90)], .85), ([(180, 90, 90), (90, 96, 58), (58, 97, 34), (36, 94, 14), (30, 93, 2)], 1.1)]
def ridge(P, slope):
    c = curve(P, 20); r = np.full(XX.shape, -99.); k = 6
    cx, cy = c[:, 0], c[:, 1]; sub = (slice(None, None, k), slice(None, None, k)); X_, Y_ = XX[sub], YY[sub]; b = np.full(X_.shape, -99.)      # on a coarse grid: ridges are smooth
    for x, y, h in c: d = np.hypot(X_ - x, Y_ - y); b = np.maximum(b, h - slope * (np.sqrt(d * d + 36) - 6))
    return nd.zoom(b, (GNX / b.shape[0], GNY / b.shape[1]), order=1)[:GNX, :GNY]
SP = np.max([ridge(P, s) for P, s in RIDGES], 0); gul = fb(XX, YY, 34, 61, 4); SP = SP + np.clip(SP, 0, 30) / 30 * (9 * gul - 5 * np.abs(fb(XX, YY, 21, 67, 3)))      # spurs with ravines
G = np.minimum(np.maximum(SP, .0), 1.15 * np.maximum(Q, 0) + .4)
S_ = SKY(AZ); foot = 2.5 + 8.5 * np.clip(vn(XX / 30, YY / 30, 71) * 1.5 - .3, 0, 1); near = sst(150, 118, np.hypot(XX, YY)); MASS = S_ * near
tal = np.minimum(Q * .62, 1.2 + 6.8 * vn(XX / 19, YY / 19, 73) * sst(4, 40, S_)) * (MASS > 1); G = np.maximum(G, np.where(MASS > 1, tal, 0))      # talus against the walls
G = np.maximum(G, np.where(S_ < 26, np.minimum(np.maximum(Q, 0) * .35, 7 + 9 * vn(XX / 40, YY / 40, 75)), 0) * (np.abs(AZ) > 100))      # low wooded ground where the massifs run out into the lake
G = np.where(Q > 0, G + .18, np.maximum(-.22 * -Q * (1 + .5 * fb(XX, YY, 9, 77, 3)), -4.5) + .10); G = G + .55 * fb(XX, YY, 7, 79, 4) * sst(-3, 2, Q) + .16 * fb(XX, YY, 2., 83, 3); G = nd.gaussian_filter(G, .7)

# ------------------------------------------------------------------------------------------------ the pillars: one site a pillar on a jittered grid that follows the two joint directions
D, PHI = 9.2, np.radians(24.); C_, SN = np.cos(PHI), np.sin(PHI); U0, V0, NU, NV = -430., -430., 96, 96
iu, iv = np.meshgrid(np.arange(NU), np.arange(NV), indexing='ij'); su = U0 + (iu + .5 + .62 * (rng.random((NU, NV)) - .5)) * D; sv = V0 + (iv + .5 + .62 * (rng.random((NU, NV)) - .5)) * D
wx, wy = su * C_ - sv * SN, su * SN + sv * C_
def at(A, x, y): return nd.map_coordinates(A, [(x - GX0) / GS, (y - GY0) / GS], order=1, mode='nearest')
def sites():
    q, s, g, m, w0 = at(Q, wx, wy), at(S_, wx, wy), at(G, wx, wy), at(MASS, wx, wy), at(foot, wx, wy); r = rng.random((9, NU, NV)); H = np.full((NU, NV), -50.)
    i = q - w0; bu, bv = iu // 2, iv // 2; big = h2(bu, bv, 5); grp = np.where((big < .42) & (r[2] < .85), bu * 200 + bv + 1, 0); hb = np.where(grp > 0, h2(bu, bv, 9), r[0]); jit = np.where(grp > 0, 1.2 * (r[3] - .5), 0)      # grp: neighbours that never parted, one great wall
    rows = np.where(i < 8, 6 + 25 * hb ** 1.4, np.where(i < 17, 15 + 40 * hb, np.where(i < 27, m * (.45 + .45 * hb), m * (.78 + .30 * hb)))); tall = h2(bu + 7, bv + 3, 15) < .20; rows = np.where(tall & (i < 17), m * (.55 + .4 * hb), rows)      # steps up from the shore; here and there a wall stands straight out of the water
    on = (m > 6) & (i > 0); H = np.where(on, np.maximum(np.minimum(rows, m * 1.12) + jit, g + 4 + 6 * r[4]), H)
    spur = (~on) & (g > 3.0) & (q > 2.5) & (vn(wx / 23, wy / 23, 91) + .28 * (r[5] - .5) > .50); H = np.where(spur, g + 2.5 + 11.5 * r[6] ** 1.7 * sst(3, 24, g), H); grp = np.where(on, grp, 0)      # bare granite that looks out of the forest on the spurs
    dome = np.where(grp > 0, h2(bu, bv, 19), r[8]) < .52; R = np.where(dome, 3.6 + 2.6 * r[7], 1.2 + 1.8 * r[7]); Rt = np.where(dome, 6.5 + 8.5 * r[7], 1.2 + 2.0 * r[7]); R = np.where(spur, 2.6 + 2.4 * r[7], R); Rt = np.where(spur, 3.4 + 4.5 * r[7], Rt); return H, R, Rt, grp, r[4], q
H, R_, RT, GRP, TONE, QS = sites()
FREE = [(25.5, 86.5, 21.5, 5.6), (-47.5, 37.5, 33., 5.2), (-40.5, 47., 15., 3.9), (27.5, 46.5, 30., 4.9), (47., 14., 24., 4.4), (-54., 3., 27., 4.9), (-57, -22, 17, 4.4), (19.0, 118, 19, 4.6), (-24, 160, 17, 4.6)]      # pillars that stand alone: x, y, height, radius
for x, y, h, r in FREE:
    u, v = x * C_ + y * SN, -x * SN + y * C_; a, b = int((u - U0) / D), int((v - V0) / D); su[a, b], sv[a, b] = u, v; H[a, b], R_[a, b], RT[a, b], GRP[a, b] = h, min(2.6, r * .5), r * .85, -1
    for da in (-1, 0, 1):
        for db in (-1, 0, 1):
            if da or db: k = np.hypot(da, db); su[a + da, b + db], sv[a + da, b + db] = u + da / k * 2 * r * (1 + .10 * (rng.random() - .5)), v + db / k * 2 * r * (1 + .10 * (rng.random() - .5)); H[a + da, b + db] = -50.
SITES = np.stack([su, sv, H, R_, RT, .018 + .045 * rng.random((NU, NV)), np.where(rng.random((NU, NV)) < .40, 7 + 15 * rng.random((NU, NV)), 60.), TONE, GRP], -1).astype('f4')
CORE = np.where(MASS > 6, MASS * .80 * sst(15, 27, Q) - 6, -20.); CORE = np.where(CORE > 0, CORE, -20.)      # the inside of the massifs
for X_, Y_ in ((-27.5, 242.5), (-31., 249.)): H[np.hypot(wx - X_, wy - Y_) < 8] = -50.; SITES[..., 2] = H      # a thin rock with a hole in it stood here, right in the middle of the view
BP = np.where(Q > 0, .30 * sst(9, 1, Q) + .34 * sst(0, 5, tal) * (MASS > 1), .62 * sst(-7, -.5, Q)) * (.35 + 1.1 * vn(XX / 15, YY / 15, 97)); say('plan', 'pillars', int((H > 0).sum()), 'highest', H.max().round())

# ------------------------------------------------------------------------------------------------ the field, on the card
SRC = r'''
#define F_ __device__ __forceinline__
F_ unsigned hs(int x,int y,int z,int s){ unsigned h=0x9E3779B9u*(unsigned)x + 0x85EBCA6Bu*(unsigned)y + 0xC2B2AE35u*(unsigned)z + 0x27D4EB2Fu*(unsigned)s; h^=h>>15; h*=0x2C1B3C6Du; h^=h>>12; h*=0x297A2D39u; h^=h>>15; return h; }
F_ float hf(int x,int y,int z,int s){ return (hs(x,y,z,s)&0xffffffu)*(1.f/16777216.f); }
F_ float ss(float a,float b,float x){ float t=(x-a)/(b-a); t=t<0?0:t>1?1:t; return t*t*(3-2*t); }
F_ float gr(int x,int y,int z,int s,float a,float b,float c){ unsigned h=hs(x,y,z,s); float u=(h&1023)/511.5f-1.f, v=((h>>10)&1023)/511.5f-1.f, w=((h>>20)&1023)/511.5f-1.f; return u*a+v*b+w*c; }
F_ float gn(float x,float y,float z,int s){ float fx=floorf(x),fy=floorf(y),fz=floorf(z); int i=(int)fx,j=(int)fy,k=(int)fz; x-=fx;y-=fy;z-=fz; float u=x*x*x*(x*(x*6-15)+10),v=y*y*y*(y*(y*6-15)+10),w=z*z*z*(z*(z*6-15)+10);
  float a=gr(i,j,k,s,x,y,z),b=gr(i+1,j,k,s,x-1,y,z),c=gr(i,j+1,k,s,x,y-1,z),d=gr(i+1,j+1,k,s,x-1,y-1,z),e=gr(i,j,k+1,s,x,y,z-1),f=gr(i+1,j,k+1,s,x-1,y,z-1),g=gr(i,j+1,k+1,s,x,y-1,z-1),h=gr(i+1,j+1,k+1,s,x-1,y-1,z-1);
  a+=(b-a)*u; c+=(d-c)*u; e+=(f-e)*u; g+=(h-g)*u; a+=(c-a)*v; e+=(g-e)*v; return a+(e-a)*w; }
F_ float bil(const float*A,float x,float y){ float a=(x-(GX0f))/GSf,b=(y-(GY0f))/GSf; a=a<0?0:a>GNX-2?GNX-2:a; b=b<0?0:b>GNY-2?GNY-2:b; int i=(int)a,j=(int)b; a-=i;b-=j; const float*q=A+i*GNY+j; return (q[0]*(1-b)+q[1]*b)*(1-a)+(q[GNY]*(1-b)+q[GNY+1]*b)*a; }
struct O { float f,soil,crack,tone,down,kind,fresh; };
F_ void joint(float u,float v,float*sub,float*sr,float*sr2){      // second joints inside a pillar: slabs of their own height and depth
  float e1=1e9f,e2=1e9f; int id0=0,id1=0; float su=u/3.4f+.42f*gn(u/5.5f,v/5.5f,0,11), sv=v/4.3f+.42f*gn(u/5.5f,v/5.5f,0,12); int i=(int)floorf(su),j=(int)floorf(sv); for(int a=-1;a<2;a++)for(int b=-1;b<2;b++){ float cx=i+a+.5f+.7f*(hf(i+a,j+b,0,21)-.5f),cy=j+b+.5f+.7f*(hf(i+a,j+b,0,22)-.5f); float d=sqrtf((su-cx)*(su-cx)+(sv-cy)*(sv-cy)); if(d<e1){e2=e1;e1=d;id0=i+a;id1=j+b;} else if(d<e2)e2=d; }
  *sub=(e2-e1)*1.8f; *sr=hf(id0,id1,0,23); *sr2=hf(id0,id1,0,24); }
F_ O field(float px,float py,float pz,const float*S,const float*G,const float*B,const float*K,float h){
  O o; float bu=0,bv=0,bz=0; o.crack=0; o.tone=.5f; o.down=0; o.soil=0; o.kind=0; o.fresh=0;
  float wx=5.2f*gn(px/41,py/41,pz/70,1)+1.5f*gn(px/12,py/12,pz/26,2), wy=5.2f*gn(px/41,py/41,pz/70,3)+1.5f*gn(px/12,py/12,pz/26,4); float x=px+wx,y=py+wy; float u=x*Cf+y*Sf, v=-x*Sf+y*Cf;
  float g=bil(G,px,py); float sub,sr,sr2; joint(u,v,&sub,&sr,&sr2);
  int iu=(int)floorf((u-(U0f))/Df), iv=(int)floorf((v-(V0f))/Df); float best=(bil(K,px,py)-pz)*.35f, soil=-1e9f, crack=9.f, tone=.5f, top=0, cut_=.6f, lone=1.f;
  if(iu>3&&iv>3&&iu<NU-4&&iv<NV-4) for(int a=-1;a<2;a++)for(int b=-1;b<2;b++){
    const float*s=S+((iu+a)*NV+iv+b)*9; if(s[2]<-5) continue; float s2=0,dfree=99.f,wedge=0,near_=9.f,fuse=9.f; float R=s[3],Rt=s[4],gu=0,gv=0,gz_=0; float jag=(s[8]>0?.45f:s[8]<0?.22f:1.f); float Hi=s[2]+jag*(sr-.55f)*4.2f*ss(3,16,s[2]-g)+1.1f*gn(px/6.5f,py/6.5f,0,31);
    float hb=s[6], zz=pz+.13f*(u-s[0])*(s[7]-.5f)*2.f+.10f*(v-s[1])*(hf(iu+a,iv+b,3,41)-.5f)*2.f; float k=zz/hb+s[7]*7.f, kf=floorf(k), dz=(k-kf)*hb; int ki=(int)kf; float in0=hf(iu+a,iv+b,ki,42), inp=hf(iu+a,iv+b,ki-1,42); in0=in0*in0*1.7f; inp=inp*inp*1.7f; float inset=hb<59? (inp+(in0-inp)*ss(0,.4f,dz))*ss(.12f,.55f,(pz-g)/(Hi-g+.1f)) : 0; float open_=ss(-.12f,.34f,gn(px/3.6f,py/3.6f,ki*7.7f+pz/8.f,45)); float notch=hb<59? .40f*open_*expf(-(dz-.2f)*(dz-.2f)/.05f) : 0;
    for(int c=-2;c<3;c++)for(int d=-2;d<3;d++){ if(!c&&!d) continue; const float*t=S+((iu+a+c)*NV+iv+b+d)*9; float ex=t[0]-s[0],ey=t[1]-s[1],L=sqrtf(ex*ex+ey*ey); if(L<.01f) continue; float q=((u-t[0])*(u-t[0])+(v-t[1])*(v-t[1])-(u-s[0])*(u-s[0])-(v-s[1])*(v-s[1]))/(2*L);
      bool on=t[2]>-5; float Hj=on?t[2]:g; bool fu=on&&s[8]>0&&s[8]==t[8]; if(fu){ if(fabsf(q)<fuse)fuse=fabsf(q); if(pz<Hj-1.f) continue; }
      float up=pz-Hj; up=up>0?up:0; float gap=on&&up<=0? -1.7f+3.0f*ss(-(5.f+16.f*s[7]),0.f,pz-Hj)*(.45f+t[7]) : 0; float q2=q-gap-s[5]*(up<45?up:45)-(up>0||!on? inset+notch : .35f*notch); if(up<=0&&q<near_)near_=q; if(up>0||!on){ if(q2<dfree)dfree=q2; }
      if(Hj>Hi+2){ float w=(2.6f*hf(iu+a+c,iv+b+d,0,43)+.4f)-.72f*q; if(w>wedge)wedge=w; } float m=1-q2/R; if(m>0){s2+=m*m;gu+=m*ex/L;gv+=m*ey/L;} }
    float m=1-(Hi-pz)/Rt; if(m>0){s2+=m*m;gz_=m;} float f=R*(1-sqrtf(s2)); f-=.45f*expf(-fuse*fuse/.10f)+.50f*expf(-near_*near_/.24f);
    if(f>best){best=f;crack=near_<fuse?near_:fuse;tone=.55f*s[7]+.45f*sr2;top=Hi;cut_=hf(iu+a,iv+b,7,44);bu=gu;bv=gv;bz=gz_;lone=s[8]<0?.35f:1.f;}
    float fs=Hi+.22f+wedge+1.5f*gn(px/3.4f,py/3.4f,0,83)+.5f*gn(px/1.2f,py/1.2f,0,84)-pz; float lim=(dfree-.5f)*.75f; if(lim<fs)fs=lim; lim=pz-(Hi-1.5f); if(lim<fs)fs=lim; if(fs>soil&&(wedge>0||Rt<3.6f))soil=fs; }
  float fresh=0; float Px=px,Py=py,Pz=pz;
  if(best>-3.5f&&best<4.f){ float n=sqrtf(bu*bu+bv*bv+bz*bz); if(n>1e-3f){ float k=best/n; bu*=k;bv*=k;bz*=k; u+=bu;v+=bv;pz+=bz;px+=bu*Cf-bv*Sf;py+=bu*Sf+bv*Cf; } joint(u,v,&sub,&sr,&sr2); }      // the relief belongs to the face: read where the normal meets it, it is the same at every depth and can hollow nothing out
  if(best>-3.5f){
    float wall=ss(top,top-3.f,pz); float am=.08f+1.05f*ss(.38f,.80f,cut_); best-=am*(wall*(.07f+.40f*sr)*(1-ss(0,.50f,sub))+wall*.55f*(sr2-.5f));                                          // grooves and steps between the slabs of a pillar
    { float qx=u/2.7f+.3f*gn(px/2.f,py/2.f,pz/3.f,51),qy=v/2.7f,qz=pz/4.6f+.3f*gn(px/3.f,py/3.f,pz/3.f,52); int i=(int)floorf(qx),j=(int)floorf(qy),k=(int)floorf(qz); float d1=1e9f,d2=1e9f; float r=0,lz=0,lx=0; int cz=0; for(int a=-1;a<2;a++)for(int b=-1;b<2;b++)for(int c=-1;c<2;c++){ float X=qx-(i+a+.5f+.8f*(hf(i+a,j+b,k+c,53)-.5f)),Y=qy-(j+b+.5f+.8f*(hf(i+a,j+b,k+c,54)-.5f)),Z=qz-(k+c+.5f+.8f*(hf(i+a,j+b,k+c,55)-.5f)); float d=X*X+Y*Y+Z*Z; if(d<d1){d2=d1;d1=d;r=hf(i+a,j+b,k+c,56);lz=Z;lx=X+Y;cz=hf(i+a,j+b,k+c,57)<.62f;} else if(d<d2)d2=d; }
      float e=sqrtf(d2)-sqrtf(d1); float bm=(.25f+.9f*ss(.62f,.20f,cut_))*lone; float run=cz? ss(-.42f,.38f,lz) : ss(-.45f,.45f,r>.7f? lx : -lx)*ss(-.50f,.10f,lz); float chip=bm*wall*.52f*r*r*ss(0,.10f,e)*run; best-=chip; fresh=chip*2.2f; }                                               // broken facets
    { float Lg=12.f; int i=(int)floorf(u/Lg),j=(int)floorf(v/Lg),k=(int)floorf(pz/Lg); float cut=0; for(int a=-1;a<2;a++)for(int b=-1;b<2;b++)for(int c=-1;c<2;c++){ float r=3.2f+4.6f*hf(i+a,j+b,k+c,61); if(hf(i+a,j+b,k+c,62)<.70f) continue; float X=u-(i+a+hf(i+a,j+b,k+c,63))*Lg,Y=v-(j+b+hf(i+a,j+b,k+c,64))*Lg,Z=(pz-(k+c+hf(i+a,j+b,k+c,65))*Lg)*.72f; float d=sqrtf(X*X+Y*Y+Z*Z)/r; float q=(.25f+.45f*hf(i+a,j+b,k+c,60))*ss(1.f,.93f,d+.10f*gn(px/1.7f,py/1.7f,pz/1.7f,69))*ss(.22f,.86f,Z/r); if(q>cut)cut=q; } best-=wall*cut; if(cut*1.7f>fresh)fresh=cut*1.7f; }      // shells that came off: an arched edge above, running out below
    { float w1=.55f*gn(u/13.f,v/13.f,pz/13.f,66); for(int c=0;c<2;c++){ float an=c?.62f:-.48f; float t=(pz*cosf(an)+(c?u:v)*sinf(an)+w1*2.2f)/(c?23.f:17.f); int k=(int)floorf(t); float d=(t-k-hf(k,c,0,67))*(c?23.f:17.f); if(hf(k,c,1,67)>.45f){ float op=ss(.40f,.9f,lone)*ss(-.10f,.30f,gn(u/6.f,v/6.f,pz/6.f+c*9,68)); best-=op*(wall*.34f*expf(-d*d/.045f)+wall*.20f*ss(-.25f,.05f,d)*ss(3.f,.05f,d)); } } }
    best+=.62f*gn(u/6.8f,v/6.8f,pz/17.f,71)+.30f*gn(u/2.6f,v/2.6f,pz/7.5f,72)+.10f*gn(u/.95f,v/.95f,pz/1.7f,73)+(h<.6f? .05f*gn(px/.42f,py/.42f,pz/.5f,74):0); }
  px=Px;py=Py;pz=Pz;
  float fg=(g+(h<1.f? .10f*gn(px/.8f,py/.8f,0,81):0)-pz)*.8f; float fb_=-1e9f, br=0;                                                              // boulders: rounded blocks, any way up
  { float L=4.6f; int i=(int)floorf(px/L),j=(int)floorf(py/L); for(int a=-1;a<2;a++)for(int b=-1;b<2;b++)for(int n=0;n<2;n++){ float cx=(i+a+hf(i+a,j+b,n,91))*L,cy=(j+b+hf(i+a,j+b,n,92))*L; float pr=bil(B,cx,cy); if(hf(i+a,j+b,n,93)>pr) continue; float r=hf(i+a,j+b,n,94); r=.55f+2.5f*r*r*r+(n?0:.5f*r); float gz=bil(G,cx,cy); float X=px-cx,Y=py-cy,Z=pz-(gz+r*(.05f+.4f*hf(i+a,j+b,n,95))); if(X*X+Y*Y+Z*Z>9*r*r) continue;
      float t=6.283f*hf(i+a,j+b,n,96),p=.9f*(hf(i+a,j+b,n,97)-.5f); float X1=X*cosf(t)+Y*sinf(t),Y1=-X*sinf(t)+Y*cosf(t); float X2=X1*cosf(p)+Z*sinf(p),Z2=-X1*sinf(p)+Z*cosf(p); float nz=.09f*r*gn(px/r*1.1f+i,py/r*1.1f,pz/r*1.1f,98)+.05f*gn(px*1.6f,py*1.6f,pz*1.6f,99); float k=.62f*r; k=(.22f+.40f*hf(i+a,j+b,n,89))*r; float A1=1-(r*1.15f-fabsf(X2))/k,A2=1-(r*.92f-fabsf(Y1))/k,A3=1-(r*.74f-fabsf(Z2))/k; float s=(A1>0?A1*A1:0)+(A2>0?A2*A2:0)+(A3>0?A3*A3:0); for(int c=0;c<5;c++){ float a1=hf(i+a,j+b,n,100+c)*2-1,a2=hf(i+a,j+b,n,110+c)*2-1,a3=hf(i+a,j+b,n,120+c)*1.6f-.4f; float l=sqrtf(a1*a1+a2*a2+a3*a3)+.01f; float m=1-(r*(.72f+.38f*hf(i+a,j+b,n,130+c))-(X2*a1+Y1*a2+Z2*a3)/l)/k; if(m>0)s+=m*m; } float f=k*(1-sqrtf(s))+nz; if(f>fb_){fb_=f;br=hf(i+a,j+b,n,90);} } }
  soil+=.16f*gn(px/1.3f,py/1.3f,0,82); float f=best; o.crack=lone<.9f?9.f:crack; o.tone=lone<.9f?.5f+.3f*(tone-.5f):tone; o.fresh=fresh; o.down=top-pz; if(fb_>f){f=fb_;o.kind=1;o.tone=br;o.crack=9;o.down=0;o.fresh=0;} float so=soil>fg?soil:fg; o.soil=so-f; if(so>f)f=so; o.f=f; return o; }
extern "C" __global__ void grid(const float*X,const float*Y,const float*Z,int nx,int ny,int nz,const float*S,const float*G,const float*B,const float*K,float h,float*F){ long n=(long)blockIdx.x*blockDim.x+threadIdx.x; if(n>=(long)nx*ny*nz) return; int i=n/((long)ny*nz); int r=n-(long)i*ny*nz; int j=r/nz,k=r-j*nz; F[n]=field(X[i],Y[j],Z[k],S,G,B,K,h).f; }
extern "C" __global__ void pts(const float*P,int n,const float*S,const float*G,const float*B,const float*K,float h,float*F){ int i=blockIdx.x*blockDim.x+threadIdx.x; if(i>=n) return; O o=field(P[3*i],P[3*i+1],P[3*i+2],S,G,B,K,h); F[7*i]=o.f;F[7*i+1]=o.soil;F[7*i+2]=o.crack;F[7*i+3]=o.tone;F[7*i+4]=o.down;F[7*i+5]=o.kind;F[7*i+6]=o.fresh; }
extern "C" __global__ void sky(const float*P,const float*N,int n,const unsigned char*A,int nx,int ny,int nz,float x0,float y0,float z0,float h,const float*D,int nd,float far_,float*V){ int i=blockIdx.x*blockDim.x+threadIdx.x; if(i>=n) return; float a=0,b=0; float ox=P[3*i]+N[3*i]*h*1.3f,oy=P[3*i+1]+N[3*i+1]*h*1.3f,oz=P[3*i+2]+N[3*i+2]*h*1.3f;
  for(int d=0;d<nd;d++){ float dx=D[3*d],dy=D[3*d+1],dz=D[3*d+2]; float c=N[3*i]*dx+N[3*i+1]*dy+N[3*i+2]*dz; if(c<=0) continue; b+=c; float t=h*(.6f+.8f*hf(i,d,0,7)); bool hit=false; while(t<far_){ int x=(int)((ox+dx*t-x0)/h),y=(int)((oy+dy*t-y0)/h),z=(int)((oz+dz*t-z0)/h); if(x<0||y<0||z<0||x>=nx||y>=ny||z>=nz) break; if(A[((long)x*ny+y)*nz+z]){hit=true;break;} t+=t*.16f+h*.55f; } if(!hit)a+=c; } V[i]=b>0?a/b:0; }
extern "C" __global__ void seen(const float*P,const float*N,int n,const unsigned char*A,int nx,int ny,int nz,float x0,float y0,float z0,float h,const float*C,int nc,unsigned char*V){ int i=blockIdx.x*blockDim.x+threadIdx.x; if(i>=n) return; V[i]=0; float ox=P[3*i]+N[3*i]*h*1.6f,oy=P[3*i+1]+N[3*i+1]*h*1.6f,oz=P[3*i+2]+N[3*i+2]*h*1.6f;
  for(int c=0;c<nc;c++){ float dx=C[3*c]-ox,dy=C[3*c+1]-oy,dz=C[3*c+2]-oz; float L=sqrtf(dx*dx+dy*dy+dz*dz); dx/=L;dy/=L;dz/=L; if(N[3*i]*dx+N[3*i+1]*dy+N[3*i+2]*dz<-.35f) continue; bool hit=false; for(float t=h;t<L;t+=h*.9f){ int x=(int)((ox+dx*t-x0)/h),y=(int)((oy+dy*t-y0)/h),z=(int)((oz+dz*t-z0)/h); if(x<0||y<0||z<0||x>=nx||y>=ny||z>=nz) continue; if(A[((long)x*ny+y)*nz+z]){hit=true;break;} } if(!hit){V[i]=1;return;} } }
'''
for k, v in dict(GX0f=GX0, GY0f=GY0, GSf=GS, Cf=C_, Sf=SN, U0f=U0, V0f=V0, Df=D).items(): SRC = SRC.replace(k, f'({float(v):.9f}f)')
for k, v in (('GNX', GNX), ('GNY', GNY), ('NU', NU), ('NV', NV)): SRC = SRC.replace(k, str(v))
mod = cp.RawModule(code=SRC, options=('-std=c++17',)); S, Gc, Bc, Kc = (cp.asarray(a.astype('f4')) for a in (SITES, G, BP, CORE)); f4 = np.float32; i4 = np.int32
def run(name, n, *a): k = mod.get_function(name); k((int(n + 255) // 256,), (256,), a)
def grid(X, Y, Z, h):
    F = cp.empty((len(X), len(Y), len(Z)), 'f4'); step = max(1, int(6e7 // (len(Y) * len(Z)))); Yc, Zc = cp.asarray(Y.astype('f4')), cp.asarray(Z.astype('f4'))
    for a in range(0, len(X), step): x = X[a:a + step]; sub = cp.empty((len(x), len(Y), len(Z)), 'f4'); run('grid', sub.size, cp.asarray(x.astype('f4')), Yc, Zc, i4(len(x)), i4(len(Y)), i4(len(Z)), S, Gc, Bc, Kc, f4(h), sub); F[a:a + step] = sub
    return F
def pts(P, h): F = cp.empty((len(P), 7), 'f4'); run('pts', len(P), cp.ascontiguousarray(P.astype('f4')), i4(len(P)), S, Gc, Bc, Kc, f4(h), F); return F
def grad(P, e, h):
    g = cp.empty((len(P), 3), 'f4')
    for k in range(3): d = cp.zeros(3, 'f4'); d[k] = e; g[:, k] = pts(P + d, h)[:, 0] - pts(P - d, h)[:, 0]
    return g / (2 * e)

# ------------------------------------------------------------------------------------------------ the mesh: a grid that grows coarser with distance, surface nets, pushed onto the surface
def axis(knots, lo, hi):
    """places along one axis; knots = [(position, factor of the voxel size)]"""
    k = np.array(knots, float); p = [lo]
    while p[-1] < hi: p.append(p[-1] + VOX * float(np.interp(p[-1], k[:, 0], k[:, 1])))
    return np.array(p)
def nets(F, X, Y, Z):
    I = F > 0; n = sum(I[a:F.shape[0] - 1 + a, b:F.shape[1] - 1 + b, c:F.shape[2] - 1 + c].astype('i1') for a in (0, 1) for b in (0, 1) for c in (0, 1)); ix, iy, iz = cp.nonzero((n > 0) & (n < 8)); del n; co = [(a, b, c) for a in (0, 1) for b in (0, 1) for c in (0, 1)]; V = cp.stack([F[ix + a, iy + b, iz + c] for a, b, c in co], 1); acc = cp.zeros((len(ix), 3), 'f4'); cnt = cp.zeros(len(ix), 'f4')
    for a in range(8):
        for b in range(a + 1, 8):
            if sum(p != q for p, q in zip(co[a], co[b])) != 1: continue
            m = (V[:, a] > 0) != (V[:, b] > 0); t = cp.where(m, V[:, a] / cp.where(m, V[:, a] - V[:, b], 1), 0); ca, cb = cp.asarray(co[a], 'f4'), cp.asarray(co[b], 'f4'); acc += m[:, None] * (ca + t[:, None] * (cb - ca)); cnt += m
    acc /= cnt[:, None]; Xc, Yc, Zc = (cp.asarray(q.astype('f4')) for q in (X, Y, Z)); P = cp.stack([q[i] + acc[:, k] * (q[i + 1] - q[i]) for k, (q, i) in enumerate(((Xc, ix), (Yc, iy), (Zc, iz)))], 1); idx = cp.full(tuple(s - 1 for s in F.shape), -1, 'i4'); idx[ix, iy, iz] = cp.arange(len(ix), dtype='i4'); Q_ = []
    for ax in range(3):
        a = [slice(None)] * 3; b = [slice(None)] * 3; a[ax] = slice(None, -1); b[ax] = slice(1, None); s = I[tuple(a)] != I[tuple(b)]; o1, o2 = [k for k in range(3) if k != ax]; w = [slice(None)] * 3; w[o1] = slice(1, -1); w[o2] = slice(1, -1); e = list(cp.nonzero(s[tuple(w)])); e[o1] = e[o1] + 1; e[o2] = e[o2] + 1; ins = I[tuple(e)]
        def cell(d1, d2): c = list(e); c[o1] = c[o1] - 1 + d1; c[o2] = c[o2] - 1 + d2; return idx[tuple(c)]
        f = cp.stack([cell(0, 0), cell(1, 0), cell(1, 1), cell(0, 1)], 1); flip = ~ins if ax != 1 else ins; f[flip] = f[flip][:, ::-1]; Q_.append(f)
    return P, cp.concatenate(Q_)
def hs(x, y, z, s):
    u = lambda a: np.asarray(a).astype(np.int64).astype(np.uint32); h = (u(x) * np.uint32(0x9E3779B9) + u(y) * np.uint32(0x85EBCA6B) + u(z) * np.uint32(0xC2B2AE35) + u(s) * np.uint32(0x27D4EB2F)); h ^= h >> np.uint32(15); h *= np.uint32(0x2C1B3C6D); h ^= h >> np.uint32(12); h *= np.uint32(0x297A2D39); h ^= h >> np.uint32(15); return (h & np.uint32(0xffffff)) / 16777216.
KIND = ['pine_0', 'pine_1', 'pine_2', 'pine_3', 'willow_0', 'willow_1', 'broad_0', 'broad_1', 'shrub_0', 'shrub_1', 'shrub_2', 'grass_0', 'grass_1', 'grass_2']
def plants(L):
    """which plant stands at every place: for trees ten candidates (kind, size, turn) are set into the volume with their true crowns, and the one is taken whose boughs stay out of the rock; if none does, smaller ones; if that fails too, nothing grows there"""
    TR = os.path.join(HERE, '..', '..', 'trees', 'data'); q = np.random.default_rng(22); n = len(L); zone = L[:, 9].astype(int); dist, nrm, op = L[:, 6], L[:, 3:6], L[:, 7:9]; crown = []
    for k in KIND[:8]: v = np.load(os.path.join(TR, f'tree_{k}_2.npz'))['l_V']; v = v[v[:, 2] > .9]; crown.append(v[q.permutation(len(v))[:320]])
    crown = np.stack(crown); o = np.hypot(op[:, 0], op[:, 1]); flat = nrm[:, 2] > .97; base = np.where(o > np.where(zone == 7, .02, .3), np.arctan2(op[:, 0], -op[:, 1]), np.where(flat, q.random(n) * 6.283, np.arctan2(nrm[:, 0], -nrm[:, 1]))); kind = np.zeros(n, int); size = np.zeros(n); turn = base.copy()
    mixz = {1: ([.18, .20, .20, .42, 0, 0, 0, 0], .36, .62), 2: ([0, 0, 1, 0, 0, 0, 0, 0], .40, .36), 3: ([.14, .10, .04, .28, 0, 0, .24, .20], .42, .44), 4: ([.14, .10, .04, .36, 0, 0, .20, .16], .32, .40), 7: ([0, 0, 0, 0, .48, .52, 0, 0], .50, .55)}; T = 10
    for z, (pr, lo, span) in mixz.items():
        i = np.nonzero(zone == z)[0]
        if not len(i): continue
        k = np.stack([q.choice(8, len(i), p=np.array(pr) / sum(pr)) for _ in range(T)], 1); s = lo + span * q.random((len(i), T)) * (np.clip((dist[i] - 3) / 4, .35, 1)[:, None] if z in (1, 4) else 1); s = np.where(k >= 6, s * .85, s); t = base[i][:, None] + (q.random((len(i), T)) - .5) * (.7 if z == 7 else 1.3 if z < 3 else 5.); done = np.zeros(len(i), bool)
        for _ in range(5):
            C = crown[k] * s[..., None, None]; c, w = np.cos(t)[..., None], np.sin(t)[..., None]; W = np.stack([C[..., 0] * c - C[..., 1] * w, C[..., 0] * w + C[..., 1] * c, C[..., 2]], -1) + L[i][:, None, None, :3] - np.array([0, 0, .1]); f = np.concatenate([cp.asnumpy(pts(cp.asarray(W[a:a + 120].reshape(-1, 3).astype('f4')), .36)[:, 0]) for a in range(0, len(i), 120)]).reshape(len(i), T, -1); bad = (f > .12).mean(-1) + 10 * (f > .6).mean(-1); ok = bad < np.where(k >= 6, .10, np.where(k >= 4, .05, .035)); score = np.where(ok, s * np.where(k >= 6, np.interp(L[i][:, 2], [10, 26], [1.35, .55])[:, None], 1.) * (.75 + .5 * q.random(s.shape)), -1); b = score.argmax(1); g = (score[np.arange(len(i)), b] > 0) & ~done; kind[i[g]], size[i[g]], turn[i[g]] = k[g, b[g]], s[g, b[g]], t[g, b[g]]; done |= g; s = np.where(done[:, None], s, s * .78)
        size[i[(size[i] < .24)]] = 0; say('trees in zone', z, 'stand', int((size[i] > 0).sum()), 'of', len(i), 'mean size', round(float(size[i][size[i] > 0].mean()), 2))
    i = zone == 5; a = q.random(n); far_ = np.hypot(L[:, 0], L[:, 1]) > 110; kind = np.where(i, np.where(a < .66, 8, np.where(a < .97, 10, 9)), kind); size = np.where(i, (.34 + .36 * (dist - 1) + .25 * q.random(n)) * np.where(far_, 1.85, 1.), size); turn = np.where(i & flat, q.random(n) * 6.283, turn); i = zone == 6; kind = np.where(i, np.where(nrm[:, 2] < .72, 12, np.where(a < .9, 11, 13)), kind); size = np.where(i, .7 + .8 * q.random(n), size); turn = np.where((zone == 5) | (zone == 6), turn + (q.random(n) - .5) * 2.4, turn)
    g = size > 0; np.savez(os.path.join(OUT, 'plants.npz'), names=np.array(KIND), kind=kind[g].astype('i2'), at=L[g][:, :3].astype('f4'), size=size[g].astype('f4'), turn=turn[g].astype('f4'), tone=(.82 + .34 * q.random(n))[g].astype('f4'), zone=zone[g].astype('i2'), keep=q.random(n)[g].astype('f4')); say('plants', int(g.sum()), {KIND[k]: int((kind[g] == k).sum()) for k in range(len(KIND))})
def shoreline():
    """for the water: which stones stand in the lake (x, y, radius at the waterline), and how far every spot of the lake is from anything that breaks its surface (0.3 m a pixel, metres, 16 bit: value / 100)"""
    import json; h = .30; x = np.arange(-150, 150, h) + h / 2; y = np.arange(-120, 180, h) + h / 2; F = cp.asnumpy(grid(x, y, np.array([.02]), VOX)[:, :, 0]) > 0; d = nd.distance_transform_edt(~F) * h - nd.distance_transform_edt(F) * h
    Image.fromarray(np.clip(d.T[::-1] * 100 + 3000, 0, 65535).astype(np.uint16)).save(os.path.join(OUT, 'shore_distance.png')); np.savez_compressed(os.path.join(OUT, 'shore_distance.npz'), d=d.astype('f2'), x0=-150., y0=-120., step=h)
    L = 4.6; i, j, n = np.meshgrid(np.arange(-40, 40), np.arange(-30, 45), (0, 1), indexing='ij'); H_ = lambda s: hs(i, j, n, s); cx, cy = (i + H_(91)) * L, (j + H_(92)) * L; r = H_(94); r = .55 + 2.5 * r ** 3 + np.where(n > 0, 0, .5 * r); gz = at(G, cx, cy); zc = gz + r * (.05 + .4 * H_(95)); ok = (H_(93) <= at(BP, cx, cy)) & (zc - .6 * r < 0) & (zc + .6 * r > .05) & (np.hypot(cx, cy) < 150)
    R = [dict(x=round(float(a), 2), y=round(float(b), 2), radius=round(float(c * max(.35, 1 - (z / c) ** 2) ** .5), 2), kind='boulder') for a, b, c, z in zip(cx[ok], cy[ok], r[ok], zc[ok])] + [dict(x=x, y=y, radius=r, kind='pillar') for x, y, _, r in FREE if at(G, np.array([x]), np.array([y]))[0] < .3]
    json.dump(dict(note='stones that stand in the lake: x, y, radius at the waterline (metres). The exact distance to everything that breaks the surface: assets/land/out/shore_distance.png, 1000 x 1000, 0.3 m a pixel, middle of pixel (0, 999) = (-149.85, -119.85), y up, metres = value / 100 - 30, negative = land', rocks=R), open(os.path.join(OUT, 'land_rocks.json'), 'w')); say('stones in the water', len(R))
if __name__ == '__main__':
    X = axis([(-240, 2.6), (-110, 1.35), (-75, 1.), (66, 1.), (100, 1.35), (210, 2.6)], -215, 190); Y = axis([(-130, 1.6), (-50, 1.), (78, 1.), (120, 1.5), (240, 2.5), (400, 3.6)], -100, 392); Z = axis([(-4, 1.6), (-1, 1.), (44, 1.), (70, 1.45), (125, 2.0)], -3.4, 122); say('grid', len(X), len(Y), len(Z), f'{len(X) * len(Y) * len(Z) / 1e6:.0f} M'); F = grid(X, Y, Z, VOX)
    for w in (1,):      # slits thinner than two or three steps of the grid are closed: they would show as rows of black holes
        for ax in (0, 1):
            for a in range(0, F.shape[1 - ax], 128):
                s = [slice(None)] * 3; s[1 - ax] = slice(a, a + 128); q = F[tuple(s)]; c = [slice(None)] * 3; l, r = list(c), list(c); c[ax] = slice(w, -w); l[ax] = slice(None, -2 * w); r[ax] = slice(2 * w, None); m = cp.minimum(q[tuple(l)], q[tuple(r)]) * .5; q[tuple(c)] = cp.maximum(q[tuple(c)], m); F[tuple(s)] = q; del q, m
    say('field'); P, q = nets(F, X, Y, Z); del F; cp.get_default_memory_pool().free_all_blocks(); say('surface', len(P), 'points', len(q), 'quads')
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components; qn = cp.asnumpy(q); e0 = np.concatenate([qn[:, 0], qn[:, 1], qn[:, 2]]); e1 = np.concatenate([qn[:, 1], qn[:, 2], qn[:, 3]]); _, lab = connected_components(coo_matrix((np.ones(len(e0), 'i1'), (e0, e1)), shape=(len(P),) * 2), directed=False); big = np.bincount(lab).argmax(); m = lab == big; say('hangs together', int(m.sum()), 'left out', int((~m).sum())); m = cp.asarray(m); q = q[m[q].all(1)]; new = cp.cumsum(m) - 1; q = new[q]; P = P[m]
    size = cp.asarray(np.interp(cp.asnumpy(P[:, 1]), [-130, 78, 120, 240, 400], [1.3, 1., 1.5, 2.5, 3.6]).astype('f4')) * VOX
    for _ in range(2):      # onto the surface itself: edges come out sharper than the grid
        f = pts(P, VOX)[:, 0]; g = grad(P, .30 * VOX, VOX); L = cp.maximum(cp.linalg.norm(g, axis=1), .25); d = cp.clip(-f / L, -.30 * size, .30 * size); P = P + g / L[:, None] * d[:, None]
    N = -grad(P, max(.10, .30 * VOX), VOX); N /= cp.maximum(cp.linalg.norm(N, axis=1, keepdims=True), 1e-6); A = pts(P, VOX)
    h0 = 1.0; ax, ay, az = np.arange(-216, 192, h0), np.arange(-101, 394, h0), np.arange(-3.5, 123, h0); occ = (grid(ax + h0 / 2, ay + h0 / 2, az + h0 / 2, h0) > 0).astype('u1'); say('coarse volume', occ.shape)
    k = np.arange(96) + .5; el = np.arcsin(k / 96); ph = np.pi * (1 + 5 ** .5) * k; dirs = cp.asarray(np.stack([np.cos(el) * np.cos(ph), np.cos(el) * np.sin(ph), np.sin(el)], 1).astype('f4')); sky = cp.empty(len(P), 'f4'); run('sky', len(P), P, N, i4(len(P)), occ, *map(i4, occ.shape), f4(ax[0]), f4(ay[0]), f4(az[0]), f4(h0), dirs, i4(96), f4(90.), sky); say('light from the sky')
    h1 = .5 if LEVEL in ('film', 'draft') else 1.; bx, by, bz = np.arange(-216, 192, h1), np.arange(-101, 394, h1), np.arange(-3.5, 123, h1); occ1 = cp.empty((len(bx), len(by), len(bz)), 'u1')
    for a in range(0, len(bx), 100): occ1[a:a + 100] = grid(bx[a:a + 100] + h1 / 2, by + h1 / 2, bz + h1 / 2, h1) > 0
    cams = [(r * np.cos(a), -2 + r * np.sin(a), z) for r, z in ((0, 3.5), (0, 9), (14, 2), (14, 5), (26, 1.2), (26, 7), (38, 1.2), (38, 5), (44, 16), (46, 30)) for a in np.arange(0, 2 * np.pi, .52)] + [(0, -62, 24), (10, -70, 34), (-12, -56, 12)]; cams = cp.asarray(np.array(cams, 'f4')); see = cp.zeros(len(P), 'u1'); run('seen', len(P), P, N, i4(len(P)), occ1, *map(i4, occ1.shape), f4(ax[0]), f4(ay[0]), f4(az[0]), f4(h1), cams, i4(len(cams)), see); say('seen from the lake', float(see.mean()))
    e = .55; lap = sum(pts(P + d_, VOX)[:, 0] for d_ in (cp.asarray(v, 'f4') for v in ((e, 0, 0), (-e, 0, 0), (0, e, 0), (0, -e, 0), (0, 0, e), (0, 0, -e)))) - 6 * A[:, 0]; curv = cp.clip(-lap / e, -1.5, 1.5)      # + on edges that stand out, - in corners
    v = see.astype(bool); keep = v[q].any(1)
    for _ in range(5 if LEVEL in ('film', 'draft') else 2): w = cp.zeros(len(P), bool); w[q[keep].reshape(-1)] = True; keep = w[q].any(1)
    keep &= (P[q][:, :, 2].max(1) > -2.4); q = q[keep]; used = cp.zeros(len(P), bool); used[q.reshape(-1)] = True; new = cp.cumsum(used) - 1; q = new[q]; P, N, A, sky, curv = (cp.asnumpy(a[used]) for a in (P, N, A, sky, curv)); q = cp.asnumpy(q).astype('i4'); say('kept', len(P), 'points', len(q), 'quads =', 2 * len(q), 'triangles')
    np.savez(os.path.join(OUT, f'near_{LEVEL}.npz'), P=P.astype('f4'), N=N.astype('f4'), Q=q, soil=A[:, 1], crack=A[:, 2], tone=A[:, 3], down=A[:, 4], kind=A[:, 5], fresh=A[:, 6], sky=sky, curv=curv.astype('f4')); np.savez(os.path.join(OUT, 'plan.npz'), G=G.astype('f4'), Q=Q.astype('f4'), MASS=MASS.astype('f4'), SITES=SITES, origin=np.array([GX0, GY0, GS])); say('done')
    if LEVEL == 'film': shoreline()
    if LEVEL in ('film', 'draft'):      # ---------------------------------------- where things can grow: only in soil; every place knows its ground, the open side and how much room it has
        from scipy.spatial import cKDTree; soil, nz = A[:, 1], N[:, 2]; sub = rng.permutation(len(P))[:len(P) // 7]; T = cKDTree(P[sub]); Ns = N[sub]; steep = Ns[:, 2] < .45
        gz = at(G, P[:, 0], P[:, 1]); mass = at(MASS, P[:, 0], P[:, 1]); qi = at(Q, P[:, 0], P[:, 1]); up = P[:, 2] - gz; L_ = np.zeros((0, 10), 'f4')
        def scatter(ok, dist, n, zone, off=1.):
            """places with a distance of their own (dist: one number a point) from each other and from all earlier ones"""
            global L_; i = np.nonzero(ok)[0]; i = i[rng.permutation(len(i))[:n]]; cell = {}; C = 6.; o = []; [cell.setdefault((int(x // C), int(y // C)), []).append((x, y, z, r * off)) for x, y, z, r in L_[:, [0, 1, 2, 6]]]
            for k in i:
                x, y, z = P[k]; r = dist[k]; a, b = int(x // C), int(y // C)
                if any((x - X) ** 2 + (y - Y) ** 2 + (z - Z) ** 2 < (.5 * (r + R)) ** 2 for da in (-1, 0, 1) for db in (-1, 0, 1) for X, Y, Z, R in cell.get((a + da, b + db), ())): continue
                cell.setdefault((a, b), []).append((x, y, z, r)); o.append(k)
            o = np.array(o, int); w = [T.query_ball_point(P[k], 6.) for k in o]; op = np.array([(Ns[j][steep[j]].sum(0) if len(j) and steep[j].any() else N[k]) for j, k in zip(w, o)]).reshape(-1, 3); L_ = np.vstack([L_, np.c_[P[o], N[o], dist[o], op[:, :2], np.full(len(o), zone)]]).astype('f4'); say('places', zone, len(o))
        r = rng.random(len(P)); gq = np.gradient(nd.gaussian_filter(Q, 6)); out_ = -np.stack([at(gq[0], P[:, 0], P[:, 1]), at(gq[1], P[:, 0], P[:, 1])], 1); good = (soil > .02) & (nz > .60) & (P[:, 2] > .8)
        for x, y, h, rr in FREE: scatter((np.hypot(P[:, 0] - x, P[:, 1] - y) < rr * .72) & (P[:, 2] > h - 3.2) & (nz > .52), 3.6 + 2.2 * r, 4000, 1)      # every pillar that stands alone carries its pines
        n0 = len(L_); scatter((soil > .0) & (nz > .72) & (P[:, 2] > .42) & (P[:, 2] < 1.25) & (qi > .4) & (qi < 6) & (sky > .45) & (np.hypot(P[:, 0], P[:, 1]) < 230) & (vn(P[:, 0] / 21 + 5, P[:, 1] / 21, 141) > .52), 8.5 + 12 * r, 60000, 7); k = cKDTree(P).query(L_[n0:, :3])[1]; L_[n0:, 7:9] = out_[k]      # willows: low on the shore, leaning to the water
        scatter(good & (mass > 6) & (up > 4) & (sky > .16), 3.8 + 3.4 * r, 60000, 1)                              # ledges and tops of the massifs
        scatter((nz > .30) & (nz < .85) & (A[:, 2] < .7) & (up > 6) & (P[:, 2] > 5) & (sky > .25) & (curv < .1), 13 + 9 * r, 60000, 2)      # out of cracks in the faces
        scatter(good & (up <= 4) & (mass > 6) & (qi > 2.2), 3.6 + 2.6 * r, 60000, 3)                              # talus under the walls and the shore
        scatter(good & (mass <= 6) & (qi > 1.6), 3.0 + 2.6 * r, 160000, 4)                                        # the forest on the spurs
        near_ = np.hypot(P[:, 0], P[:, 1] + 2) < 112; scatter((nz > .50) & (soil > -.10) & (P[:, 2] > .5) & (sky > .08) & near_, 1.0 + 1.0 * r, 300000, 5, .30)      # shrubs in all that is left
        scatter((nz > .55) & (soil > -.10) & (P[:, 2] > .6) & (sky > .10) & ~near_, 1.9 + 1.4 * r, 160000, 5, .35)
        scatter((nz > .28) & (soil > -.16) & (P[:, 2] > .35) & (sky > .10) & (np.hypot(P[:, 0], P[:, 1] + 2) < 88), .60 + .7 * r, 300000, 6, .12)      # grass
        np.savez(os.path.join(OUT, 'places.npz'), L=L_); say('places in all', len(L_)); plants(L_)
