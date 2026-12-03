/* Động học ngược tay dạng người 3 khớp (Chương 5): định lý cos → θ₃, atan2 → θ₁, chiêu B → θ₂.
   Tìm đủ 4 nghiệm và kiểm tra lại bằng động học thuận. */

/* ---------- động học ngược (tay dạng người, slide NHG 11–13) ---------- */
function isAnthro(){return Math.abs(dh[0].a)<1e-9&&Math.abs(dh[0].al-90)<1e-9&&Math.abs(dh[1].al)<1e-9&&Math.abs(dh[2].al)<1e-9&&Math.abs(dh[1].d)<1e-9&&Math.abs(dh[2].d)<1e-9;}
let sols=[],chosen=-1;
function solveIK(){
  const msg=document.getElementById('ikMsg'),box=document.getElementById('sols'),st=document.getElementById('steps');
  box.innerHTML='';st.innerHTML='';sols=[];
  if(!isAnthro()){msg.className='msg bad';msg.innerHTML='Công thức ở đây dành cho tay dạng người (α₁=90°, các α và d còn lại bằng 0). Bấm “Tay dạng người (VD 4.8)” để dùng.';return;}
  const px=+document.getElementById('px').value,py=+document.getElementById('py').value,pz=+document.getElementById('pz').value;
  const d1=dh[0].d,a2=dh[1].a,a3=dh[2].a;
  target.position.set(px,py,pz);target.visible=true;
  const zp=pz-d1,r=Math.hypot(px,py);
  const c3=(px*px+py*py+zp*zp-a2*a2-a3*a3)/(2*a2*a3);
  const stepsHTML=[
    `Hạ gốc về vai: <code>p'_z = p_z − d₁ = ${pz.toFixed(3)} − ${d1} = ${zp.toFixed(3)}</code>`,
    `Định lý cos cho tam giác vai–khuỷu–đầu tay: ${TX(String.raw`c_3=\dfrac{p_x^2+p_y^2+p_z'^2-a_2^2-a_3^2}{2a_2a_3}=`+TN(c3.toFixed(4)),`c₃ = (pₓ²+p_y²+p'_z² − a₂² − a₃²) / (2a₂a₃) = ${c3.toFixed(4)}`)}`
  ];
  if(Math.abs(c3)>1+1e-9){msg.className='msg bad';msg.innerHTML=`|c₃| = ${Math.abs(c3).toFixed(3)} > 1 nên điểm nằm ngoài vùng làm việc (khoảng cách từ vai phải nằm trong [${Math.abs(a2-a3).toFixed(2)}; ${(a2+a3).toFixed(2)}] m).`;
    st.innerHTML=stepsHTML.map(s=>`<li>${s}</li>`).join('');return;}
  const s3a=Math.sqrt(Math.max(0,1-c3*c3));
  stepsHTML.push(`<code>s₃ = ±√(1 − c₃²) = ±${s3a.toFixed(4)}</code>, nên <code>θ₃ = atan2(s₃, c₃) = ±${(Math.atan2(s3a,c3)/D).toFixed(2)}°</code>`);
  stepsHTML.push(`Xoay đế hướng về điểm đích: <code>θ₁ = atan2(p_y, pₓ) = ${(Math.atan2(py,px)/D).toFixed(2)}°</code> hoặc quay ngược <code>θ₁ + 180°</code>`);
  stepsHTML.push(`Chiêu B (hệ dạng xoay): <code>θ₂ = atan2(p'_z, ±r) − atan2(a₃s₃, a₂ + a₃c₃)</code>, với <code>r = √(pₓ²+p_y²) = ${r.toFixed(4)}</code>`);
  stepsHTML.push('Kiểm tra: thay từng nghiệm vào ⁰T₃ phải ra đúng p (cột “sai số” bên trên).');
  for(const back of [false,true])for(const sg of [1,-1]){
    const s3=sg*s3a,t3=Math.atan2(s3,c3);
    const t1=back?Math.atan2(-py,-px):Math.atan2(py,px);
    const t2=Math.atan2(zp,back?-r:r)-Math.atan2(a3*s3,a2+a3*c3);
    const q=[wrap(t1/D),wrap(t2/D),wrap(t3/D)];
    const {Ts}=fk(q);const e=O(Ts[3]).distanceTo(new THREE.Vector3(px,py,pz));
    // khuỷu trên/dưới: so độ cao khuỷu với đường thẳng vai → đầu tay
    const sh=O(Ts[1]),el=O(Ts[2]),tp=O(Ts[3]);const dir=new THREE.Vector3().subVectors(tp,sh);
    const tt=dir.lengthSq()>1e-12?new THREE.Vector3().subVectors(el,sh).dot(dir)/dir.lengthSq():0;
    const onLine=sh.clone().addScaledVector(dir,tt);const up=el.z>=onLine.z-1e-9;
    const floor=Math.min(el.z,tp.z)<-1e-6;
    sols.push({q,e,floor,name:`${back?'Vai quay ngược':'Vai hướng tới'} · khuỷu ${up?'trên':'dưới'}`});
  }
  msg.className='msg ok';msg.textContent=`Tìm được ${sols.length} nghiệm. Bấm vào từng nghiệm để xem cánh tay di chuyển tới.`;
  box.innerHTML=sols.map((s,i)=>`<button class="sol" data-i="${i}" aria-pressed="false"><strong>${i+1}. ${s.name}</strong>θ = (${s.q.map(v=>v.toFixed(1)).join('°, ')}°)<br>sai số FK: ${s.e.toExponential(1)} m${s.floor?'<br><span style="color:var(--bad)">khâu xuyên xuống dưới sàn, robot thật không làm được</span>':''}</button>`).join('');
  box.querySelectorAll('.sol').forEach(b=>b.addEventListener('click',()=>pick(+b.dataset.i)));
  st.innerHTML=stepsHTML.map(s=>`<li>${s}</li>`).join('');
  pick(0);
}
/* ---------- chương 5: khối vuông đích kéo thả + vùng làm việc + giải thích động học ngược ---------- */
let cubeOn=false,cubeLock=false,cubeCamDone=false;
const cubeGrp=new THREE.Group();cubeGrp.visible=false;scene.add(cubeGrp);
renderer.localClippingEnabled=true;
const floorClip=[new THREE.Plane(new THREE.Vector3(0,0,1),0)];
const cube=new THREE.Mesh(new THREE.BoxGeometry(0.05,0.05,0.05),new THREE.MeshStandardMaterial({color:0x2f9e44,roughness:.4,metalness:.1}));
cube.add(new THREE.LineSegments(new THREE.EdgesGeometry(cube.geometry),new THREE.LineBasicMaterial({color:0x1b1f24})));
cubeGrp.add(cube);
// vùng làm việc: vỏ cầu tâm vai, bán kính ngoài a2+a3 (xanh) và trong |a2-a3| (đỏ), phần dưới sàn bị cắt
const wsGrp=new THREE.Group();cubeGrp.add(wsGrp);
const wsOut=new THREE.Mesh(new THREE.SphereGeometry(1,48,32),new THREE.MeshBasicMaterial({color:0x2f9e44,transparent:true,opacity:.09,depthWrite:false,side:THREE.DoubleSide,clippingPlanes:floorClip}));
const wsIn=new THREE.Mesh(new THREE.SphereGeometry(1,32,20),new THREE.MeshBasicMaterial({color:0xe03131,transparent:true,opacity:.22,depthWrite:false,side:THREE.DoubleSide,clippingPlanes:floorClip}));
wsGrp.add(wsOut,wsIn);
function ring(col){const pts=[];for(let k=0;k<=96;k++){const a=2*Math.PI*k/96;pts.push(new THREE.Vector3(Math.cos(a),Math.sin(a),0));}
  return new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:col,transparent:true,opacity:.7}));}
