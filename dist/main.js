import * as THREE from './vendor/three.module.js';
import {SavannaGame,SPECIES,terrainHeight,grassPatches,inCover,randomGenerator,clamp,distance} from './core.js';

const $=id=>document.getElementById(id);
const game=new SavannaGame();
const rnd=randomGenerator(715);
const rand=(a,b)=>a+rnd()*(b-a);
const canvas=$('world');
let renderer;
try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});}catch(e){$('error').classList.remove('hidden');$('error').textContent='Não foi possível iniciar o 3D. Abra este jogo no Chrome, Edge ou Firefox com a aceleração gráfica ativada.';throw e;}
renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.13;
const scene=new THREE.Scene();
scene.fog=new THREE.FogExp2(0xc4b68d,.0044);
const camera=new THREE.PerspectiveCamera(52,innerWidth/innerHeight,.1,850);
const hemi=new THREE.HemisphereLight(0xd9e6e6,0x796144,2.1);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xffd5a0,3.3);sun.position.set(-85,90,-115);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-55,right:55,top:55,bottom:-55,near:1,far:280});sun.shadow.bias=-.0005;sun.shadow.normalBias=.035;sun.shadow.radius=3;scene.add(sun,sun.target);
const skyGeo=new THREE.SphereGeometry(650,32,24);
const sky=new THREE.Mesh(skyGeo,new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{topColor:{value:new THREE.Color('#758f92')},horizonColor:{value:new THREE.Color('#e2c590')},sunDir:{value:new THREE.Vector3(-.5,.29,-.8).normalize()}},vertexShader:'varying vec3 vDir; void main(){vDir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 vDir; uniform vec3 topColor; uniform vec3 horizonColor; uniform vec3 sunDir; void main(){vec3 d=normalize(vDir); float t=pow(max(d.y,0.),.55); vec3 col=mix(horizonColor,topColor,t); float s=max(dot(d,sunDir),0.); col+=vec3(1.,.7,.35)*pow(s,40.)*.23; col+=vec3(1.9,1.5,.9)*smoothstep(.9995,.9998,s); gl_FragColor=vec4(col,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));scene.add(sky);

const sphereGeo=new THREE.SphereGeometry(1,16,12);
const detailSphere=new THREE.SphereGeometry(1,12,8);
const materialCache=new Map();
function mat(color,roughness=1){const key=color+'-'+roughness;if(!materialCache.has(key))materialCache.set(key,new THREE.MeshStandardMaterial({color,roughness}));return materialCache.get(key);}
function ellipsoid(parent,material,pos,scale,geo=sphereGeo){const m=new THREE.Mesh(geo,typeof material==='number'||typeof material==='string'?mat(material):material);m.position.set(...pos);m.scale.set(...scale);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
function branch(parent,a,b,r1,r2,material,sides=7){const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),delta=end.clone().sub(start);const m=new THREE.Mesh(new THREE.CylinderGeometry(r2,r1,delta.length(),sides),typeof material==='number'?mat(material):material);m.position.copy(start.add(end).multiplyScalar(.5));m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
function furTexture(kind){
  const c=document.createElement('canvas');c.width=512;c.height=256;const ctx=c.getContext('2d');
  ctx.fillStyle=kind==='zebra'?'#e6dfcd':kind==='giraffe'?'#d8b679':kind==='lion'?'#bf945a':'#b5966c';ctx.fillRect(0,0,512,256);
  if(kind==='zebra'){ctx.fillStyle='#292b28';for(let i=0;i<30;i++){const x=i*19;ctx.beginPath();for(let y=0;y<=256;y+=8){const xx=x+Math.sin(y*.027+i)*12+Math.sin(y*.066+i)*4;y===0?ctx.moveTo(xx,y):ctx.lineTo(xx,y);}for(let y=256;y>=0;y-=8)ctx.lineTo(x+8+Math.sin(y*.027+i)*12+Math.sin(y*.066+i)*4,y);ctx.fill();}}
  if(kind==='giraffe'){ctx.fillStyle='#8c582b';for(let row=0;row<6;row++)for(let col=0;col<12;col++){let x=col*47+(row%2)*22,y=row*51;ctx.beginPath();for(let j=0;j<6;j++){const a=j/6*Math.PI*2,px=x+Math.cos(a)*rand(17,22),py=y+Math.sin(a)*rand(18,24);j?ctx.lineTo(px,py):ctx.moveTo(px,py);}ctx.closePath();ctx.fill();}}
  if(kind==='hyena'){ctx.fillStyle='#554933';for(let i=0;i<90;i++){ctx.beginPath();ctx.ellipse(rand(0,512),rand(0,256),rand(2,5),rand(3,6),rand(0,6.28),0,Math.PI*2);ctx.fill();}}
  for(let i=0;i<12000;i++){const v=rnd()>.5?255:30;ctx.strokeStyle=`rgba(${v},${v},${v},${rand(.015,.075)})`;const x=rand(0,512),y=rand(0,256);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+rand(-.5,.5),y+rand(1,3));ctx.stroke();}
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;return tex;
}
const coats={lion:new THREE.MeshStandardMaterial({map:furTexture('lion'),roughness:1}),zebra:new THREE.MeshStandardMaterial({map:furTexture('zebra'),roughness:1}),giraffe:new THREE.MeshStandardMaterial({map:furTexture('giraffe'),roughness:1}),hyena:new THREE.MeshStandardMaterial({map:furTexture('hyena'),roughness:1}),gazelle:mat(0xb98e54),buffalo:mat(0x45453a),crocodile:mat(0x565c3d)};

function createAnimal(kind){
  const root=new THREE.Group(),body=new THREE.Group();root.add(body);const coat=coats[kind],isLion=kind==='lion',giraffe=kind==='giraffe',gazelle=kind==='gazelle',zebra=kind==='zebra',buffalo=kind==='buffalo',hyena=kind==='hyena',croc=kind==='crocodile';
  const legs=[],tail=new THREE.Group(),head=new THREE.Group();
  if(croc){
    ellipsoid(body,coat,[0,.32,0],[.55,.3,1.6]);ellipsoid(body,coat,[0,.27,-1.5],[.38,.18,.9]);ellipsoid(body,0x71734c,[0,.19,-1.8],[.4,.1,.8]);
    for(let i=0;i<9;i++)for(let side=-1;side<=1;side++)ellipsoid(body,0x3c442c,[side*.25,.59-i*.012,.9-i*.25],[.1,.1,.15],detailSphere);
    for(let side of [-1,1]){ellipsoid(body,0xa9984e,[side*.28,.47,-1.58],[.09,.06,.08]);ellipsoid(body,0x111b10,[side*.29,.5,-1.61],[.028,.03,.025]);}
    for(let z of [-.8,.75])for(let side of [-1,1]){branch(body,[side*.4,.3,z],[side*.85,.12,z+.35],.14,.09,coat);ellipsoid(body,coat,[side*.88,.1,z+.2],[.22,.08,.22]);}
    tail.position.set(0,.3,1.2);body.add(tail);branch(tail,[0,0,0],[.3,-.12,2.3],.33,.018,coat,10);
    return{root,body,head,legs,tail,kind};
  }
  const legLength=giraffe?2.1:gazelle?1.05:zebra?1.05:buffalo?.94:hyena?.75:.82;
  const bodyY=legLength+.46,bodyLength=gazelle?.91:buffalo?1.24:1.05;
  ellipsoid(body,coat,[0,bodyY,0],[buffalo?.75:gazelle?.37:.52,buffalo?.72:gazelle?.4:.51,bodyLength]);
  ellipsoid(body,coat,[0,bodyY+.04,-.64],[gazelle?.34:.53,gazelle?.48:.61,.55]);
  ellipsoid(body,coat,[0,bodyY,.7],[gazelle?.32:.48,.47,.47]);
  if(isLion||gazelle||hyena)ellipsoid(body,isLion?0xcaa875:0xd5c1a0,[0,bodyY-.24,0],[gazelle?.3:.43,.23,.78]);
  for(let front of [true,false])for(let side of [-1,1]){
    const pivot=new THREE.Group();pivot.position.set(side*(gazelle?.29:buffalo?.5:.39),bodyY-.12,front?-.67:.7);body.add(pivot);
    const upper=gazelle?.095:buffalo?.21:isLion?.17:.13,lower=gazelle?.06:buffalo?.13:isLion?.105:.085;
    branch(pivot,[0,0,0],[side*.02,-legLength*.55,front?.06:-.18],upper,lower*1.25,coat,10);
    ellipsoid(pivot,coat,[side*.02,-legLength*.55,front?.06:-.18],[lower*1.25,lower*1.7,lower*1.2]);
    branch(pivot,[side*.02,-legLength*.55,front?.06:-.18],[0,-legLength-.15,0],lower,lower*.8,coat,10);
    ellipsoid(pivot,isLion?coat:0x37362b,[0,-legLength-.2,-.06],[isLion?.19:lower*1.25,.11,isLion?.26:.16]);
    if(isLion)for(let t=-1;t<=1;t++)ellipsoid(pivot,0xb49664,[t*.075,-legLength-.18,-.22],[.05,.06,.08],detailSphere);
    pivot.userData={side,front};legs.push(pivot);
  }
  let headY=bodyY+.35,headZ=-1.25;
  if(giraffe){branch(body,[0,bodyY,-.65],[0,bodyY+2.05,-1.35],.42,.23,coat,12);headY=bodyY+2.15;headZ=-1.52;}
  else if(zebra||gazelle){const neck=new THREE.Mesh(new THREE.CylinderGeometry(gazelle?.19:.27,gazelle?.27:.4,gazelle?.85:.9,12),coat);neck.position.set(0,bodyY+.4,-.83);neck.rotation.x=-.36;body.add(neck);neck.castShadow=true;headY+=.43;headZ=-1.15;}
  head.position.set(0,headY,headZ);body.add(head);
  if(isLion){
    ellipsoid(body,0x77512e,[0,bodyY+.23,-1.03],[.79,.86,.67]);
    const tuftGeometry=new THREE.ConeGeometry(.095,.35,5); for(let i=0;i<200;i++){const a=rand(0,Math.PI*2),rad=rand(.65,.8),yy=Math.cos(a)*rad,xx=Math.sin(a)*rad;const shade=[0x65472d,0x795232,0x886039,0x9e7244,0x6b492f][i%5];const tuft=new THREE.Mesh(tuftGeometry,mat(shade));tuft.position.set(xx,bodyY+.24+yy,-1.12+rand(-.32,.3));tuft.rotation.set(rand(-.4,.4),0,-a);tuft.scale.setScalar(rand(.7,1.1));tuft.castShadow=true;body.add(tuft);}
  }
  ellipsoid(head,coat,[0,0,0],[gazelle?.2:buffalo?.45:.33,gazelle?.25:buffalo?.39:.34,zebra?.47:buffalo?.49:.37]);
  const muzzleZ=isLion?-.28:zebra?-.39:gazelle?-.3:buffalo?-.38:hyena?-.35:-.35;
  ellipsoid(head,isLion?0xd3b787:zebra?0x77715f:gazelle?0xd6c49b:coat,[0,-.12,muzzleZ],[isLion?.29:buffalo?.37:.22,isLion?.18:.2,isLion?.26:.33]);
  if(isLion){for(let side of [-1,1]){ellipsoid(head,0xdcc69e,[side*.12,-.09,-.47],[.14,.12,.13]);for(let j=0;j<3;j++)ellipsoid(head,0x5c4c38,[side*(.11+j*.035),-.1,-.579+j*.012],[.009,.009,.009],detailSphere);}}
  ellipsoid(head,0x302a21,[0,isLion?-.035:-.15,muzzleZ-(isLion?.25:.27)],[isLion?.115:buffalo?.27:.15,.075,.075]);
  for(let side of [-1,1]){
    const ear=ellipsoid(head,coat,[side*(gazelle?.22:.29),.28,.02],[gazelle?.19:isLion?.16:.14,gazelle?.085:isLion?.19:.22,.085]);ear.rotation.z=side*(gazelle?-.2:-.35);
    ellipsoid(head,isLion?0x69503c:0x9f8b6b,[side*(gazelle?.23:.3),.29,-.05],[gazelle?.12:.09,.1,.026]);
    ellipsoid(head,0x332e20,[side*(gazelle?.17:buffalo?.36:.265),.06,-.23],[.075,.061,.05]);
    ellipsoid(head,0xc6a45c,[side*(gazelle?.18:buffalo?.37:.278),.066,-.267],[.039,.035,.023]);
    ellipsoid(head,0x11170d,[side*(gazelle?.18:buffalo?.37:.282),.066,-.284],[.018,.028,.009]);
    if(gazelle){branch(head,[side*.11,.2,0],[side*.14,.66,.12],.07,.035,0x38342b);branch(head,[side*.14,.66,.12],[side*.15,.95,.02],.035,.006,0x38342b);}
    if(buffalo){branch(head,[side*.23,.26,.04],[side*.77,.14,-.04],.18,.1,0x8a8670);branch(head,[side*.77,.14,-.04],[side*.92,.4,-.06],.1,.02,0x8a8670);}
    if(giraffe){branch(head,[side*.14,.2,.12],[side*.16,.62,.14],.05,.035,coat);ellipsoid(head,0x5a422e,[side*.16,.64,.14],[.07,.075,.07]);}
  }
  if(zebra||hyena){for(let i=0;i<12;i++)ellipsoid(body,0x37382d,[0,bodyY+.45+i*.028,-.4-i*.065],[.055,.16,.07],detailSphere);}
  if(gazelle){for(let side of [-1,1])ellipsoid(body,0x4e3823,[side*.344,bodyY-.11,.04],[.027,.075,.73]);}
  tail.position.set(0,bodyY+.1,bodyLength*.9);body.add(tail);
  if(isLion){branch(tail,[0,0,0],[.1,-.35,.6],.06,.046,coat);branch(tail,[.1,-.35,.6],[.3,-.12,1.18],.046,.028,coat);ellipsoid(tail,0x5e4129,[.31,-.1,1.2],[.12,.12,.2]);}
  else{branch(tail,[0,0,0],[.04,-.65,.2],.045,.024,coat);ellipsoid(tail,0x423d2e,[.04,-.7,.2],[.085,.18,.08]);}
  return{root,body,head,legs,tail,kind,headY};
}

// A continuous, softly rolling terrain, with vertex-colored earth and a shallow waterhole.
const groundGeo=new THREE.PlaneGeometry(560,560,160,160);groundGeo.rotateX(-Math.PI/2);
const pos=groundGeo.attributes.position,colors=[];const col=new THREE.Color();
for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i);pos.setY(i,terrainHeight(x,z));const noise=Math.sin(x*.08)*Math.cos(z*.055)*.5+.5;col.setHSL(.115+noise*.025,.24+noise*.11,.14+noise*.075+rand(-.012,.012));colors.push(col.r,col.g,col.b);}
groundGeo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));groundGeo.computeVertexNormals();const ground=new THREE.Mesh(groundGeo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}));ground.receiveShadow=true;scene.add(ground);
const water=new THREE.Mesh(new THREE.CircleGeometry(1,72),new THREE.MeshStandardMaterial({color:0x758171,roughness:.25,metalness:.36,transparent:true,opacity:.85}));water.rotation.x=-Math.PI/2;water.scale.set(18,10.8,1);water.position.set(76,.08,30);water.receiveShadow=true;scene.add(water);

