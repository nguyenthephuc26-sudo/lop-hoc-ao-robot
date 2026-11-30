/* Chương 7 – Đồ án: robot Yaskawa GP7 hàn mối nối ống chữ T. Viết lại đúng các hàm MATLAB của đồ án
   (gp7_dong_hoc_thuan, gp7_dong_hoc_nguoc, duong_han_ong, chon_nghiem, lap_quy_dao) và vẽ cảnh 3D,
   bảng góc 6 khớp, mặt cắt mối hàn, các góc nhìn. Nạp sau 10-khoi-dong.js. */

/* ================= CHƯƠNG 7: ĐỒ ÁN ROBOT HÀN ỐNG CHỮ T (Yaskawa GP7) ================= */
(function(){
/* ---- Toán (chép đúng các file MATLAB gp7_*.m, duong_han_ong.m, lap_quy_dao.m) ---- */
const PI=Math.PI,D2R=PI/180;
const GP7={a:[0.040,0.445,0.040,0,0,0],al:[PI/2,0,PI/2,-PI/2,PI/2,0],d:[0.330,0,0,0.440,0,0.080],tool:0.150,
  ten:['S','L','U','R','B','T'],ghRobot:[[-170,170],[-65,145],[-116,255],[-190,190],[-135,135],[-360,360]],qGoc:[0,PI/2,0,0,0,0]};
GP7.ghDH=GP7.ghRobot.map(r=>r.slice());GP7.ghDH[1]=[90-145,90+65];
const ONG={R:0.10,r:0.05,C:[0.50,0,0.10]};          // RO = I: ống lớn dọc trục x của robot
/* ma trận 4x4 dạng mảng hàng */
function mul(A,B){const C=[[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0]];for(let i=0;i<4;i++)for(let j=0;j<4;j++){let s=0;for(let k=0;k<4;k++)s+=A[i][k]*B[k][j];C[i][j]=s;}return C;}
const I4=()=>[[1,0,0,0],[0,1,0,0],[0,0,1,0],[0,0,0,1]];
function dhA(a,al,d,th){const ct=Math.cos(th),st=Math.sin(th),ca=Math.cos(al),sa=Math.sin(al);
  return[[ct,-st*ca,st*sa,a*ct],[st,ct*ca,-ct*sa,a*st],[0,sa,ca,d],[0,0,0,1]];}
/* Động học thuận: T = A1·A2·…·A6·T_mỏ_hàn. Ts[k] = hệ {k} so với {0}, k = 0..6 */
function fk(q){let T=I4();const Ts=[T];for(let i=0;i<6;i++){T=mul(T,dhA(GP7.a[i],GP7.al[i],GP7.d[i],q[i]));Ts.push(T);}
  const tcp=mul(T,[[1,0,0,0],[0,1,0,0],[0,0,1,GP7.tool],[0,0,0,1]]);return{T:tcp,Ts};}
/* Động học ngược giải tích, tối đa 8 nghiệm (slide chương 5 trang 10–14) */
function ik(T){const a1=GP7.a[0],a2=GP7.a[1],a3=GP7.a[2],d1=GP7.d[0],d4=GP7.d[3],d6=GP7.d[5];
  const av=[T[0][2],T[1][2],T[2][2]],L=d6+GP7.tool;
  const pW=[T[0][3]-L*av[0],T[1][3]-L*av[1],T[2][3]-L*av[2]];
  const L3=Math.hypot(a3,d4),beta=Math.atan2(d4,a3);const Q=[];
  for(let k=0;k<2;k++){let th1,rho;const rr=Math.hypot(pW[0],pW[1]);
    if(k===0){th1=Math.atan2(pW[1],pW[0]);rho=rr-a1;}else{th1=Math.atan2(-pW[1],-pW[0]);rho=-rr-a1;}
    const h=pW[2]-d1;const c3=(rho*rho+h*h-a2*a2-L3*L3)/(2*a2*L3);if(Math.abs(c3)>1)continue;
    for(const dau of[1,-1]){const s3=dau*Math.sqrt(1-c3*c3),psi=Math.atan2(s3,c3),th3=psi+beta;
      const mau=a2*a2+L3*L3+2*a2*L3*c3;const c2=(rho*(a2+L3*c3)+h*L3*s3)/mau,s2=(-rho*L3*s3+h*(a2+L3*c3))/mau;const th2=Math.atan2(s2,c2);
      const R03=fk([th1,th2,th3,0,0,0]).Ts[3];
      const R36=(i,j)=>R03[0][i]*T[0][j]+R03[1][i]*T[1][j]+R03[2][i]*T[2][j];   // (0R3)ᵀ·R
      const ax=R36(0,2),ay=R36(1,2),az=R36(2,2),sz=R36(2,1),nz=R36(2,0),sxy=Math.hypot(ax,ay);
      Q.push([th1,th2,th3,Math.atan2(ay,ax),Math.atan2(sxy,az),Math.atan2(sz,-nz)]);
      Q.push([th1,th2,th3,Math.atan2(-ay,-ax),Math.atan2(-sxy,az),Math.atan2(-sz,nz)]);}}
  return{Q,pW,L3,beta};}
/* Chọn nghiệm gần tư thế trước nhất (cộng/trừ 2π cho liền mạch) */
function chonNghiem(Q,qt){if(!Q.length)throw new Error('Điểm nằm ngoài vùng làm việc!');let best=Infinity,q=Q[0];
  for(const qi0 of Q){const qi=qi0.map((v,j)=>v+2*PI*Math.round((qt[j]-v)/(2*PI)));const d=Math.hypot(...qi.map((v,j)=>v-qt[j]));if(d<best){best=d;q=qi;}}return q;}
const cross=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
const nrm=v=>{const l=Math.hypot(...v);return v.map(x=>x/l);};
/* Bước 1 + Bước 2: góc φ -> ma trận T của mỏ hàn */
function duongHan(phi){const R=ONG.R,r=ONG.r,x=r*Math.cos(phi),y=r*Math.sin(phi),z=Math.sqrt(R*R-y*y);
  const n1=[0,y/R,z/R],n2=[x/r,y/r,0];const a=nrm([-(n1[0]+n2[0]),-(n1[1]+n2[1]),-(n1[2]+n2[2])]);
  const s=nrm([-r*Math.sin(phi),r*Math.cos(phi),-r*r*Math.sin(phi)*Math.cos(phi)/z]);const n=cross(s,a);const C=ONG.C;
  return{T:[[n[0],s[0],a[0],C[0]+x],[n[1],s[1],a[1],C[1]+y],[n[2],s[2],a[2],C[2]+z],[0,0,0,1]],P:[x,y,z],n1,n2,t:s,a};}
/* Lập cả chương trình hàn: 5 giai đoạn */
function lapQuyDao(N){N=N||240;const kc=0.06,nTc=25,nDi=60;
  const lin=(a,b,n)=>Array.from({length:n},(_,i)=>n===1?a:a+(b-a)*i/(n-1));
  const phi=lin(0,2*PI,N+1),Qh=[],Th=[],Nh=[];let qt=GP7.qGoc.slice();
  for(const p of phi){const w=duongHan(p);Th.push(w.T);Nh.push(w);const q=chonNghiem(ik(w.T).Q,qt);Qh.push(q);qt=q;}
  for(let j=0;j<6;j++){const g=GP7.ghDH[j].map(v=>v*D2R),giuaGh=(g[0]+g[1])/2;const col=Qh.map(q=>q[j]);
    const giuaQd=(Math.min(...col)+Math.max(...col))/2,k=2*PI*Math.round((giuaGh-giuaQd)/(2*PI));Qh.forEach(q=>q[j]+=k);}
  function thang(Tm,qm,vao){const a=[Tm[0][2],Tm[1][2],Tm[2][2]],k=vao?lin(1,0,nTc):lin(0,1,nTc),Q=new Array(nTc),T=new Array(nTc);let qt=qm;
    const ord=[...Array(nTc).keys()];if(vao)ord.reverse();
    for(const i of ord){const Ti=Tm.map(r=>r.slice());for(let m=0;m<3;m++)Ti[m][3]=Tm[m][3]-k[i]*kc*a[m];T[i]=Ti;Q[i]=chonNghiem(ik(Ti).Q,qt);qt=Q[i];}return{Q,T};}
  const V=thang(Th[0],Qh[0],true),Rr=thang(Th[N],Qh[N],false);
  const s=lin(0,1,nDi).map(v=>3*v*v-2*v*v*v);
  const Q1=s.map(t=>GP7.qGoc.map((g,j)=>g+t*(V.Q[0][j]-g))),Q5=s.map(t=>Rr.Q[nTc-1].map((g,j)=>g+t*(GP7.qGoc[j]-g)));
  const fr=[];const push=(q,gd,T,w,phiv)=>fr.push({q,gd,T:T||null,w:w||null,phi:phiv==null?null:phiv});
  Q1.forEach(q=>push(q,1));V.Q.forEach((q,i)=>push(q,2,V.T[i],Nh[0]));Qh.forEach((q,i)=>push(q,3,Th[i],Nh[i],phi[i]));
  Rr.Q.forEach((q,i)=>push(q,4,Rr.T[i],Nh[N]));Q5.forEach(q=>push(q,5));
  let loiMax=0;fr.forEach(f=>{if(f.T){const p=fk(f.q).T;f.loi=1000*Math.hypot(p[0][3]-f.T[0][3],p[1][3]-f.T[1][3],p[2][3]-f.T[2][3]);loiMax=Math.max(loiMax,f.loi);}});
  const gh=GP7.ghDH.map(r=>r.map(v=>v*D2R));const trong=[0,1,2,3,4,5].map(j=>fr.every(f=>f.q[j]>=gh[j][0]-1e-9&&f.q[j]<=gh[j][1]+1e-9));
  return{fr,loiMax,trong,N,nDi,nTc};}
/* Jacobian hình học 6×6 (chương 6): cột i = [z_{i-1} × (p_E − p_{i-1}); z_{i-1}] */
function jacobian(q){const {T,Ts}=fk(q);const pE=[T[0][3],T[1][3],T[2][3]];const J=[[],[],[],[],[],[]];
  for(let i=0;i<6;i++){const z=[Ts[i][0][2],Ts[i][1][2],Ts[i][2][2]],p=[Ts[i][0][3],Ts[i][1][3],Ts[i][2][3]];
    const v=cross(z,[pE[0]-p[0],pE[1]-p[1],pE[2]-p[2]]);for(let m=0;m<3;m++){J[m][i]=v[m];J[m+3][i]=z[m];}}return J;}
function det(M){const A=M.map(r=>r.slice()),n=A.length;let d=1;for(let c=0;c<n;c++){let p=c;for(let r=c+1;r<n;r++)if(Math.abs(A[r][c])>Math.abs(A[p][c]))p=r;
  if(Math.abs(A[p][c])<1e-14)return 0;if(p!==c){[A[p],A[c]]=[A[c],A[p]];d=-d;}d*=A[c][c];for(let r=c+1;r<n;r++){const f=A[r][c]/A[c][c];for(let k=c;k<n;k++)A[r][k]-=f*A[c][k];}}return d;}
const dhToRobot=q=>q.map((v,j)=>j===1?90-v/D2R:v/D2R);

/* ---- Giao diện chương 7: cảnh 3D, bảng góc khớp, mặt cắt, góc nhìn ---- */
const root=document.getElementById('weldStage');if(!root)return;
const $=id=>document.getElementById(id);
const MAU6=['#d91a1a','#ff8c00','#e6cc00','#1aa633','#00b3e6','#9933cc'];
const TEN_DAY=['S · xoay thân','L · cánh tay dưới','U · cánh tay trên','R · xoay cổ tay','B · gập cổ tay','T · xoay mặt bích'];
const GD=['','1. Từ tư thế gốc đi tới điểm tiếp cận','2. Tiến mỏ hàn vào mối hàn','3. ĐANG HÀN quanh mối nối ống','4. Rút mỏ hàn ra','5. Về tư thế gốc'];
const sup=e=>{if(!(e>0))return '0 (trùng khít)';const [m,x]=e.toExponential(1).split('e');return m.replace('.',',')+'·10'+String(+x).replace(/./g,c=>'⁰¹²³⁴⁵⁶⁷⁸⁹'['0123456789'.indexOf(c)]||'⁻');};
const vn=(x,k)=>(Math.abs(x)<0.5*Math.pow(10,-(k==null?1:k))?0:x).toFixed(k==null?1:k).replace('.',',').replace('-','−');
let QD=null,cur=0,playing=false,speed=1,acc=0,lastT=0,cam='full',camFrom=null,built=false,lastRender=-1;
let testJ=0,testDeg=0;
let renderer,scene,camera,controls,grid,robot={},bead,beadSegs,sparks,arrows,wMark,tcpMark;

function cssv(v){return getComputedStyle(document.documentElement).getPropertyValue(v).trim();}
function V(a){return new THREE.Vector3(a[0],a[1],a[2]);}
const col=(T,k)=>new THREE.Vector3(T[0][k],T[1][k],T[2][k]);
const UPY=new THREE.Vector3(0,1,0);
function cyl(r,mat){const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,1,28),mat);scene.add(m);return m;}
function between(m,a,b){const d=new THREE.Vector3().subVectors(b,a),L=d.length();m.visible=L>1e-5;if(!m.visible)return;
  m.position.copy(a).addScaledVector(d,.5);m.scale.set(1,L,1);m.quaternion.setFromUnitVectors(UPY,d.normalize());}
