# Draws bus-heading and bus-still (30 by 30 points, at 1x, 2x and 3x) for the line map.
# Run: python3 -I apps/mobile/assets/map/bus-markers.py apps/mobile/assets/map
import math, struct, zlib, sys
INK=(0x11,0x11,0x11); ACC=(0xE0,0xEF,0x4B)
def png(path,w,h,px):
    raw=b''.join(b'\x00'+bytes(c for p in px[y*w:(y+1)*w] for c in p) for y in range(h))
    def chunk(t,d): return struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d)&0xffffffff)
    open(path,'wb').write(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',w,h,8,6,0,0,0))+chunk(b'IDAT',zlib.compress(raw,9))+chunk(b'IEND',b''))
def inside_tri(x,y,a,b,c):
    def s(p,q,r): return (p[0]-r[0])*(q[1]-r[1])-(q[0]-r[0])*(p[1]-r[1])
    d1,d2,d3=s((x,y),a,b),s((x,y),b,c),s((x,y),c,a)
    return not ((d1<0 or d2<0 or d3<0) and (d1>0 or d2>0 or d3>0))
def shade(x,y,arrow):
    # units: points on a 30pt canvas, centre 15,15
    r=math.hypot(x-15,y-15)
    if r>14: return None
    if r>11.5: return INK
    if arrow:
        # navigation arrow pointing up, with a notch at the back
        tip=(15,6.5); l=(9.5,21); rr=(20.5,21); n=(15,17.6)
        if inside_tri(x,y,tip,l,n) or inside_tri(x,y,tip,n,rr): return INK
    else:
        if r<3.6: return INK
    return ACC
def render(path,scale,arrow,ss=4):
    W=30*scale; px=[]
    for py in range(W):
        for pxx in range(W):
            acc=[0,0,0,0]
            for sy in range(ss):
                for sx in range(ss):
                    x=(pxx+(sx+.5)/ss)/scale; y=(py+(sy+.5)/ss)/scale
                    c=shade(x,y,arrow)
                    if c: acc[0]+=c[0];acc[1]+=c[1];acc[2]+=c[2];acc[3]+=1
            n=ss*ss
            if acc[3]: px.append((acc[0]//acc[3],acc[1]//acc[3],acc[2]//acc[3],255*acc[3]//n))
            else: px.append((0,0,0,0))
    png(path,W,W,px)
out=sys.argv[1]
for name,arrow in (('bus-heading',True),('bus-still',False)):
    for s,suf in ((1,''),(2,'@2x'),(3,'@3x')):
        render(f'{out}/{name}{suf}.png',s,arrow)