const ringEq=ring(0x2f9e44),ringFloor=ring(0x2f9e44),ringMer=ring(0x2f9e44);ringMer.rotation.x=Math.PI/2;
ringMer.material=new THREE.LineBasicMaterial({color:0x2f9e44,transparent:true,opacity:.45,clippingPlanes:floorClip});
wsGrp.add(ringEq,ringFloor,ringMer);
// đường phụ giải thích: chân điểm trên sàn, r, cung θ1, đoạn vai → điểm (ρ)
function dLine(col,dash){const m=dash?new THREE.LineDashedMaterial({color:col,dashSize:.02,gapSize:.014,depthTest:false}):new THREE.LineBasicMaterial({color:col,depthTest:false});
  const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3(0,0,1e-3)]),m);l.renderOrder=3;cubeGrp.add(l);return l;}
const lnDrop=dLine(0x5c6b7a,true),lnR=dLine(0x0b6bcb,false),lnRho=dLine(0xd9480f,true),lnArc=dLine(0x7048e8,false),lnPz=dLine(0x5c6b7a,true);
function setLine(l,pts){l.geometry.dispose();l.geometry=new THREE.BufferGeometry().setFromPoints(pts);if(l.material.isLineDashedMaterial)l.computeLineDistances();}
function txtSprite(){const c=document.createElement('canvas');c.width=512;c.height=88;const tex=new THREE.CanvasTexture(c);
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,depthTest:false,sizeAttenuation:false}));s.renderOrder=4;s.scale.set(0.055*512/88,0.055,1);s.userData={c,tex,t:''};return s;}
function setTxt(s,t,col,bg){if(s.userData.t===t+col)return;s.userData.t=t+col;const g=s.userData.c.getContext('2d');g.clearRect(0,0,512,88);
  g.font='600 38px IBM Plex Mono, monospace';const w=Math.min(504,g.measureText(t).width+34);
  if(bg){g.fillStyle=bg;g.beginPath();g.roundRect?g.roundRect(256-w/2,8,w,72,16):g.rect(256-w/2,8,w,72);g.fill();}
  g.fillStyle=col;g.textAlign='center';g.textBaseline='middle';g.fillText(t,256,45);s.userData.tex.needsUpdate=true;}