function drumAt(m,p,z){m.position.copy(p);m.quaternion.setFromUnitVectors(UPY,z.clone().normalize());}
function sprite(text,bg){const c=document.createElement('canvas');c.width=64;c.height=64;const g=c.getContext('2d');
  g.fillStyle=bg;g.beginPath();g.arc(32,32,26,0,7);g.fill();g.fillStyle='#fff';g.font='700 34px Be Vietnam Pro, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(text,32,34);
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false}));s.scale.set(.05,.05,1);s.renderOrder=5;scene.add(s);return s;}

function build(){built=true;
  QD=lapQuyDao(240);
  const canvas=$('viewW');
  renderer=new THREE.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1));
  scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(38,1,0.01,30);camera.up.set(0,0,1);
  controls=new THREE.OrbitControls(camera,canvas);controls.enableDamping=true;
  scene.add(new THREE.HemisphereLight(0xffffff,0x667788,0.85));
  const dl=new THREE.DirectionalLight(0xffffff,0.75);dl.position.set(1.5,-2,3);scene.add(dl);
  const dl2=new THREE.DirectionalLight(0xffffff,0.25);dl2.position.set(-2,1.5,1);scene.add(dl2);
  /* hai ống: ống lớn dọc trục x, ống nhỏ dựng đứng, đáy ống nhỏ cắt theo mặt ống lớn */
  const C=ONG.C,R=ONG.R,r=ONG.r;
  const mOngLon=new THREE.MeshStandardMaterial({color:0xaebdd3,roughness:.5,metalness:.35,side:THREE.DoubleSide});
  const mOngNho=new THREE.MeshStandardMaterial({color:0xe9c27f,roughness:.5,metalness:.3,side:THREE.DoubleSide});
  const big=new THREE.Mesh(new THREE.CylinderGeometry(R,R,0.40,56,1,true),mOngLon);big.rotation.z=Math.PI/2;big.position.set(C[0],C[1],C[2]);scene.add(big);
  const capG=new THREE.RingGeometry(R*0.9,R,48);[-0.2,0.2].forEach(dx=>{const cp=new THREE.Mesh(capG,mOngLon);cp.rotation.y=Math.PI/2;cp.position.set(C[0]+dx,C[1],C[2]);scene.add(cp);});
  const nU=72,pos=[],idx=[],top=C[2]+R+0.16;
  for(let k=0;k<=nU;k++){const u=2*Math.PI*k/nU,x=r*Math.cos(u),y=r*Math.sin(u),zb=Math.sqrt(R*R-y*y);pos.push(C[0]+x,C[1]+y,C[2]+zb, C[0]+x,C[1]+y,top);}
  for(let k=0;k<nU;k++){const a=2*k,b=a+1,c=a+2,d=a+3;idx.push(a,c,b,b,c,d);}
  const gS=new THREE.BufferGeometry();gS.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));gS.setIndex(idx);gS.computeVertexNormals();
  scene.add(new THREE.Mesh(gS,mOngNho));
  const rimS=new THREE.Mesh(new THREE.RingGeometry(r*0.9,r,48),mOngNho);rimS.position.set(C[0],C[1],top);scene.add(rimS);
  /* đường hàn dự kiến (nét đứt) và vết hàn (ống nhỏ màu đỏ, hiện dần) */
  const path=[];for(let k=0;k<=240;k++){const p=duongHan(2*Math.PI*k/240).T;path.push(new THREE.Vector3(p[0][3],p[1][3],p[2][3]));}
  const dash=new THREE.Line(new THREE.BufferGeometry().setFromPoints(path),new THREE.LineDashedMaterial({color:0x222222,dashSize:.008,gapSize:.006}));dash.computeLineDistances();scene.add(dash);
  /* đường cong tham số theo φ (không theo độ dài cung) để vết hàn khớp đúng với vị trí mỏ hàn */
  const cv=new THREE.Curve();cv.getPoint=(u,o)=>{const p=duongHan(2*Math.PI*u).T;return(o||new THREE.Vector3()).set(p[0][3],p[1][3],p[2][3]);};
  cv.getPointAt=cv.getPoint;cv.getTangentAt=(u,o)=>cv.getTangent(u,o);
  beadSegs=240;bead=new THREE.Mesh(new THREE.TubeGeometry(cv,beadSegs,0.0045,8,false),
    new THREE.MeshStandardMaterial({color:0xd9480f,emissive:0x5c1500,roughness:.6}));bead.geometry.setDrawRange(0,0);scene.add(bead);
  /* tia lửa */
  sparks=new THREE.Points(new THREE.BufferGeometry().setFromPoints(Array.from({length:40},()=>new THREE.Vector3())),new THREE.PointsMaterial({color:0xffa31a,size:.009}));scene.add(sparks);
  /* robot GP7 */
  const mXam=new THREE.MeshStandardMaterial({color:0x5b5f66,roughness:.55,metalness:.3});
  const mXanh=new THREE.MeshStandardMaterial({color:0x1d5fbf,roughness:.45,metalness:.2});
  const mDen=new THREE.MeshStandardMaterial({color:0x26282b,roughness:.4,metalness:.5});
  robot.links=[cyl(.09,mXam),cyl(.06,mXanh),cyl(.045,mXanh),cyl(.05,mXanh),cyl(.038,mXanh),cyl(.03,mXam),cyl(.012,mDen)];
  const nozzle=new THREE.Mesh(new THREE.CylinderGeometry(.006,.016,.04,20),new THREE.MeshStandardMaterial({color:0xb08d57,metalness:.7,roughness:.3}));scene.add(nozzle);robot.nozzle=nozzle;
  const KT=[[.12,.05],[.075,.16],[.065,.14],[.058,.05],[.048,.10],[.042,.03]];
  robot.drums=KT.map((k,j)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(k[0],k[0],k[1],36),new THREE.MeshStandardMaterial({color:MAU6[j],roughness:.45,metalness:.15}));scene.add(m);return m;});
  robot.tags=GP7.ten.map((t,j)=>sprite(t,MAU6[j]));
  const foot=new THREE.Mesh(new THREE.CylinderGeometry(.13,.15,.03,40),mXam);foot.rotation.x=Math.PI/2;foot.position.z=.015;scene.add(foot);
  /* hệ trục mỏ hàn n, s, a và tâm cổ tay W */
  arrows=[0x9466bd,0x2ca02c,0xd62728].map(c=>{const a=new THREE.ArrowHelper(new THREE.Vector3(1,0,0),new THREE.Vector3(),.09,c,.022,.012);a.line.material.depthTest=false;a.renderOrder=4;scene.add(a);return a;});
  wMark=new THREE.Mesh(new THREE.SphereGeometry(.018,16,12),new THREE.MeshStandardMaterial({color:0xd6336c}));scene.add(wMark);
  applyThemeW();
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change',applyThemeW);
  new MutationObserver(applyThemeW).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  /* bảng góc khớp */
  $('wJoints').innerHTML=GP7.ten.map((t,j)=>`<tr><td><i class="wdot" style="background:${MAU6[j]}"></i><b>${t}</b><span class="wjn"> · ${TEN_DAY[j].split(' · ')[1]}</span></td><td class="num" id="wq${j}"></td><td class="num" id="wr${j}"></td>
    <td class="wbar"><span class="wlim">${GP7.ghRobot[j][0]}…${GP7.ghRobot[j][1]}°</span><span class="wtrack"><i id="wb${j}" style="background:${MAU6[j]}"></i></span></td></tr>`).join('');
  $('wTestJ').innerHTML=TEN_DAY.map((t,j)=>`<option value="${j}">${j+1} · ${t}</option>`).join('');
  $('wSeek').max=QD.fr.length-1;
  new ResizeObserver(resizeW).observe(canvas);resizeW();setCam(cam,true);show(0);
  requestAnimationFrame(loop);
}
function applyThemeW(){if(!scene)return;scene.background=new THREE.Color(cssv('--scene'));if(grid)scene.remove(grid);
  grid=new THREE.GridHelper(2.4,24,new THREE.Color(cssv('--grid')),new THREE.Color(cssv('--grid')));grid.rotation.x=Math.PI/2;grid.position.set(.25,0,0);scene.add(grid);lastRender=-1;}
