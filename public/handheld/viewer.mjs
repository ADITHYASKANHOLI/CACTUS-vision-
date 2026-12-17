const $=s=>document.querySelector(s)
const buttons=[...document.querySelectorAll('button')], stage=$('figure'), photo=$('img'),canvas=$('canvas')
const views=[[.19,.54,.27],[.16,Math.PI+.49,.24],[-1.36,0,.04]]
const names=['Display and controls','Rear camera and light','USB-C opening','Automatic rotation','Free rotation']
const posters=['front.webp','back.webp','base.webp']
let angle=views[0].slice(),target=angle.slice(),mode=0,drag=null,draw,frame=0,last=0
const motion=matchMedia('(prefers-reduced-motion: reduce)')
function label(i){
 mode=i
 buttons.forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)))
 $('#note').textContent=(i<3?'0'+(i+1)+'  /  ':'')+names[i]
 buttons[3].textContent=i===3?'Pause':'Spin'
}
function tick(t){
 frame=0
 const dt=Math.min(.05,(t-last)/1000);last=t
 if(mode===3)target[1]+=dt*.68
 let more=false
 angle=angle.map((a,k)=>{
 const diff=target[k]-a
 if(Math.abs(diff)<.0003||motion.matches&&mode!==3)return target[k]
 more=true
 return a+diff*(1-Math.exp(-dt*(drag?24:7)))
 })
 draw(angle)
 if(more||mode===3)request()
}
function request(){if(draw&&!frame)frame=requestAnimationFrame(tick)}
function choose(i){
 if(i===3&&mode===3){target=angle.slice();label(4);return}
 label(i)
 if(i<3){
 photo.src=posters[i];photo.alt=names[i]+' of the CACTUS VISION handheld'
 target=views[i].slice()
 target[1]+=Math.round((angle[1]-target[1])/(2*Math.PI))*2*Math.PI
 }else target=[.14,angle[1],.08]
 request()
}
buttons.forEach((b,i)=>b.onclick=()=>choose(i))
const vert=`attribute vec3 position,normal;
uniform vec3 a;
varying vec3 n,p;
void main(){
vec3 c=cos(a),s=sin(a);
mat3 rot=mat3(c.z,s.z,0.,-s.z,c.z,0.,0.,0.,1.)*
mat3(1.,0.,0.,0.,c.x,s.x,0.,-s.x,c.x)*
mat3(c.y,0.,-s.y,0.,1.,0.,s.y,0.,c.y);
n=rot*normal;p=rot*position;
gl_Position=vec4(p.xy/73.,-p.z/120.,1.-p.z/460.);
}`
const frag=`precision highp float;
varying vec3 n,p;
uniform vec3 color;
uniform float kind;
void main(){
vec3 N=normalize(n);
float key=max(0.,dot(N,vec3(-.42,.66,.62)));
float rim=max(0.,N.x*.95-N.z*.35);
float light=.48+.62*key+.17*N.y+.37*rim;
float spec=.235*pow(max(0.,dot(N,vec3(-.24,.38,.892))),24.)+.18*pow(1.-clamp(N.z,0.,1.),4.);
if(kind==1.)spec+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.15;
if(kind==2.)spec+=.19*exp(-pow(abs((p.x-.34*p.y-29.+N.x*19.)/10.),2.));
if(kind==3.){light=1.14;spec=.105;}
gl_FragColor=vec4(color*light+spec,1.);
}`
// Read the static, material-batched mesh layout produced by model.mjs.
async function start(){
 const gl=canvas.getContext('webgl',{alpha:true,antialias:true})
 if(!gl)return
 const raw=await (await fetch('cactus-handheld.glb')).arrayBuffer()
 const size=new DataView(raw).getUint32(12,true)
 const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,20,size)))
 const program=gl.createProgram()
 for(const [type,src] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
 const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh)
 if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh))
 gl.attachShader(program,sh)
 }
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program);gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE)
 const buffer=(id,type)=>{
 const acc=doc.accessors[id],v=doc.bufferViews[acc.bufferView],b=gl.createBuffer()
 gl.bindBuffer(type,b);gl.bufferData(type,new Uint8Array(raw,28+size+(v.byteOffset||0),v.byteLength),gl.STATIC_DRAW)
 return b
 }
 const meshes=doc.meshes.map(({primitives:[q]})=>{
 const m=doc.materials[q.material],rgb=m.pbrMetallicRoughness.baseColorFactor||[1,1,1]
 const kind=m.name==='Citron polymer'?1:/glass|Optical/.test(m.name)?2:m.emissiveFactor?3:0
 return {color:rgb.slice(0,3).map(v=>v<.0031308?12.92*v:1.055*v**(1/2.4)-.055),kind,
 attrs:['position','normal'].map(name=>[gl.getAttribLocation(program,name),buffer(q.attributes[name.toUpperCase()],gl.ARRAY_BUFFER)]),
 idx:buffer(q.indices,gl.ELEMENT_ARRAY_BUFFER),acc:doc.accessors[q.indices]}
 })
 const [a,c,k]=['a','color','kind'].map(name=>gl.getUniformLocation(program,name))
 draw=angles=>{
 const w=Math.min(1500,Math.round(stage.clientWidth*Math.min(devicePixelRatio,2)))
 if(w!==canvas.width||w!==canvas.height){canvas.width=canvas.height=w;gl.viewport(0,0,w,w)}
 gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform3fv(a,angles)
 for(const m of meshes){
 for(const [loc,b] of m.attrs){
 gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,0,0)
 }
 gl.uniform3fv(c,m.color);gl.uniform1f(k,m.kind)
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.idx);gl.drawElements(gl.TRIANGLES,m.acc.count,m.acc.componentType,0)
 }
 }
 angle=target.slice();draw(angle)
 if(gl.getError()!==gl.NO_ERROR){draw=null;return}
 photo.hidden=true;buttons[3].hidden=false;$('aside').textContent='↔   Drag to rotate'
 if(location.hash==="#embed")parent.postMessage({type:"viewer-ready",live:true},location.origin)
 new ResizeObserver(request).observe(stage)
 stage.onpointerdown=e=>{drag=[e.clientX,e.clientY,...angle];stage.setPointerCapture(e.pointerId)}
 stage.onpointermove=e=>{
 if(!drag)return
 label(4)
 target=[Math.max(-1.57,Math.min(1.57,drag[2]+(e.clientY-drag[1])*.009)),drag[3]+(e.clientX-drag[0])*.012,0]
 request()
 }
 stage.onlostpointercapture=()=>{drag=null}
 stage.onkeydown=e=>{
 if(!e.key.startsWith('Arrow'))return
 e.preventDefault();label(4);target[/Left|Right/.test(e.key)?1:0]+=/Left|Up/.test(e.key)?-.24:.24;request()
 }
 canvas.onwebglcontextlost=e=>{e.preventDefault();photo.hidden=false;canvas.hidden=true;buttons[3].hidden=true;draw=null;cancelAnimationFrame(frame);frame=0;choose(0);$('aside').textContent='Choose a view'}
 canvas.onwebglcontextrestored=()=>{canvas.hidden=false;start()}
}
start().catch(console.error)

// The homepage drives the same WebGL scene as the standalone viewer.
if(location.hash==='#embed'){
 const ready=()=>parent.postMessage({type:'viewer-ready',live:!!draw&&!canvas.hidden},location.origin)
 window.addEventListener('message',e=>{
   if(e.source!==parent||e.origin!==location.origin)return
   const {type,value}=e.data||{}
   if(type==='ping'){ready();return}
   if(!Number.isFinite(value))return
   if(type==='drag')target[1]+=value
   else if(type==='turn'){
     const i=value<1?0:1
     const t=Math.min(1,Math.max(0,(value-i-.09)/.82))
     const ease=t*t*(3-2*t)
     target=views[i].map((v,k)=>v+(views[i+1][k]-v)*ease)
     target[1]+=Math.round((angle[1]-target[1])/(2*Math.PI))*2*Math.PI
   }
   request()
 })
 canvas.addEventListener('webglcontextlost',ready)
}