// Thin curved blades are instanced: plentiful cover without thousands of draw calls.
function createGrass(){
  const verts=[],inds=[];
  for(let blade=0;blade<5;blade++){
    const angle=blade/5*Math.PI*2,x=Math.sin(angle)*.18,z=Math.cos(angle)*.18,w=.04+rand(0,.02),h=rand(.5,.95),dx=Math.cos(angle)*w,dz=Math.sin(angle)*w;const base=verts.length/3;
    verts.push(x-dx,0,z-dz,x+dx,0,z+dz,x-dx*.7+.1,h*.55,z-dz*.7,x+dx*.7+.1,h*.55,z+dz*.7,x+.24,h,z+.04);
    inds.push(base,base+1,base+2,base+1,base+3,base+2,base+2,base+3,base+4);
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geo.setIndex(inds);geo.computeVertexNormals();
  const grassMat=new THREE.MeshStandardMaterial({color:0xd0bd77,side:THREE.DoubleSide,roughness:1});
  grassMat.onBeforeCompile=shader=>{shader.uniforms.uTime={value:0};grassMat.userData.shader=shader;shader.vertexShader='uniform float uTime;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n transformed.x += sin(uTime * 1.2 + instanceMatrix[3].x * .3 + instanceMatrix[3].z * .13) * .09 * position.y * position.y;');};
  const count=25000,inst=new THREE.InstancedMesh(geo,grassMat,count),dummy=new THREE.Object3D();let n=0;
  for(let i=0;i<count;i++){let x,z,tall=false;if(i<13000){x=rand(-160,160);z=rand(-170,145);}else{const patch=grassPatches[i%grassPatches.length],a=rand(0,6.28),r=Math.sqrt(rnd())*patch.r;x=patch.x+Math.cos(a)*r;z=patch.z+Math.sin(a)*r;tall=true;}if(Math.hypot((x-76)/21,(z-30)/14)<1)continue;const h=tall?rand(.95,1.65):rand(.25,.65);dummy.position.set(x,terrainHeight(x,z),z);dummy.rotation.set(0,rand(0,6.28),0);dummy.scale.set(rand(.7,1.25),h,rand(.7,1.25));dummy.updateMatrix();inst.setMatrixAt(n,dummy.matrix);col.setHSL(rand(.12,.17),rand(.22,.4),rand(.35,.51));inst.setColorAt(n,col);n++;}
  inst.count=n;inst.receiveShadow=true;scene.add(inst);return grassMat;
}
const grassMat=createGrass();
const trees=[];
function acacia(x,z,scale=1){
  const g=new THREE.Group();g.position.set(x,terrainHeight(x,z),z);g.scale.setScalar(scale);scene.add(g);const bark=mat(0x595444),leaves=[mat(0x5f6540),mat(0x686b43),mat(0x70744a),mat(0x535e3c)];
  branch(g,[0,0,0],[.3,3.3,0],.42,.23,bark,9);branch(g,[.3,3.3,0],[-1.1,5.9,.2],.23,.09,bark);branch(g,[.2,2.6,0],[2.3,5.2,.7],.25,.08,bark);
  for(let i=0;i<9;i++){const a=i/9*6.28,r=rand(1.5,3.8),tx=Math.cos(a)*r,tz=Math.sin(a)*r,ty=rand(5.7,6.6);branch(g,[i%2?-.6:1.4,4.8,.3],[tx,ty,tz],.1,.025,bark,6);ellipsoid(g,leaves[i%4],[tx,ty,tz],[rand(1.7,2.4),rand(.4,.65),rand(1.4,2.1)],detailSphere);for(let j=0;j<3;j++)ellipsoid(g,leaves[(i+j)%4],[tx+rand(-1.5,1.5),ty+rand(-.1,.3),tz+rand(-1.3,1.3)],[rand(.7,1.25),rand(.3,.55),rand(.7,1.2)],detailSphere);}
  trees.push(g);game.obstacles.push({x,z,r:.5*scale});
}
[[19,-18,1.6],[-29,-47,1.3],[61,-51,1.8],[-64,2,1.5],[-96,-71,1.7],[99,-124,1.6],[-11,-112,1.9],[49,79,1.2],[-45,93,1.6],[101,40,1.9],[-110,62,1.6],[19,-164,1.6],[144,-60,1.8]].forEach(a=>acacia(...a));
for(let i=0;i<13;i++){const a=rand(0,6.28),r=rand(170,250);acacia(Math.cos(a)*r,Math.sin(a)*r,rand(.9,1.6));}
const rockGeo=new THREE.DodecahedronGeometry(1,1);const rockMat=mat(0x888475);
for(let i=0;i<72;i++){const x=rand(-175,175),z=rand(-170,165);if(Math.hypot(x,z)<18)continue;const s=rand(.25,1.5);const rock=new THREE.Mesh(rockGeo,rockMat);rock.position.set(x,terrainHeight(x,z)+s*.2,z);rock.scale.set(s,s*.55,s*.8);rock.rotation.set(rand(-.2,.2),rand(0,6.28),rand(-.2,.2));rock.castShadow=true;rock.receiveShadow=true;scene.add(rock);if(s>1)game.obstacles.push({x,z,r:s*.65});}
for(let i=0;i<18;i++){const a=i/18*6.28,r=rand(320,440),x=Math.sin(a)*r,z=Math.cos(a)*r;const mountain=new THREE.Mesh(new THREE.SphereGeometry(1,20,10),mat(i%2?0x939780:0x9d9d80));mountain.position.set(x,-6,z);mountain.scale.set(rand(45,90),rand(18,47),rand(40,65));scene.add(mountain);}