function resizeW(){const c=renderer.domElement,w=c.clientWidth,h=c.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();lastRender=-1;
  if(CAMS[cam]&&(camera.aspect<1)!==camPortrait)setCam(cam,true);}

/* ---- góc nhìn ---- */
const CAMS={full:{p:[1.30,-1.30,0.95],t:[0.28,0,0.35]},joint:{p:[1.08,-0.58,0.55],t:[0.5,0,0.18]},top:{p:[0.3,-0.001,2.1],t:[0.3,0,0]},
  side:{p:[0.35,-1.9,0.42],t:[0.35,0,0.42]},back:{p:[-0.9,-0.9,1.0],t:[0.25,0,0.35]}};
let camPortrait=false;
function setCam(k,now){cam=k;if(QD)setTimeout(()=>show(cur));camPortrait=camera.aspect<1;$('wCam').value=k;controls.enabled=!(k==='weld'||k==='wrist');
  if(CAMS[k]){camFrom={p0:camera.position.clone(),t0:controls.target.clone(),p1:V(CAMS[k].p),t1:V(CAMS[k].t),s:0};
    if(camera.aspect<1)camFrom.p1.sub(camFrom.t1).multiplyScalar(1.35).add(camFrom.t1);
    if(now){camera.position.copy(camFrom.p1);controls.target.copy(camFrom.t1);camFrom.s=1;controls.update();}}else camFrom=null;lastRender=-1;}