const lbCube=txtSprite(),lbT1=txtSprite(),lbRho=txtSprite();lbT1.scale.multiplyScalar(.75);lbRho.scale.multiplyScalar(.75);cubeGrp.add(lbCube,lbT1,lbRho);
let tc=null;
if(THREE.TransformControls){tc=new THREE.TransformControls(camera,canvas);tc.setMode('translate');tc.setSpace('world');tc.setSize(1.15);tc.attach(cube);scene.add(tc);tc.visible=false;tc.enabled=false;
  tc.addEventListener('dragging-changed',e=>{controls.enabled=!e.value;if(!e.value&&document.getElementById('cubeFollow').checked)cubeFollow(true);});
  tc.addEventListener('objectChange',()=>{if(cube.position.z<0)cube.position.z=0;cubeMoved(true);});}

const TX=(t,alt)=>{try{return window.katex?katex.renderToString(t,{throwOnError:true,strict:"ignore"}):`<code>${alt}</code>`}catch(e){return `<code>${alt}</code>`}};
const TN=v=>String(v).replace(/[.,]/,"{,}");
const c3f=(v,n=3)=>(Math.abs(v)<5e-4?0:v).toFixed(n).replace('.',',');
function ikParts(p){const d1=dh[0].d,a2=dh[1].a,a3=dh[2].a;const r=Math.hypot(p.x,p.y),zp=p.z-d1,rho=Math.hypot(r,zp);
  const c3=(rho*rho-a2*a2-a3*a3)/(2*a2*a3);return {d1,a2,a3,r,zp,rho,c3,lo:Math.abs(a2-a3),hi:a2+a3,ok:Math.abs(c3)<=1+1e-9&&p.z>=-1e-9};}
function ikAll(p){const k=ikParts(p);if(Math.abs(k.c3)>1+1e-9)return [];const s3a=Math.sqrt(Math.max(0,1-k.c3*k.c3)),out=[];
  for(const back of [false,true])for(const sg of [1,-1]){const s3=sg*s3a;const t1=back?Math.atan2(-p.y,-p.x):Math.atan2(p.y,p.x);
    const t2=Math.atan2(k.zp,back?-k.r:k.r)-Math.atan2(k.a3*s3,k.a2+k.a3*k.c3);out.push([wrap(t1/D),wrap(t2/D),wrap(Math.atan2(s3,k.c3)/D)]);}
  return out;}
function cubeWS(){const k=ikParts(cube.position);const sh=new THREE.Vector3(0,0,k.d1);
  wsOut.position.copy(sh);wsOut.scale.setScalar(k.hi);wsIn.position.copy(sh);wsIn.scale.setScalar(Math.max(k.lo,1e-3));wsIn.visible=k.lo>1e-3;
  ringEq.position.copy(sh);ringEq.scale.setScalar(k.hi);ringMer.position.copy(sh);ringMer.scale.setScalar(k.hi);
  const rf=k.hi*k.hi-k.d1*k.d1;ringFloor.visible=rf>0;if(rf>0)ringFloor.scale.setScalar(Math.sqrt(rf));ringFloor.position.set(0,0,0.001);
  wsGrp.visible=document.getElementById('cubeWs').checked;}
