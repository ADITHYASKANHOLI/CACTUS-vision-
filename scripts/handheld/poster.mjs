import sharp from 'sharp'
import fs from 'node:fs'
import {Matrix4,Euler,Vector3,Color} from 'three'
const dir='../../public/handheld/'
const f=fs.readFileSync(dir+'cactus-handheld.glb'),len=f.readUInt32LE(12),j=JSON.parse(f.toString('utf8',20,20+len))
function data(i){const a=j.accessors[i],v=j.bufferViews[a.bufferView],t=a.componentType===5126?Float32Array:Uint16Array;return new t(f.buffer,f.byteOffset+28+len+(v.byteOffset||0),v.byteLength/t.BYTES_PER_ELEMENT)}
const N=1800
for(const [view,x,y,z] of [['front',.19,.54,.27],['back',.16,Math.PI+.49,.24],['base',-1.36,.0,.04]]){
const M=new Matrix4().makeRotationFromEuler(new Euler(x,y,z,'ZXY'))
const depth=new Float32Array(N*N).fill(-500), pixels=Buffer.alloc(N*N*4)
for(const mesh of j.meshes){
 const {attributes:a,indices,material:m}=mesh.primitives[0],pos=data(a.POSITION),norm=data(a.NORMAL),idx=data(indices)
 const col=new Color().fromArray(j.materials[m].pbrMetallicRoughness.baseColorFactor||[1,1,1]).convertLinearToSRGB()
 const pts=[],ns=[]
 for(let i=0;i<pos.length;i+=3){
 const v=new Vector3().fromArray(pos,i).applyMatrix4(M),s=N/146*460/(460-v.z)
 pts.push([N/2+v.x*s,N/2-v.y*s,v.z]);ns.push(new Vector3().fromArray(norm,i).transformDirection(M))
 }
 for(let i=0;i<idx.length;i+=3){
 const A=idx[i],B=idx[i+1],C=idx[i+2], [ax,ay,az]=pts[A],[bx,by,bz]=pts[B],[cx,cy,cz]=pts[C],u=ns[A],v=ns[B],w=ns[C]
 const D=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
 if(D>=0)continue
 const xmax=Math.ceil(Math.max(ax,bx,cx)),ymax=Math.ceil(Math.max(ay,by,cy))
 for(let r=Math.floor(Math.min(ay,by,cy));r<=ymax;r++)for(let c=Math.floor(Math.min(ax,bx,cx));c<=xmax;c++){
 const h=((by-cy)*(c-cx)+(cx-bx)*(r-cy))/D,k=((cy-ay)*(c-cx)+(ax-cx)*(r-cy))/D,l=1-h-k
 if(h<0||k<0||l<0)continue
 const p=r*N+c,d=h*az+k*bz+l*cz
 if(d<=depth[p])continue
 depth[p]=d
 const X=h*u.x+k*v.x+l*w.x,Y=h*u.y+k*v.y+l*w.y,Z=h*u.z+k*v.z+l*w.z
 const t=Math.hypot(X,Y,Z)||1,nx=X/t,ny=Y/t,nz=Z/t
 let light=.48+.62*Math.max(0,(-.42*nx+.66*ny+.62*nz))+.17*ny+.37*Math.max(0,nx*.95-nz*.35)
 let spec=60*Math.pow(Math.max(0,-.24*nx+.38*ny+.892*nz),24)+45*Math.pow(1-Math.max(0,nz),4)
 if(m===9)spec+=(Math.random()-.5)*42
 if(m===3||m===4)spec+=55*Math.exp(-Math.pow((c/N+r/N*.34-.9)/.082,2))
 if(m===7||m>10){light=1.14;spec=27}
 for(let b=0;b<3;b++)pixels[4*p+b]=Math.max(0,Math.min(255,[col.r,col.g,col.b][b]*255*light+spec))
 pixels[4*p+3]=255
 }
 }
}
for(let p=0;p<N*N;p++)if(depth[p]>-500){
 let occ=0
 for(let i=0;i<22;i++){
 const r=1+i*i*.19,dd=depth[p+Math.round(Math.cos(i*2.4)*r)+N*Math.round(Math.sin(i*2.4)*r)]-depth[p]
 if(dd>r*.105+.1)occ+=.037
 }
 for(let b=0;b<3;b++)pixels[p*4+b]*=1-occ
}
await sharp(pixels,{raw:{width:N,height:N,channels:4}}).resize(1080).webp({quality:93}).toFile(dir+view+'.webp')
}