function followCam(f,Ts,T,dt){let tgt,pos;
  if(cam==='weld'){const tcp=col(T,3);let t=f.w?V(f.w.t):new THREE.Vector3(0,1,0);t.z=0;if(t.lengthSq()<1e-6)t.set(0,1,0);t.normalize();
    const ra=new THREE.Vector3(tcp.x-ONG.C[0],tcp.y-ONG.C[1],0).normalize();
    const d=t.clone().applyAxisAngle(new THREE.Vector3(0,0,1),20*D2R);tgt=tcp.clone();
    pos=tcp.clone().addScaledVector(d,-0.34).addScaledVector(ra,0.12);pos.z+=0.10;}
  else{const W=col(Ts[5],3);tgt=W.clone();pos=W.clone().add(new THREE.Vector3(0.32,-0.42,0.22));}
  const k=Math.min(1,dt*6);controls.target.lerp(tgt,k);camera.position.lerp(pos,k);camera.lookAt(controls.target);}

/* ---- mặt cắt tại mối hàn (SVG nhỏ góc khung 3D) ---- */
function veMatCat(f,a){const svg=$('wCut');if(!f.w){svg.innerHTML='<text x="0" y="0.35" text-anchor="middle" font-size=".16" fill="var(--muted)">Robot chưa ở</text><text x="0" y="0.58" text-anchor="middle" font-size=".16" fill="var(--muted)">mối hàn</text>';return null;}
  const n1=V(f.w.n1),n2=V(f.w.n2),t=V(f.w.t);
  const d1=n2.clone().addScaledVector(n1,-n2.dot(n1)).normalize(),d2=n1.clone().addScaledVector(n2,-n1.dot(n2)).normalize();
  const e1=d1,e2=new THREE.Vector3().crossVectors(t,d1).normalize();if(d2.dot(e2)<0)e2.negate();
  const gk=Math.atan2(d2.dot(e2),d2.dot(e1));let ax=a.dot(e1),ay=a.dot(e2);const l=Math.hypot(ax,ay)||1;ax/=l;ay/=l;
  const gm=Math.atan2(-ay,-ax),g1=gm/D2R,g2=(gk-gm)/D2R;
  const Y=y=>-y,arc=(r,a0,a1)=>{let s='';for(let i=0;i<=16;i++){const u=a0+(a1-a0)*i/16;s+=(i?'L':'M')+(r*Math.cos(u)).toFixed(3)+','+Y(r*Math.sin(u)).toFixed(3);}return s;};
  let nho='M0,0';for(let i=0;i<=16;i++){const u=gk+(Math.PI-gk)*i/16;nho+=' L'+(1.3*Math.cos(u)).toFixed(3)+','+Y(1.3*Math.sin(u)).toFixed(3);}nho+='Z';
  const tm=(gm+gk)/2;
  svg.innerHTML=`<path d="M-1.1,0 L1.1,0 L1.1,0.7 L-1.1,0.7Z" fill="#aebdd3" stroke="#4d6280" stroke-width=".02"/>
   <path d="${nho}" fill="#e9c27f" stroke="#9a6b22" stroke-width=".02"/>
   <text x="0.55" y="0.45" font-size=".13" fill="#2b3a52">ống lớn</text><text x="${(0.8*Math.cos((gk+Math.PI)/2)).toFixed(2)}" y="${Y(0.8*Math.sin((gk+Math.PI)/2)).toFixed(2)}" font-size=".13" fill="#6b4410" text-anchor="middle">ống nhỏ</text>
   <line x1="${(-0.08*ax).toFixed(3)}" y1="${Y(-0.08*ay).toFixed(3)}" x2="${(-1.15*ax).toFixed(3)}" y2="${Y(-1.15*ay).toFixed(3)}" stroke="#3b3f45" stroke-width=".11" stroke-linecap="round"/>
   <path d="${arc(.36,0,gm)}" fill="none" stroke="#1c64c8" stroke-width=".025"/><path d="${arc(.26,gm,gk)}" fill="none" stroke="#c46a00" stroke-width=".025"/>
   <text x="${(.5*Math.cos(gm/2)).toFixed(2)}" y="${Y(.5*Math.sin(gm/2)-.04).toFixed(2)}" font-size=".15" font-weight="700" fill="#1c64c8">${g1.toFixed(0)}°</text>
   <text x="${(.42*Math.cos(tm)).toFixed(2)}" y="${Y(.42*Math.sin(tm)+.02).toFixed(2)}" font-size=".15" font-weight="700" fill="#c46a00" text-anchor="middle">${g2.toFixed(0)}°</text>
   <circle cx="0" cy="0" r=".055" fill="#d9480f" stroke="#000" stroke-width=".015"/>`;
  return{g1,g2,gk:gk/D2R};}