// Batch static foliage by geometry and material so the savanna stays responsive.
const foliageGroups=new Map();
for(const tree of trees){tree.updateMatrixWorld(true);tree.traverse(mesh=>{if(!mesh.isMesh||mesh.geometry!==detailSphere)return;const key=mesh.material.uuid;if(!foliageGroups.has(key))foliageGroups.set(key,{material:mesh.material,meshes:[]});foliageGroups.get(key).meshes.push(mesh);});}
for(const {material,meshes}of foliageGroups.values()){const inst=new THREE.InstancedMesh(detailSphere,material,meshes.length);meshes.forEach((mesh,i)=>{inst.setMatrixAt(i,mesh.matrixWorld);mesh.removeFromParent();});inst.castShadow=true;inst.receiveShadow=true;scene.add(inst);}

const lion=createAnimal('lion');scene.add(lion.root);lion.root.scale.setScalar(1.16);
const animalModels=new Map();for(const a of game.animals){const model=createAnimal(a.kind);model.root.scale.setScalar(SPECIES[a.kind].size);scene.add(model.root);animalModels.set(a.id,model);}
const dustGeo=new THREE.BufferGeometry(),dustCount=100,dustPositions=new Float32Array(dustCount*3);for(let i=0;i<dustCount;i++){dustPositions[i*3]=rand(-35,35);dustPositions[i*3+1]=rand(.3,6);dustPositions[i*3+2]=rand(-35,35);}dustGeo.setAttribute('position',new THREE.BufferAttribute(dustPositions,3));const dust=new THREE.Points(dustGeo,new THREE.PointsMaterial({color:0xefdaa7,size:.055,transparent:true,opacity:.4,depthWrite:false}));scene.add(dust);