function cubeMoved(fromDrag){const p=cube.position,k=ikParts(p);
  if(fromDrag){cubeLock=true;['x','y','z'].forEach(a=>document.getElementById('p'+a).value=+p[a].toFixed(3));cubeLock=false;}
  cube.material.color.set(k.ok?0x2f9e44:0xe03131);
  const foot=new THREE.Vector3(p.x,p.y,0.001),sh=new THREE.Vector3(0,0,k.d1),t1=Math.atan2(p.y,p.x);
  setLine(lnDrop,[p.clone(),foot]);setLine(lnR,[new THREE.Vector3(0,0,0.001),foot]);setLine(lnRho,[sh,p.clone()]);
  setLine(lnPz,[sh,new THREE.Vector3(p.x,p.y,k.d1)]);
  const arc=[],R=Math.min(0.12,Math.max(0.05,k.r*0.6));for(let i=0;i<=40;i++){const a=t1*i/40;arc.push(new THREE.Vector3(R*Math.cos(a),R*Math.sin(a),0.002));}setLine(lnArc,arc);
  lbT1.position.set((R+.05)*Math.cos(t1/2),(R+.05)*Math.sin(t1/2),0.02);setTxt(lbT1,`θ₁=${c3f(t1/D,0)}°`,'#7048e8','rgba(255,255,255,.85)');
  lbRho.position.copy(sh).lerp(p,.5).add(new THREE.Vector3(0,0,.035));setTxt(lbRho,`ρ=${c3f(k.rho,2)}`,'#d9480f','rgba(255,255,255,.85)');
  lbCube.position.copy(p).add(new THREE.Vector3(0,0,.12));setTxt(lbCube,`(${c3f(p.x,2)}; ${c3f(p.y,2)}; ${c3f(p.z,2)})`,k.ok?'#1b6b2c':'#c92a2a','rgba(255,255,255,.9)');
  cubeWS();cubeInfo(k,p);if(fromDrag&&document.getElementById('cubeFollow').checked)cubeFollow(false);}