/* ---- vẽ một khung hình ---- */
function qNow(){const q=QD.fr[cur].q.slice();if(testDeg)q[testJ]+=testDeg*D2R;return q;}
function show(i){cur=Math.max(0,Math.min(QD.fr.length-1,i|0));const f=QD.fr[cur],q=qNow(),{T,Ts}=fk(q);
  const P=Ts.map(M=>col(M,3)),Z=Ts.map(M=>col(M,2)),tcp=col(T,3);
  const s0=P[0].clone().addScaledVector(Z[0],GP7.d[0]);
  const L=robot.links;between(L[0],P[0],s0);between(L[1],s0,P[1]);between(L[2],P[1],P[2]);between(L[3],P[2],P[3]);between(L[4],P[3],P[4]);between(L[5],P[5],P[6]);
  between(L[6],P[6],tcp.clone().addScaledVector(Z[6],-0.03));
  robot.nozzle.position.copy(tcp).addScaledVector(Z[6],-0.02);robot.nozzle.quaternion.setFromUnitVectors(UPY,Z[6].clone().negate());
  const dp=[P[0].clone().addScaledVector(Z[0],0.2),P[1],P[2],P[3].clone().addScaledVector(Z[3],0.2),P[4],P[5].clone().addScaledVector(Z[5],0.045)];
  const dz=[Z[0],Z[1],Z[2],Z[3],Z[4],Z[5]];
  robot.drums.forEach((m,j)=>drumAt(m,dp[j],dz[j]));
  const side=[new THREE.Vector3(0.15,-0.1,0),Z[1].clone().multiplyScalar(-0.13),Z[2].clone().multiplyScalar(-0.11),new THREE.Vector3(0,0,0.08),Z[4].clone().multiplyScalar(-0.09),new THREE.Vector3(0,0,0.07)];
  robot.tags.forEach((s,j)=>{s.position.copy(dp[j]).add(side[j]);s.visible=$('wTags').checked&&cam!=='weld';});
  const R=[col(T,0),col(T,1),col(T,2)];arrows.forEach((a,k)=>{a.position.copy(tcp);a.setDirection(R[k]);a.visible=$('wAxes').checked;});
  wMark.position.copy(P[4]);wMark.visible=$('wAxes').checked;
  /* vết hàn */
  const iw0=QD.nDi+QD.nTc;let done=0;if(f.gd===3)done=cur-iw0;else if(f.gd>3)done=QD.N;bead.geometry.setDrawRange(0,Math.max(0,done)*8*6);
  const hot=f.gd===3&&!testDeg&&playing;sparks.visible=hot;
  if(hot){const a=sparks.geometry.attributes.position;for(let k=0;k<a.count;k++)a.setXYZ(k,tcp.x+(Math.random()-.5)*.03,tcp.y+(Math.random()-.5)*.03,tcp.z+Math.random()*.025);a.needsUpdate=true;}
  /* bảng */
  const gr=dhToRobot(q);
  for(let j=0;j<6;j++){$('wq'+j).textContent=vn(q[j]/D2R);$('wr'+j).textContent=vn(gr[j]);const g=GP7.ghRobot[j],u=(gr[j]-g[0])/(g[1]-g[0]);
    const b=$('wb'+j);b.style.left=Math.max(0,Math.min(100,u*100))+'%';b.parentNode.classList.toggle('bad',u<0||u>1);}
  $('wPhase').textContent=testDeg?`Đang thử khớp ${GP7.ten[testJ]}: lệch ${testDeg>0?'+':''}${testDeg}° (mỏ hàn rời đường hàn)`:GD[f.gd];
  $('wPhase').className='wphase g'+f.gd+(testDeg?' test':'');
  $('wSeek').value=cur;$('wFrame').textContent=`${cur+1}/${QD.fr.length}`;
  const cut=veMatCat(f,R[2]);
  const mm=v=>`(${vn(v.x*1000)}; ${vn(v.y*1000)}; ${vn(v.z*1000)})`;
  let h='';
  h+=f.gd===3?`<div><small>Bước 1 · điểm hàn</small>φ = ${vn(f.phi/D2R)}° → P = ${mm(tcp)} mm</div>`:`<div><small>Đầu mỏ hàn (TCP)</small>${mm(tcp)} mm</div>`;
  h+=`<div><small>Bước 2 · hướng mỏ hàn a</small>(${vn(R[2].x,3)}; ${vn(R[2].y,3)}; ${vn(R[2].z,3)})${cut?`<br>nghiêng ${cut.g1.toFixed(0)}° với ống lớn, ${cut.g2.toFixed(0)}° với ống nhỏ`:''}</div>`;
  let sol='';if(f.T&&!testDeg){const r=ik(f.T);sol=`<br>${r.Q.length} nghiệm, dùng nghiệm gần tư thế trước nhất`;}
  h+=`<div><small>Bước 3 · tâm cổ tay W</small>${mm(P[4])} mm${sol}</div>`;
  if(f.T&&!testDeg){const e=fk(q).T;const err=1000*Math.hypot(e[0][3]-f.T[0][3],e[1][3]-f.T[1][3],e[2][3]-f.T[2][3]);
    h+=`<div><small>Kiểm chứng FK(q) − P</small>${sup(err)} mm</div>`;}
  $('wInfo').innerHTML=h;
  const dJ=det(jacobian(q));$('wJac').innerHTML=`det J = <b>${vn(dJ*1000,2)}·10⁻³</b> · sin θ₅ = <b>${vn(Math.sin(q[4]),2)}</b>`+
    (Math.abs(Math.sin(q[4]))<0.05?' <span class="wwarn">gần kỳ dị cổ tay (θ₅ ≈ 0)</span>':Math.abs(dJ)<1e-3?' <span class="wwarn">gần kỳ dị</span>':' <span class="wok">xa kỳ dị</span>');
  $('wPlay').textContent=playing?'⏸ Dừng':'▶ Chạy';lastRender=-1;
}
function loop(t){requestAnimationFrame(loop);const vis=root.offsetParent!==null&&!document.getElementById('lab').hidden;if(!vis){lastT=t;return;}
  const dt=Math.min(0.1,(t-(lastT||t))/1000);lastT=t;
  if(playing){acc+=dt*30*speed;if(acc>=1){const n=Math.floor(acc);acc-=n;if(cur+n>=QD.fr.length-1){show(QD.fr.length-1);playing=false;show(cur);}else show(cur+n);}}
  if(camFrom&&camFrom.s<1){camFrom.s=Math.min(1,camFrom.s+dt*2.2);const e=camFrom.s<1?1-Math.pow(1-camFrom.s,3):1;
    camera.position.lerpVectors(camFrom.p0,camFrom.p1,e);controls.target.lerpVectors(camFrom.t0,camFrom.t1,e);}
  if(cam==='weld'||cam==='wrist'){const {T,Ts}=fk(qNow());followCam(QD.fr[cur],Ts,T,dt);}
  else controls.update();
  renderer.render(scene,camera);}