// Sparse distant birds keep the horizon alive without distracting from the hunt.
const birds=[];for(let i=0;i<11;i++){const g=new THREE.Group();const geometry=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-.7,0,0),new THREE.Vector3(0,-.12,0),new THREE.Vector3(.7,0,0)]);g.add(new THREE.Line(geometry,new THREE.LineBasicMaterial({color:0x535c4d})));g.position.set(rand(-80,80),rand(24,48),rand(-140,-80));scene.add(g);birds.push(g);}

const input={forward:false,backward:false,left:false,right:false,sprint:false};let uiCounter=0,lastPhase='intro',lastTime=performance.now(),visualTime=0,started=false;
const lookAt=new THREE.Vector3(),desiredCam=new THREE.Vector3(),smoothedLook=new THREE.Vector3(0,2,0);
camera.position.set(-8,terrainHeight(0,14)+6.4,27);smoothedLook.set(-1,2,-4);
let audioCtx=null,master=null,soundEnabled=false,noiseSource=null,chirpTimer=0;
function setSound(enabled){
  try{if(!audioCtx){audioCtx=new(window.AudioContext||window.webkitAudioContext)();master=audioCtx.createGain();master.gain.value=0;master.connect(audioCtx.destination);const buffer=audioCtx.createBuffer(1,audioCtx.sampleRate*4,audioCtx.sampleRate),data=buffer.getChannelData(0);let value=0;for(let i=0;i<data.length;i++){value=(value+Math.random()*.04-.02)*.992;data[i]=value;}noiseSource=audioCtx.createBufferSource();noiseSource.buffer=buffer;noiseSource.loop=true;const filter=audioCtx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=650;noiseSource.connect(filter);filter.connect(master);noiseSource.start();}audioCtx.resume();soundEnabled=enabled;master.gain.setTargetAtTime(enabled?.2:0,audioCtx.currentTime,.3);$('sound-label').textContent=enabled?'SOM LIGADO':'SOM DESLIGADO';$('sound').setAttribute('aria-label',enabled?'Desativar sons da savana':'Ativar sons da savana');$('sound').title=enabled?'Desativar sons':'Ativar sons';}catch{game.say('O som não está disponível neste navegador.');}
}
function tone(freq,duration,volume=.15,endFreq=freq){if(!soundEnabled||!audioCtx)return;const osc=audioCtx.createOscillator(),gain=audioCtx.createGain();osc.type=freq<150?'triangle':'sine';osc.frequency.setValueAtTime(freq,audioCtx.currentTime);osc.frequency.exponentialRampToValueAtTime(Math.max(1,endFreq),audioCtx.currentTime+duration);gain.gain.setValueAtTime(volume,audioCtx.currentTime);gain.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+duration);osc.connect(gain);gain.connect(master);osc.start();osc.stop(audioCtx.currentTime+duration);}
function updateAudio(dt){if(!soundEnabled)return;chirpTimer-=dt;if(chirpTimer<=0){chirpTimer=rand(3,9);tone(rand(1600,2500),.2,.12,rand(2200,3100));}for(const event of game.events){if(event==='pounce')tone(115,.45,1,38);if(event==='catch')tone(65,.35,1,32);if(event==='hurt')tone(90,.6,.7,35);if(event==='eat')tone(280,.18,.2,440);}game.events.length=0;}

