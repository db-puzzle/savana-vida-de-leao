export const SPECIES = {
  gazelle: {name:'Gazela',speed:11.4,food:43,size:.83,huntable:true},
  zebra: {name:'Zebra',speed:10.8,food:60,size:1.12,huntable:true},
  buffalo: {name:'Búfalo',speed:7.4,food:0,size:1.45,danger:true},
  giraffe: {name:'Girafa',speed:8.6,food:0,size:1.4,danger:true},
  hyena: {name:'Hiena',speed:9.5,food:0,size:.8,danger:true},
  crocodile: {name:'Crocodilo',speed:5,food:0,size:1,danger:true}
};
const ANIMAL_SPEED_MULTIPLIER=1.15;
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const angleDelta=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
export const terrainHeight=(x,z)=>{const h=Math.sin(x*.028)*1.8+Math.cos(z*.032)*1.35+Math.sin(x*.065+z*.035)*.55;const pond=Math.hypot((x-76)/22,(z-30)/15);return h*(clamp((pond-.75)/.5,0,1))-.3*(1-clamp((pond-.75)/.5,0,1));};
export const grassPatches=[{x:0,z:-2,r:13},{x:-23,z:-35,r:17},{x:31,z:-60,r:18},{x:-48,z:20,r:17},{x:62,z:39,r:15},{x:-65,z:-100,r:22}];
export function inCover(x,z){return grassPatches.some(p=>Math.hypot(p.x-x,p.z-z)<p.r);}
export function randomGenerator(seed=67){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
export class SavannaGame {
  constructor(seed=43){this.seed=seed;this.obstacles=[];this.reset();}
  reset(){
    this.random=randomGenerator(this.seed);this.player={x:0,z:14,yaw:0,food:90,energy:100,speed:0,crouched:false,pounce:0,cooldown:0,hurt:0,eating:0};
    this.time=0;this.kills=0;this.phase='intro';this.message='';this.messageTime=0;this.events=[];this.animals=[];this.nextId=1;
    const groups=[['gazelle',-4,-17,4],['zebra',19,-42,4],['buffalo',-52,-56,3],['giraffe',63,-92,3],['hyena',-55,53,3],['crocodile',69,25,2],['gazelle',-80,-105,4],['zebra',70,-134,3]];
    for(const[kind,x,z,count]of groups)for(let i=0;i<count;i++)this.spawn(kind,x+(i===0?0:(this.random()-.5)*18),z+(i===0?0:(this.random()-.5)*18));
  }
  spawn(kind,x,z){const a={id:this.nextId++,kind,x,z,homeX:x,homeZ:z,yaw:this.random()*Math.PI*2,state:'idle',alert:0,speed:0,phase:this.random()*6.28,timer:2+this.random()*4,fatigue:0,dead:false,eaten:false,corpseTime:0,respawnAt:0};this.animals.push(a);return a;}
  start(){this.phase='playing';this.say('Siga em frente. As primeiras gazelas estão perto do capim alto.',6);}
  pause(){if(this.phase==='playing')this.phase='paused';}
  resume(){if(this.phase==='paused')this.phase='playing';}
  say(message,seconds=3){this.message=message;this.messageTime=seconds;}
  toggleCrouch(){if(this.phase==='playing'&&this.player.pounce<=0){this.player.crouched=!this.player.crouched;this.player.eating=0;}}
  pounce(){
    const p=this.player;if(this.phase!=='playing'||p.cooldown>0||p.pounce>0||p.eating>0)return false;
    if(p.energy<22){this.say('Recupere a energia antes de dar outro bote.');return false;}
    p.energy-=22;p.pounce=.58;p.cooldown=1.5;p.crouched=false;this.events.push('pounce');return true;
  }
  edible(){return this.animals.find(a=>a.dead&&!a.eaten&&distance(a,this.player)<4.5);}
  eat(){if(this.phase!=='playing')return false;const a=this.edible();if(!a){this.say('Aproxime-se da presa abatida para comer.');return false;}if(this.player.eating>0)return false;this.player.eating=1.7;this.player.crouched=false;this.say('Alimentando-se…',1.7);return true;}
  target(){let best=null;let bestScore=Infinity;for(const a of this.animals){if(a.dead)continue;const d=distance(a,this.player);const angle=Math.abs(angleDelta(Math.atan2(a.x-this.player.x,-(a.z-this.player.z)),this.player.yaw));if(d<64&&angle<.48){const score=d+angle*35;if(score<bestScore){bestScore=score;best=a;}}}return best;}
  step(dt,input={}){
    if(this.phase!=='playing')return;dt=clamp(dt,0,.05);this.time+=dt;this.messageTime=Math.max(0,this.messageTime-dt);
    const p=this.player;p.cooldown=Math.max(0,p.cooldown-dt);p.hurt=Math.max(0,p.hurt-dt);
    const wasPouncing=p.pounce>0;const wasEating=p.eating>0;
    if(wasEating){p.eating=Math.max(0,p.eating-dt);if(p.eating===0){const a=this.edible();if(a){a.eaten=true;a.respawnAt=this.time+70;p.food=clamp(p.food+SPECIES[a.kind].food,0,100);p.energy=clamp(p.energy+16,0,100);this.say('Fome saciada. A jornada continua.',4);this.events.push('eat');}}}
    const moving=!wasEating&&!!(input.forward||input.backward);const sprint=moving&&input.sprint&&!p.crouched&&p.energy>1&&!wasPouncing;
    if(!wasEating){const turning=(input.right?1:0)-(input.left?1:0);p.yaw+=turning*dt*(wasPouncing?.8:sprint?1.45:2.05);}
    const direction=input.backward?-1:1;let speed=wasPouncing?22:wasEating?0:moving?(p.crouched?2.4:sprint?15.5:6.2)*direction:0;
    p.speed+=(speed-p.speed)*Math.min(1,dt*10);p.x+=Math.sin(p.yaw)*p.speed*dt;p.z-=Math.cos(p.yaw)*p.speed*dt;
    const radius=Math.hypot(p.x,p.z);if(radius>181){p.x*=181/radius;p.z*=181/radius;this.say('A savana se estende além. Explore esta região.',2);}
    for(const o of this.obstacles){const d=distance(p,o),r=o.r+1;if(d<r){const dx=d>.001?(p.x-o.x)/d:1,dz=d>.001?(p.z-o.z)/d:0;p.x=o.x+dx*r;p.z=o.z+dz*r;}}
    if(sprint)p.energy=Math.max(0,p.energy-dt*9);else if(!wasPouncing&&!wasEating)p.energy=clamp(p.energy+dt*(moving?5:11),0,100);
    p.food=Math.max(0,p.food-dt*(.18+(sprint?.07:0)));p.pounce=Math.max(0,p.pounce-dt);
    for(const a of this.animals){
      if(a.dead){a.corpseTime+=dt;if(!a.eaten&&a.corpseTime>90){a.eaten=true;a.respawnAt=this.time+40;}if(a.eaten&&this.time>=a.respawnAt&&distance(a,p)>38){a.dead=false;a.eaten=false;a.corpseTime=0;a.x=a.homeX+(this.random()-.5)*15;a.z=a.homeZ+(this.random()-.5)*15;a.state='idle';a.fatigue=0;}continue;}
      const spec=SPECIES[a.kind];const d=distance(a,p);a.timer-=dt;const detect=p.crouched?(inCover(p.x,p.z)?5.2:9):sprint||wasPouncing?27:15;
      if(spec.huntable){
        if(d<detect){a.state='flee';a.alert=4;}else a.alert=Math.max(0,a.alert-dt);
        if(a.state==='flee'){
          a.fatigue=Math.min(1,a.fatigue+dt*.028);const desired=Math.atan2(a.x-p.x,-(a.z-p.z))+Math.sin(this.time*.8+a.id)*.26;a.yaw+=angleDelta(desired,a.yaw)*Math.min(1,dt*3);a.speed=spec.speed*(1-a.fatigue*.3);
          if(d>40&&a.alert<=0){a.state='idle';a.timer=2;a.speed=0;}
        }else{a.fatigue=Math.max(0,a.fatigue-dt*.04);this.wander(a,dt);}
        const aim=Math.abs(angleDelta(Math.atan2(a.x-p.x,-(a.z-p.z)),p.yaw));
        if(wasPouncing&&d<2.9+spec.size*.4&&aim<1.25){a.dead=true;a.state='dead';a.speed=0;a.corpseTime=0;p.pounce=0;p.speed=1;this.kills++;this.say('Boa caçada! Aproxime-se e aperte E para comer.',5);this.events.push('catch');}
      }else{
        const dangerRange=a.kind==='crocodile'?6:a.kind==='hyena'?12:8;
        if(d<dangerRange){a.state='defend';const desired=Math.atan2(p.x-a.x,-(p.z-a.z));a.yaw+=angleDelta(desired,a.yaw)*Math.min(1,dt*2);a.speed=a.kind==='giraffe'?-.8:a.kind==='hyena'?3.6:2.4;
          if(wasPouncing&&a.kind==='hyena'){a.yaw+=Math.PI;a.speed=12;a.timer=5;a.state='scared';this.say('A hiena recuou. Procure uma presa menor.');}
          if(d<2.8+spec.size&&p.hurt<=0){p.food=Math.max(0,p.food-14);p.energy=Math.max(0,p.energy-24);p.hurt=4;const pushX=(p.x-a.x)/(d||1),pushZ=(p.z-a.z)/(d||1);p.x+=pushX*4;p.z+=pushZ*4;this.say('Cuidado! Esse animal sabe se defender.',4);this.events.push('hurt');}
        }else if(a.state==='scared'&&a.timer>0){a.speed=9;}else{this.wander(a,dt);}
      }
      if(!a.dead){a.speed*=ANIMAL_SPEED_MULTIPLIER;a.x+=Math.sin(a.yaw)*a.speed*dt;a.z-=Math.cos(a.yaw)*a.speed*dt;const r=Math.hypot(a.x,a.z);if(r>173){a.yaw=Math.atan2(-a.x,a.z);a.x*=172/r;a.z*=172/r;}}
    }
    if(p.food<=0){this.phase='dead';p.speed=0;this.events.push('death');}
  }
  wander(a,dt){if(a.timer<=0){a.state=this.random()>.55?'walk':'idle';a.timer=3+this.random()*5;const homeDistance=Math.hypot(a.x-a.homeX,a.z-a.homeZ);a.wanderYaw=homeDistance>18?Math.atan2(a.homeX-a.x,-(a.homeZ-a.z)):a.yaw+(this.random()-.5)*2;}if(a.wanderYaw!==undefined)a.yaw+=angleDelta(a.wanderYaw,a.yaw)*Math.min(1,dt);a.speed=a.state==='walk'?(a.kind==='crocodile'?.22:.65):0;}
}