function play(on){if(on&&cur>=QD.fr.length-1)cur=0;playing=on;if(on&&testDeg)clearTest();show(cur);}
function clearTest(){testDeg=0;$('wTest').value=0;$('wTestV').textContent='0°';}
function frameOfPhi(deg){return QD.nDi+QD.nTc+Math.round(((deg%360)+360)%360/360*QD.N);}

/* ---- sự kiện ---- */
$('wPlay').addEventListener('click',()=>play(!playing));
$('wRestart').addEventListener('click',()=>{cur=0;play(true);});
$('wSpeed').addEventListener('change',e=>speed=+e.target.value);
$('wSeek').addEventListener('input',e=>{playing=false;show(+e.target.value);});
$('wCam').addEventListener('change',e=>setCam(e.target.value));
['wTags','wAxes'].forEach(id=>$(id).addEventListener('change',()=>show(cur)));
$('wTestJ').addEventListener('change',e=>{testJ=+e.target.value;testDeg=+$('wTest').value;show(cur);});
$('wTest').addEventListener('input',e=>{playing=false;testJ=+$('wTestJ').value;testDeg=+e.target.value;$('wTestV').textContent=(testDeg>0?'+':'')+testDeg+'°';show(cur);});
$('wTestOff').addEventListener('click',()=>{clearTest();show(cur);});
document.addEventListener('click',e=>{const b=e.target.closest('[data-weld]');if(!b)return;e.preventDefault();
  if(curCh!==7)goChapter(7,{keepScroll:true});if(!built)build();const [k,v]=b.dataset.weld.split(':');
  if(k==='play'){cur=0;play(true);}else if(k==='phi'){playing=false;clearTest();show(frameOfPhi(+v));}
  else if(k==='cam'){setCam(v);if(v==='weld'&&QD.fr[cur].gd!==3)show(frameOfPhi(30));}
  else if(k==='test'){playing=false;testJ=+v;$('wTestJ').value=v;testDeg=40;$('wTest').value=40;$('wTestV').textContent='+40°';if(QD.fr[cur].gd!==3)cur=frameOfPhi(60);show(cur);}
  showLabOnPhone();});
window.weldOnChapter=function(n){if(n!==7)return;if(!built)build();else{resizeW();show(cur);}};
if(typeof curCh!=='undefined'&&curCh===7)window.weldOnChapter(7);
})();