function resetInput(){for(const k in input)input[k]=false;}
function startGame(){if(!started){started=true;game.start();}else game.resume();$('intro').classList.add('hidden');$('hud').classList.remove('hidden');$('pause').classList.remove('hidden');document.body.classList.add('playing');$('start').blur();syncOverlay();}
function restartGame(){resetInput();const wasStarted=started;game.reset();game.start();started=true;for(const [id,model]of animalModels){model.root.visible=true;model.root.rotation.set(0,0,0);model.body.rotation.set(0,0,0);}camera.position.set(0,terrainHeight(0,14)+5.6,26);smoothedLook.set(0,terrainHeight(0,14)+1.7,10);if(!wasStarted)startGame();syncOverlay();}
function syncOverlay(){const paused=game.phase==='paused',dead=game.phase==='dead';$('overlay').classList.toggle('hidden',!paused&&!dead);$('resume').classList.toggle('hidden',dead);$('pause-tips').classList.toggle('hidden',dead);$('overlay-title').textContent=dead?'O ciclo da vida.':'Respire.';$('overlay-kicker').textContent=dead?'SUA HISTÓRIA NA SAVANA':'UM MOMENTO NA SAVANA';$('overlay-text').textContent=dead?`Você sobreviveu por ${formatTime(game.time)} e completou ${game.kills} ${game.kills===1?'caçada':'caçadas'}. Uma nova jornada espera por você.`:'Sua jornada está pausada.';$('restart').textContent=dead?'Viver uma nova jornada':'Começar de novo';$('restart').classList.toggle('primary',dead);$('restart').classList.toggle('secondary',!dead);if(paused)$('resume').focus();if(dead)$('restart').focus();}
function togglePause(){if(game.phase==='playing'){game.pause();resetInput();}else if(game.phase==='paused')game.resume();syncOverlay();}
$('start').addEventListener('click',startGame);$('resume').addEventListener('click',()=>{game.resume();syncOverlay();});$('restart').addEventListener('click',restartGame);$('pause').addEventListener('click',togglePause);$('sound').addEventListener('click',()=>setSound(!soundEnabled));
document.addEventListener('keydown',e=>{const map={KeyW:'forward',ArrowUp:'forward',KeyS:'backward',ArrowDown:'backward',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',ShiftLeft:'sprint',ShiftRight:'sprint'};if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Tab'].includes(e.code)&&e.code!=='Tab'&&game.phase==='playing')e.preventDefault();if(e.code==='Escape'&&!e.repeat){togglePause();return;}if(game.phase!=='playing')return;if(map[e.code])input[map[e.code]]=true;if(!e.repeat){if(e.code==='KeyC')game.toggleCrouch();if(e.code==='Space'){e.preventDefault();game.pounce();}if(e.code==='KeyE')game.eat();}});
document.addEventListener('keyup',e=>{const map={KeyW:'forward',ArrowUp:'forward',KeyS:'backward',ArrowDown:'backward',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',ShiftLeft:'sprint',ShiftRight:'sprint'};if(map[e.code])input[map[e.code]]=false;});
window.addEventListener('blur',()=>{resetInput();if(game.phase==='playing'){game.pause();syncOverlay();}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&game.phase==='playing'){game.pause();resetInput();syncOverlay();}});
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});

