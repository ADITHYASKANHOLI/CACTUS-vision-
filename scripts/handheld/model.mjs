import * as T from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { mergeVertices, mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { writeFileSync } from 'node:fs'
globalThis.FileReader=class {async readAsArrayBuffer(b){this.result=await b.arrayBuffer();this.onloadend()}}
const group=(name,parent)=>{const g=new T.Group();g.name=name;parent?.add(g);return g}
const root=group('CACTUS VISION Handheld'), back=group('Rear module',root)
back.rotation.y=Math.PI
const pi=Math.PI
function mat(name,color,roughness=.55,metalness=0,emissive=0){return new T.MeshStandardMaterial({name,color,roughness,metalness,emissive})}
const lime=mat('Citron polymer',0xc7ed3c,.71),sage=mat('Sage',0x859e61),green=mat('Olive gasket',0x405827),orange=mat('Apricot silicone',0xff8435,.48),dark=mat('Grip recess',0xb74c17),black=mat('Graphite',0x151817,.38),glass=mat('Smoked glass',0x151319,.19,.3),steel=mat('Titanium',0xbac1c0,.27,.8),gold=mat('Lemon OLED',0xffde61,.35,0,0xffcd4b),peach=mat('Peach pixels',0xff9942,.4,0,0xff9241),white=mat('Light',0xfffaf0,.2,0,0xfff8eb),violet=mat('Optical coating',0x37264b,.12,.4),purple=mat('Reflection',0x957bcd,.2,.2)
function mesh(p,name,geo,m,x=0,y=0,z=0){
 const a=new T.Mesh(geo,m);a.name=name;a.position.set(x,y,z);p.add(a);return a
}
function rect(w,h,r,path=new T.Shape()){
 const a=w/2,b=h/2;r=Math.min(a,b,r)
 path.moveTo(a-r,-b)
 for(const [x,y,i] of [[a-r,-b+r,-1],[a-r,b-r,0],[-a+r,b-r,1],[-a+r,-b+r,2]])path.absarc(x,y,r,i*pi/2,(i+1)*pi/2,false)
 path.closePath();return path
}
function shell(p,n,s,d,b,m,x,y,z,seg=2){
 let g=new T.ExtrudeGeometry(s,{depth:d,bevelSize:b,bevelThickness:b,bevelSegments:seg,curveSegments:5,bevelEnabled:b>0})
 g.deleteAttribute('uv');g=mergeVertices(g);return mesh(p,n,g,m,x,y,z)
}
function box(p,n,w,h,r,d,b,m,x,y,z){return shell(p,n,rect(w-2*b,h-2*b,r-b),d-2*b,b,m,x,y,z-d/2+b)}
function disk(p,n,r,d,m,x,y,z,k=48){let g=new T.CylinderGeometry(r,r,d,k);g.rotateX(pi/2);return mesh(p,n,g,m,x,y,z)}
function ring(p,n,r,t,m,x,y,z){return mesh(p,n,new T.TorusGeometry(r,t,8,64),m,x,y,z)}
box(root,'Chassis',99,99,29,34,4,sage,0,0,0)
box(root,'Equatorial seal',100.6,100.6,29.8,2.4,.45,orange,0,0,0)
for(let i=0;i<4;i++){
 const q=group('Corner '+i,root);q.rotation.z=i*pi/2
 let a=new T.Shape()
 a.moveTo(5,48);a.lineTo(20,48);a.absarc(20,20,28,pi/2,0,true)
 a.lineTo(48,5);a.lineTo(43,5);a.quadraticCurveTo(38,5,37,10)
 a.bezierCurveTo(33,24,24,33,10,37);a.quadraticCurveTo(5,38,5,43);a.closePath()
 for(const sign of [1,-1]){
  const half=group('Shell',q);half.scale.z=sign
  shell(half,'Citron panel',a,12.8,2,lime,0,0,3.22,3)
 }
 let b=group('Control',q);b.position.set(32.5,32.5,18);b.rotation.z=i===3?pi/4:-pi/4
 box(b,'Key seat',20,10.8,5.3,2,.6,green,0,0,.4)
 box(b,'Soft key',19.6,10.4,5,2.2,.85,sage,0,0,1.6)
 let lines=i===0?[[ -5,0,5,0],[2,2.7,5,0],[2,-2.7,5,0]]:i===1?[[5,0,-5,0],[-2,2.7,-5,0],[-2,-2.7,-5,0]]:i===2?[[-3,-3,3,3],[-3,3,3,-3]]:[[-4,0,-1,-2],[-1,-2,4,2.3]]
 for(const [x,y,u,v] of lines)for(const [m,z,w] of [[green,2.72,2.45],[orange,2.87,1.65]]){
  box(b,'Key legend',Math.hypot(u-x,v-y)+w,w,w/2,.36,.12,m,(x+u)/2,(v+y)/2,z).rotation.z=Math.atan2(v-y,u-x)
 }
 let screw=group('Socket',back);screw.rotation.z=i*pi/2
 disk(screw,'Inset',3,1,black,32,32,18,24);ring(screw,'Washer',2.39,.49,steel,32,32,18.55)
 disk(screw,'Hex',1.65,.42,black,32,32,18.46,6)
}
for(const sign of [-1,1]){
 const side=group('Grip',root);side.scale.x=sign
 const arc=new T.Shape()
 arc.moveTo(47,14);arc.lineTo(52,14);arc.lineTo(52,20);arc.absarc(20,20,32,0,pi/2,false)
 arc.lineTo(17,52);arc.lineTo(17,47);arc.lineTo(20,47);arc.absarc(20,20,27,pi/2,0,true);arc.closePath()
 shell(side,'Shoulder guard',arc,14,3,orange,0,0,-7,4)
 for(let i=0;i<7;i++){
  const g=group('Tread',side);g.position.set(20,20,0);g.rotation.z=.09+i*.217
  box(g,'Rib',12,2.3,1.1,.7,.23,dark,34.88,0,0).rotation.y=pi/2
 }
 box(side,'Side bumper',20,39,5,11,3.7,orange,54,-13,0).rotation.y=pi/2
 box(side,'Foot',28,19,6,9,2.9,orange,21,-51,0).rotation.x=pi/2
 ring(side,'Anchor',3.5,1.24,orange,9,49,0)
}
const usb=group('USB-C',root);usb.position.y=-49.5;usb.rotation.x=pi/2
box(usb,'Bezel',4.5,11,2,.5,.17,green,0,-7,.2)
box(usb,'Port',3.6,10,1.7,.6,.22,black,0,-7,.4)
box(usb,'Tongue',.65,7,.3,.4,.13,steel,0,-7,.68)
disk(usb,'Mic',.92,.6,black,0,11,.2)
disk(root,'Bezel',35.8,1.6,green,0,0,17.4,96)
ring(root,'Gasket',34.5,.81,black,0,0,18.1)
ring(root,'Display trim',33.9,.32,steel,0,0,18.6)
disk(root,'OLED',33.75,1.35,glass,0,0,18.1,96)
disk(root,'Proximity',2.8,.65,green,0,40,17.2)
disk(root,'Sensor',2.34,.6,glass,0,40,17.55)
for(let x of [-12,12]){
 let eye=rect(20,28,9.98);eye.holes.push(rect(14.7,22.6,7.34,new T.Path()))
 shell(root,'Eye outline',eye,.06,.08,gold,x,4,18.87)
 box(root,'Eye',11.3,19,5.64,.28,.1,peach,x,4,18.98)
 disk(root,'Catchlight',2.68,.18,white,x,8,19.19,32)
}
mesh(root,'Smile',new T.TorusGeometry(4.45,1.54,10,32,pi),gold,0,-12,18.92).rotation.z=pi
for(const x of [-4.45,4.45])mesh(root,'Smile tip',new T.SphereGeometry(1.54,12,8),gold,x,-12,18.92)
disk(back,'Camera socket',9.4,1.35,green,0,0,17.18)
disk(back,'Lens barrel',9,1.2,black,0,0,17.83)
for(let i=0;i<5;i++)ring(back,'Concentric baffle',8.6-i*1.16,.22,i%2?glass:steel,0,0,18.43)
disk(back,'Lens',4.15,1,violet,0,0,18.5)
disk(back,'Aperture',2.55,.3,glass,0,0,19)
disk(back,'Lens glint',1,.25,purple,-1,1,19.2)
disk(back,'Flash seat',4.6,1,sage,11,14,17.4)
disk(back,'Flash diffuser',4,.9,white,11,14,17.9)
disk(back,'Microphone',.94,1,black,11,6,17.4)
// Batch static geometry by finish, preserving winding on mirrored parts.
root.updateMatrixWorld(true)
const batches=new Map()
root.traverse(o=>{
 if(!o.isMesh)return
 const g=o.geometry.clone().applyMatrix4(o.matrixWorld)
 g.deleteAttribute('uv')
 const idx=g.index.array
 if(o.matrixWorld.determinant()<0)for(let i=0;i<idx.length;i+=3){
  const a=idx[i];idx[i]=idx[i+1];idx[i+1]=a
 }
 if(!batches.has(o.material))batches.set(o.material,[])
 batches.get(o.material).push(g)
})
root.clear()
for(const [m,parts] of batches)mesh(root,m.name,mergeGeometries(parts),m)
root.scale.setScalar(.0008)
root.userData={description:'Visual concept. Scale estimated from supplied views.'}
const glb=await new GLTFExporter().parseAsync(root,{binary:true,onlyVisible:true})
writeFileSync('../../public/handheld/cactus-handheld.glb',Buffer.from(glb))
console.log(glb.byteLength)