function cubeInfo(k,p){const el=document.getElementById('cubeInfo');
  let st=k.ok?'<span class="ok">✓ Trong vùng làm việc, có nghiệm</span>':p.z<-1e-9?'<span class="bad">✗ Dưới sàn</span>':k.rho>k.hi?`<span class="bad">✗ Quá xa vai: ρ = ${c3f(k.rho)} &gt; a₂ + a₃ = ${c3f(k.hi,2)}</span>`:`<span class="bad">✗ Quá gần vai: ρ = ${c3f(k.rho)} &lt; |a₂ − a₃| = ${c3f(k.lo,2)}</span>`;
  const s3a=Math.sqrt(Math.max(0,1-k.c3*k.c3)),t3=Math.atan2(s3a,k.c3),t2=Math.atan2(k.zp,k.r)-Math.atan2(k.a3*s3a,k.a2+k.a3*k.c3),t2b=Math.atan2(k.zp,k.r)-Math.atan2(-k.a3*s3a,k.a2+k.a3*k.c3);
  el.innerHTML=`<div class="cube-p"><small>Tọa độ khối vuông (m)</small><b>x = ${c3f(p.x)}</b><b>y = ${c3f(p.y)}</b><b>z = ${c3f(p.z)}</b></div><div class="cube-st">${st}</div>
  <ol class="cube-steps">
   <li><i style="background:#7048e8"></i>Nhìn từ trên xuống: <code>θ₁ = atan2(y, x) = ${c3f(Math.atan2(p.y,p.x)/D,1)}°</code> (hoặc θ₁ + 180°, vai quay ngược)</li>
   <li><i style="background:#0b6bcb"></i>Khoảng cách trên sàn <code>r = √(x² + y²) = ${c3f(k.r)}</code>, độ cao so với vai <code>p′_z = z − d₁ = ${c3f(k.zp)}</code></li>
   <li><i style="background:#d9480f"></i>Vai tới điểm: ${TX(String.raw`\rho=\sqrt{r^2+p_z'^2}=`+TN(c3f(k.rho)),`ρ = √(r² + p′_z²) = ${c3f(k.rho)}`)}. Có nghiệm khi ${c3f(k.lo,2)} ≤ ρ ≤ ${c3f(k.hi,2)} (vỏ cầu xanh, trừ quả cầu đỏ)</li>
   <li>Định lý cos: ${TX(String.raw`c_3=\dfrac{\rho^2-a_2^2-a_3^2}{2a_2a_3}=`+TN(c3f(k.c3,4)),`c₃ = (ρ² − a₂² − a₃²)/(2a₂a₃) = ${c3f(k.c3,4)}`)}${Math.abs(k.c3)<=1?`, <code>θ₃ = ±${c3f(t3/D,1)}°</code>`:' &gt; 1 nên <b>vô nghiệm</b>'}</li>
   ${Math.abs(k.c3)<=1?`<li><code>θ₂ = atan2(p′_z, r) − atan2(a₃s₃, a₂ + a₃c₃) = ${c3f(t2/D,1)}°</code> (θ₃ &gt; 0) hoặc <code>${c3f(t2b/D,1)}°</code> (θ₃ &lt; 0)</li>`:''}
  </ol>`;}
function cubeFollow(){const Q=ikAll(cube.position);if(!Q.length)return;const q0=dh.map(r=>r.th);let best=Q[0],bd=1e9;
  Q.forEach(q=>{const d=q.reduce((s,v,i)=>s+Math.abs(wrap(v-q0[i])),0);if(d<bd){bd=d;best=q;}});stopAnim();dh.forEach((r,i)=>r.th=best[i]);update();}
function cubeFromInputs(){if(cubeLock||!cubeOn)return;const v=['x','y','z'].map(a=>parseFloat(document.getElementById('p'+a).value));if(v.some(isNaN))return;
  cube.position.set(v[0],v[1],Math.max(0,v[2]));cubeMoved(false);}
function setCube(on){cubeOn=on;const b=document.getElementById('btnCube');b.setAttribute('aria-pressed',on);b.textContent=on?'Tắt khối vuông':'Khối vuông kéo thả';
  ['btnCubeGo','cubeFollowL','cubeWsL','cubeInfo','cubeHelp'].forEach(id=>document.getElementById(id).hidden=!on);
  if(on){if(!isAnthro())loadPreset('anthro');if(!cubeCamDone){cubeCamDone=true;controls.target.set(0.1,0,0.3);camera.position.set(1.55,-1.7,1.25);controls.update();}const v=['x','y','z'].map(a=>parseFloat(document.getElementById('p'+a).value)||0);cube.position.set(v[0],v[1],Math.max(0,v[2]));cubeMoved(false);}}
function cubeGo(){['x','y','z'].forEach(a=>document.getElementById('p'+a).value=+cube.position[a].toFixed(3));solveIK();}
document.getElementById('btnCube').addEventListener('click',()=>setCube(!cubeOn));
document.getElementById('btnCubeGo').addEventListener('click',cubeGo);
document.getElementById('cubeWs').addEventListener('change',cubeWS);
document.getElementById('cubeFollow').addEventListener('change',e=>{if(e.target.checked)cubeFollow();});
['px','py','pz'].forEach(id=>document.getElementById(id).addEventListener('input',cubeFromInputs));
document.addEventListener('click',e=>{const b=e.target.closest('[data-cube]');if(!b)return;e.preventDefault();if(curTab!=='ik')goChapter(5,{keepScroll:true});
  if(!cubeOn)setCube(true);if(b.dataset.cube){const v=b.dataset.cube.split(',').map(Number);['x','y','z'].forEach((a,i)=>document.getElementById('p'+a).value=v[i]);cubeFromInputs();}
  showLabOnPhone();setTimeout(()=>document.getElementById('ikPanel').scrollIntoView({behavior:'smooth',block:'start'}),400);});
function cubeLoop(){requestAnimationFrame(cubeLoop);const vis=cubeOn&&curTab==='ik';cubeGrp.visible=vis;
  if(tc){tc.visible=vis;tc.enabled=vis;}if(vis&&target.visible)target.visible=false;}
requestAnimationFrame(cubeLoop);

function pick(i){chosen=i;document.querySelectorAll('.sol').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.i===i?'true':'false'));animateTo(sols[i].q);}