function formatTime(s){return `${String(Math.floor(s/60)).padStart(2,'0')}:${String(Math.floor(s%60)).padStart(2,'0')}`;}
function animateModel(model,speed,phase,time,crouched=false,eating=false){
  const abs=Math.abs(speed),running=abs>7,cycle=time*(running?11:7)+phase;
  for(const leg of model.legs){const {front,side}=leg.userData;const offset=running?(front?0:2.2)+(side>0?.55:0):(front?0:Math.PI)+(side>0?Math.PI:0);leg.rotation.x=Math.sin(cycle+offset)*Math.min(abs/9,.85);}
  model.body.position.y=crouched?-.3:Math.sin(cycle*2)*Math.min(abs*.006,.07);
  model.body.rotation.x=crouched?.06:running?Math.sin(cycle)*.035:0;
  model.tail.rotation.y=Math.sin(time*1.7+phase)*.3;
  if(model.head){model.head.rotation.x=eating?.55+Math.sin(time*8)*.05:abs<.2?Math.sin(time*.55+phase)*.05:Math.sin(cycle)*.025;model.head.rotation.y=abs<.2?Math.sin(time*.35+phase)*.08:0;}
}
function renderAnimals(t){
  const p=game.player;lion.root.position.set(p.x,terrainHeight(p.x,p.z),p.z);lion.root.rotation.y=-p.yaw;
  const jump=p.pounce>0?Math.sin((1-p.pounce/.58)*Math.PI)*1.35:0;lion.root.position.y+=jump;
  animateModel(lion,p.speed,0,t,p.crouched,p.eating>0);if(p.pounce>0){lion.body.rotation.x=-.15;for(const leg of lion.legs)leg.rotation.x=leg.userData.front?-.8:.9;}
  for(const a of game.animals){const m=animalModels.get(a.id);m.root.visible=!a.eaten;if(!m.root.visible)continue;m.root.position.set(a.x,terrainHeight(a.x,a.z),a.z);m.root.rotation.y=-a.yaw;if(a.dead){m.body.rotation.z+=(Math.PI/2-m.body.rotation.z)*.15;m.body.position.y=-.3;for(const leg of m.legs)leg.rotation.x=.15;}else{m.body.rotation.z=0;animateModel(m,a.speed,a.phase,t);if(a.state==='idle'&&a.kind!=='giraffe'&&a.kind!=='crocodile')m.head.rotation.x=.2+Math.sin(t*.6+a.phase)*.18;}}
}
function updateCamera(dt,t){
  const p=game.player,base=terrainHeight(p.x,p.z),forward=new THREE.Vector3(Math.sin(p.yaw),0,-Math.cos(p.yaw));
  if(game.phase==='intro'){
    desiredCam.set(-8+Math.sin(t*.08)*1.4,base+5.3,26.5);lookAt.set(-2,base+1.6,-2);
  }else{
    const back=p.crouched?9.5:Math.abs(p.speed)>9?12:10.8;
    desiredCam.set(p.x-forward.x*back,base+(p.crouched?3.4:4.6),p.z-forward.z*back);desiredCam.y=Math.max(desiredCam.y,terrainHeight(desiredCam.x,desiredCam.z)+1.7);
    lookAt.set(p.x+forward.x*5,base+1.8,p.z+forward.z*5);
  }
  camera.position.lerp(desiredCam,1-Math.exp(-dt*4));smoothedLook.lerp(lookAt,1-Math.exp(-dt*6));camera.lookAt(smoothedLook);
  const targetFov=game.phase==='intro'?52:Math.abs(p.speed)>9?60:54;camera.fov+=(targetFov-camera.fov)*Math.min(dt*2,1);camera.updateProjectionMatrix();
  sun.position.set(p.x-85,90,p.z-115);sun.target.position.set(p.x,0,p.z);
}
function updateHUD(){
  const p=game.player;const food=Math.ceil(p.food),energy=Math.ceil(p.energy);$('food-num').textContent=`${food}%`;$('energy-num').textContent=`${energy}%`;$('food-bar').style.width=food+'%';$('energy-bar').style.width=energy+'%';$('food-bar').style.background=food<25?'#d67b52':'#e2b574';$('food-status').textContent=food<25?'Precisa comer logo':food<55?'Hora de procurar uma presa':'Bem alimentado';
  $('movement-status').textContent=p.eating>0?'Alimentando-se':p.pounce>0?'Atacando':p.crouched?'Espreitando':Math.abs(p.speed)>9?'Correndo':Math.abs(p.speed)>1?'Caminhando':'Recuperando energia';
  const day=Math.floor(game.time/240)+1,phase=game.time%240;$('day-label').textContent='DIA '+String(day).padStart(2,'0');$('period').textContent=phase<55?'AMANHECER':phase<150?'SOL ALTO':phase<215?'ENTARDECER':'ÚLTIMA LUZ';$('survived').textContent=formatTime(game.time)+' de sobrevivência';$('hunt-count').textContent=game.kills+' '+(game.kills===1?'CAÇADA':'CAÇADAS');
  const dirs=['N','NE','L','SE','S','SO','O','NO'];$('bearing').textContent=dirs[((Math.round(p.yaw/(Math.PI/4))%8)+8)%8];
  const cover=p.crouched&&inCover(p.x,p.z);$('cover-status').textContent=cover?'ESCONDIDO NO CAPIM':p.crouched?'PASSOS SILENCIOSOS':'CAMPO ABERTO';$('cover-status').style.color=cover?'#dfd6a1':'';
  const target=game.target();$('target').classList.toggle('hidden',!target||!!game.edible());if(target){$('target-name').textContent=SPECIES[target.kind].name;$('target-distance').textContent=Math.round(distance(target,p))+' m';$('target-state').textContent=SPECIES[target.kind].danger?'MANTENHA DISTÂNCIA':target.state==='flee'?'FUGINDO':'TRANQUILA';$('target-state').style.color=target.state==='flee'||SPECIES[target.kind].danger?'#f4bf85':'#e6e6ba';}
  $('prompt').classList.toggle('hidden',!game.edible()||p.eating>0);$('toast').classList.toggle('show',game.messageTime>0);$('toast').textContent=game.message;
  $('objective-text').textContent=game.edible()?'Aperte E para se alimentar da sua presa.':food<30?'Você está com fome. Encontre uma gazela ou zebra.':game.kills>0?'Explore a savana. Economize energia e sobreviva.':target?.state==='flee'?'Corra com Shift. Dê o bote perto da presa.':'Use C para espreitar. Chegue perto de uma gazela.';
}
function animate(now){
  requestAnimationFrame(animate);const dt=Math.min((now-lastTime)/1000,.05);lastTime=now;
  const active=game.phase==='playing'||game.phase==='intro';if(active)visualTime+=dt;
  game.step(dt,input);
  if(game.phase!==lastPhase){syncOverlay();lastPhase=game.phase;}
  if(active){renderAnimals(visualTime);if(grassMat.userData.shader)grassMat.userData.shader.uniforms.uTime.value=visualTime;for(let i=0;i<birds.length;i++){const b=birds[i];b.position.x+=dt*(.9+i*.06);if(b.position.x>150)b.position.x=-150;b.rotation.z=Math.sin(visualTime*2+i)*.08;}dust.position.set(game.player.x,terrainHeight(game.player.x,game.player.z),game.player.z);dust.rotation.y=visualTime*.006;}
  updateCamera(dt,visualTime);
  const daylight=.91+Math.sin(game.time/240*Math.PI*2)*.09;sun.intensity=3.3*daylight;renderer.toneMappingExposure=1.08*daylight;
  if(uiCounter++%5===0)updateHUD();updateAudio(dt);if(!soundEnabled)game.events.length=0;
  renderer.render(scene,camera);
}
renderAnimals(0);updateHUD();renderer.render(scene,camera);$('start').disabled=false;$('start-label').textContent='Entrar na savana';requestAnimationFrame(animate);
