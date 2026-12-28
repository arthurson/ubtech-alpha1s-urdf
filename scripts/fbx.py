import struct,zlib,numpy as np
class N:
    def __init__(s,n,p,c): s.name,s.props,s.ch=n,p,c
    def get(s,n): return [c for c in s.ch if c.name==n]
    def one(s,n):
        g=s.get(n); return g[0] if g else None
def load(path):
    d=open(path,'rb').read(); ver=struct.unpack_from('<I',d,23)[0]
    big=ver>=7500; H='<QQQB' if big else '<IIIB'; hs=struct.calcsize(H)
    def node(o):
        end,np_,pl,nl=struct.unpack_from(H,d,o)
        if end==0: return None,o+hs
        o+=hs; name=d[o:o+nl].decode(); o+=nl; props=[]
        for _ in range(np_):
            t=chr(d[o]);o+=1
            if t in 'YCIFDL':
                f={'Y':'<h','C':'<B','I':'<i','F':'<f','D':'<d','L':'<q'}[t]
                props.append(struct.unpack_from(f,d,o)[0]);o+=struct.calcsize(f)
            elif t in 'SR':
                l=struct.unpack_from('<I',d,o)[0];o+=4
                v=d[o:o+l];o+=l; props.append(v.decode('utf8','replace') if t=='S' else v)
            else:
                cnt,enc,cl=struct.unpack_from('<III',d,o);o+=12
                raw=d[o:o+cl];o+=cl
                if enc: raw=zlib.decompress(raw)
                props.append(np.frombuffer(raw,{'f':'<f4','d':'<f8','l':'<i8','i':'<i4','b':'u1','c':'u1'}[t]))
        ch=[]
        while o<end:
            c,o=node(o)
            if c: ch.append(c)
        return N(name,props,ch),end
    o=27; top=[]
    while True:
        c,o=node(o)
        if not c: break
        top.append(c)
    return ver,N('root',[],top)
def p70(n):
    p=n.one('Properties70'); 
    return {c.props[0]:c.props[4:] for c in p.ch} if p else {}
