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

/* ---- Giao diện chương 7: cảnh 3D, bảng góc khớp, mặt cắt, góc nhìn, đồ thị, 8 nghiệm, nhập góc, vận tốc, đổi ống ---- */
const root=document.getElementById('weldStage');if(!root)return;
const $=id=>document.getElementById(id);
const MAU6=['#c0392b','#d98e04','#2f5d9e','#3a7d44','#1f8a8a','#7a4f9a'];
const TEN_DAY=['S · xoay thân','L · cánh tay dưới','U · cánh tay trên','R · xoay cổ tay','B · gập cổ tay','T · xoay mặt bích'];
const GD=['','1. Từ tư thế gốc đi tới điểm tiếp cận','2. Tiến mỏ hàn vào mối hàn','3. ĐANG HÀN quanh mối nối ống','4. Rút mỏ hàn ra','5. Về tư thế gốc'];
const VMAX=[375,315,410,550,550,1000];            // tốc độ tối đa từng trục GP7 theo catalog (°/s)
const ONG0={R:ONG.R,r:ONG.r,C:ONG.C.slice()};
const SUBS='₀₁₂₃₄₅₆';
const sup=e=>{if(!(e>0))return '0 (trùng khít)';const [m,x]=e.toExponential(1).split('e');return m.replace('.',',')+'·10'+String(+x).replace(/./g,c=>'⁰¹²³⁴⁵⁶⁷⁸⁹'['0123456789'.indexOf(c)]||'⁻');};
const vn=(x,k)=>(Math.abs(x)<0.5*Math.pow(10,-(k==null?1:k))?0:x).toFixed(k==null?1:k).replace('.',',').replace('-','−');
const wrapPi=a=>{let x=((a+PI)%(2*PI)+2*PI)%(2*PI)-PI;return x===-PI?PI:x;};
let QD=null,VEL=null,cur=0,playing=false,speed=1,acc=0,lastT=0,cam='full',camFrom=null,built=false;
let testJ=0,testDeg=0,manQ=null,manAnim=null,sols8=[],solSel=-1;
let renderer,scene,camera,controls,grid,robot={},ghost=null,pipeGrp=null,bead,sparks,arrows,wMark;

function cssv(v){return getComputedStyle(document.documentElement).getPropertyValue(v).trim();}
function V(a){return new THREE.Vector3(a[0],a[1],a[2]);}
const col=(T,k)=>new THREE.Vector3(T[0][k],T[1][k],T[2][k]);
const UPY=new THREE.Vector3(0,1,0);
function cyl(r,mat,par){const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,1,28),mat);(par||scene).add(m);return m;}
function between(m,a,b){const d=new THREE.Vector3().subVectors(b,a),L=d.length();m.visible=L>1e-5;if(!m.visible)return;
  m.position.copy(a).addScaledVector(d,.5);m.scale.set(1,L,1);m.quaternion.setFromUnitVectors(UPY,d.normalize());}
function drumAt(m,p,z){m.position.copy(p);m.quaternion.setFromUnitVectors(UPY,z.clone().normalize());}
function sprite(text,bg){const c=document.createElement('canvas');c.width=64;c.height=64;const g=c.getContext('2d');
  g.fillStyle=bg;g.beginPath();g.arc(32,32,26,0,7);g.fill();g.fillStyle='#fff';g.font='700 34px Be Vietnam Pro, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(text,32,34);
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false}));s.scale.set(.05,.05,1);s.renderOrder=5;scene.add(s);return s;}
function axisLabel(text,color){const c=document.createElement('canvas');c.width=96;c.height=48;const g=c.getContext('2d');
  g.font='700 30px IBM Plex Mono, monospace';g.textAlign='center';g.textBaseline='middle';g.lineWidth=6;g.strokeStyle='rgba(255,255,255,.85)';g.strokeText(text,48,26);g.fillStyle=color;g.fillText(text,48,26);
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false}));s.scale.set(.07,.035,1);s.renderOrder=7;return s;}
function setFaded(on){[...robot.links,...robot.drums].forEach(m=>{m.material.transparent=on;m.material.opacity=on?0.35:1;m.material.depthWrite=!on;m.material.needsUpdate=true;});}
const inLim=(q,j)=>{const g=GP7.ghDH[j];for(let k=-1;k<=1;k++){const d=q/D2R+360*k;if(d>=g[0]-1e-6&&d<=g[1]+1e-6)return true;}return false;};

/* ---- hai ống + đường hàn + vết hàn (dựng lại khi đổi kích thước) ---- */
function buildPipes(){if(pipeGrp){scene.remove(pipeGrp);pipeGrp.traverse(o=>{if(o.geometry)o.geometry.dispose();});}
  pipeGrp=new THREE.Group();scene.add(pipeGrp);
  const C=ONG.C,R=ONG.R,r=ONG.r,Lb=Math.max(0.4,4*R);
  const mOngLon=new THREE.MeshStandardMaterial({color:0xaebdd3,roughness:.5,metalness:.35,side:THREE.DoubleSide});
  const mOngNho=new THREE.MeshStandardMaterial({color:0xe9c27f,roughness:.5,metalness:.3,side:THREE.DoubleSide});
  const big=new THREE.Mesh(new THREE.CylinderGeometry(R,R,Lb,56,1,true),mOngLon);big.rotation.z=Math.PI/2;big.position.set(C[0],C[1],C[2]);pipeGrp.add(big);
  const capG=new THREE.RingGeometry(R*0.9,R,48);[-Lb/2,Lb/2].forEach(dx=>{const cp=new THREE.Mesh(capG,mOngLon);cp.rotation.y=Math.PI/2;cp.position.set(C[0]+dx,C[1],C[2]);pipeGrp.add(cp);});
  if(C[2]-R>0.002){const h=C[2]-R;[-Lb/3,Lb/3].forEach(dx=>{const s=new THREE.Mesh(new THREE.BoxGeometry(.04,R*1.2,h),new THREE.MeshStandardMaterial({color:0x7a828c}));s.position.set(C[0]+dx,C[1],h/2);pipeGrp.add(s);});}
  const nU=72,pos=[],idx=[],top=C[2]+R+0.16;
  for(let k=0;k<=nU;k++){const u=2*Math.PI*k/nU,x=r*Math.cos(u),y=r*Math.sin(u),zb=Math.sqrt(Math.max(0,R*R-y*y));pos.push(C[0]+x,C[1]+y,C[2]+zb, C[0]+x,C[1]+y,top);}
  for(let k=0;k<nU;k++){const a=2*k,b=a+1,c=a+2,d=a+3;idx.push(a,c,b,b,c,d);}
  const gS=new THREE.BufferGeometry();gS.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));gS.setIndex(idx);gS.computeVertexNormals();
  pipeGrp.add(new THREE.Mesh(gS,mOngNho));
  const rimS=new THREE.Mesh(new THREE.RingGeometry(r*0.9,r,48),mOngNho);rimS.position.set(C[0],C[1],top);pipeGrp.add(rimS);
  const path=[];for(let k=0;k<=240;k++){const p=duongHan(2*Math.PI*k/240).T;path.push(new THREE.Vector3(p[0][3],p[1][3],p[2][3]));}
  const dash=new THREE.Line(new THREE.BufferGeometry().setFromPoints(path),new THREE.LineDashedMaterial({color:0x222222,dashSize:.008,gapSize:.006}));dash.computeLineDistances();pipeGrp.add(dash);
  /* vết hàn: đường cong tham số theo φ (không theo độ dài cung) để khớp đúng vị trí mỏ hàn */
  const cv=new THREE.Curve();cv.getPoint=(u,o)=>{const p=duongHan(2*Math.PI*u).T;return(o||new THREE.Vector3()).set(p[0][3],p[1][3],p[2][3]);};
  cv.getPointAt=cv.getPoint;cv.getTangentAt=(u,o)=>cv.getTangent(u,o);
  bead=new THREE.Mesh(new THREE.TubeGeometry(cv,240,0.0045,8,false),new THREE.MeshStandardMaterial({color:0xd9480f,emissive:0x5c1500,roughness:.6}));
  bead.geometry.setDrawRange(0,0);pipeGrp.add(bead);}

function build(){built=true;
  QD=lapQuyDao(240);
  const canvas=$('viewW');
  renderer=new THREE.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1));
  scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(38,1,0.01,30);camera.up.set(0,0,1);
  controls=new THREE.OrbitControls(camera,canvas);controls.enableDamping=true;
  scene.add(new THREE.HemisphereLight(0xffffff,0x667788,0.85));
  const dl=new THREE.DirectionalLight(0xffffff,0.75);dl.position.set(1.5,-2,3);scene.add(dl);
  const dl2=new THREE.DirectionalLight(0xffffff,0.25);dl2.position.set(-2,1.5,1);scene.add(dl2);
  buildPipes();
  sparks=new THREE.Points(new THREE.BufferGeometry().setFromPoints(Array.from({length:40},()=>new THREE.Vector3())),new THREE.PointsMaterial({color:0xffa31a,size:.009}));scene.add(sparks);
  /* robot GP7 */
  const mXam=new THREE.MeshStandardMaterial({color:0x3a3f46,roughness:.55,metalness:.35});
  const mXanh=new THREE.MeshStandardMaterial({color:0xe9e4d6,roughness:.5,metalness:.1});
  const mDen=new THREE.MeshStandardMaterial({color:0x26282b,roughness:.4,metalness:.5});
  robot.links=[cyl(.09,mXam),cyl(.06,mXanh),cyl(.045,mXanh),cyl(.05,mXanh),cyl(.038,mXanh),cyl(.03,mXam),cyl(.012,mDen)];
  const nozzle=new THREE.Mesh(new THREE.CylinderGeometry(.006,.016,.04,20),new THREE.MeshStandardMaterial({color:0xb08d57,metalness:.7,roughness:.3}));scene.add(nozzle);robot.nozzle=nozzle;
  const KT=[[.12,.05],[.075,.16],[.065,.14],[.058,.05],[.048,.10],[.042,.03]];
  robot.drums=KT.map((k,j)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(k[0],k[0],k[1],36),new THREE.MeshStandardMaterial({color:MAU6[j],roughness:.45,metalness:.15}));scene.add(m);return m;});
  robot.tags=GP7.ten.map((t,j)=>sprite(t,MAU6[j]));
  const foot=new THREE.Mesh(new THREE.CylinderGeometry(.13,.15,.03,40),mXam);foot.rotation.x=Math.PI/2;foot.position.z=.015;scene.add(foot);
  /* robot mờ để xem 1 trong 8 nghiệm */
  const mG=new THREE.MeshStandardMaterial({color:0xe64980,transparent:true,opacity:.42,depthWrite:false});
  ghost=new THREE.Group();scene.add(ghost);ghost.visible=false;ghost.links=[.07,.05,.04,.045,.034,.026,.01].map(r=>cyl(r,mG,ghost));
  /* hệ trục mỏ hàn n, s, a và tâm cổ tay W */
  arrows=[0x9466bd,0x2ca02c,0xd62728].map(c=>{const a=new THREE.ArrowHelper(new THREE.Vector3(1,0,0),new THREE.Vector3(),.09,c,.022,.012);a.line.material.depthTest=false;a.renderOrder=4;scene.add(a);return a;});
  /* hệ tọa độ D-H {0}…{6} gắn ở gốc từng hệ (chương 4): x đỏ, y xanh lá, z xanh dương (z_i là trục khớp i+1) */
  robot.frames=[];const AXC=[cssv('--x')||'#d23c3c',cssv('--y')||'#2f9e44',cssv('--z')||'#2b6fd6'];
  for(let i=0;i<7;i++){const g=new THREE.Group();g.matrixAutoUpdate=false;const L=i===0?0.2:0.12;
    [[1,0,0],[0,1,0],[0,0,1]].forEach((v,k)=>{const a=new THREE.ArrowHelper(new THREE.Vector3(v[0],v[1],v[2]),new THREE.Vector3(),L,new THREE.Color(AXC[k]).getHex(),.03,.016);
      a.line.material.depthTest=false;a.cone.material.depthTest=false;a.renderOrder=6;a.line.renderOrder=6;a.cone.renderOrder=6;g.add(a);
      const sp=axisLabel(['x','y','z'][k]+i,AXC[k]);sp.position.set(v[0]*(L+.03),v[1]*(L+.03),v[2]*(L+.03));g.add(sp);});
    scene.add(g);robot.frames.push(g);}
  wMark=new THREE.Mesh(new THREE.SphereGeometry(.018,16,12),new THREE.MeshStandardMaterial({color:0xd6336c}));scene.add(wMark);
  applyThemeW();
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change',applyThemeW);
  new MutationObserver(applyThemeW).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  /* bảng góc khớp, ô nhập góc, ô kích thước ống */
  $('wJoints').innerHTML=GP7.ten.map((t,j)=>`<tr><td><i class="wdot" style="background:${MAU6[j]}"></i><b>${t}</b><span class="wjn"> · ${TEN_DAY[j].split(' · ')[1]}</span></td><td class="num" id="wq${j}"></td><td class="num" id="wr${j}"></td><td class="num" id="wv${j}"></td>
    <td class="wbar"><span class="wlim">${GP7.ghRobot[j][0]}…${GP7.ghRobot[j][1]}°</span><span class="wtrack"><i id="wb${j}" style="background:${MAU6[j]}"></i></span></td></tr>`).join('');
  $('wTestJ').innerHTML=TEN_DAY.map((t,j)=>`<option value="${j}">${j+1} · ${t}</option>`).join('');
  $('wMan').innerHTML=GP7.ten.map((t,j)=>`<label><span><i class="wdot" style="background:${MAU6[j]}"></i>θ${SUBS[j+1]} · ${t}</span><input type="number" id="wm${j}" step="1" value="0" aria-label="theta ${j+1} (độ)"><small>${GP7.ghDH[j][0]}…${GP7.ghDH[j][1]}°</small></label>`).join('');
  GP7.ten.forEach((t,j)=>{const el=$('wm'+j);el.addEventListener('input',()=>el.classList.toggle('bad',!inLim((+el.value)*D2R,j)));el.addEventListener('keydown',e=>{if(e.key==='Enter')manGo();});});
  const PP=[['R','Bán kính ống lớn R',60,150],['r','Bán kính ống nhỏ r',20,140],['cx','Vị trí mối nối x',350,750],['cy','Vị trí mối nối y',-250,250],['h','Độ cao bệ đỡ (đáy ống lớn)',0,300]];
  $('wPipe').innerHTML=PP.map(([k,l,a,b])=>`<label><span>${l} (mm)</span><input type="range" id="wp_${k}r" min="${a}" max="${b}" step="5"><input type="number" id="wp_${k}" min="${a}" max="${b}" step="5"></label>`).join('');
  PP.forEach(([k])=>{const rg=$('wp_'+k+'r'),nb=$('wp_'+k);rg.addEventListener('input',()=>{nb.value=rg.value;pipeChanged();});nb.addEventListener('change',()=>{rg.value=nb.value;pipeChanged();});});
  fillPipeInputs();
  $('wSeek').max=QD.fr.length-1;
  computeVel();
  new ResizeObserver(resizeW).observe(canvas);new ResizeObserver(()=>drawChart()).observe($('wChart'));
  resizeW();setCam(cam,true);show(0);
  requestAnimationFrame(loop);
}
function applyThemeW(){if(!scene)return;scene.background=new THREE.Color(cssv('--scene'));if(grid)scene.remove(grid);
  grid=new THREE.GridHelper(2.4,24,new THREE.Color(cssv('--grid')),new THREE.Color(cssv('--grid')));grid.rotation.x=Math.PI/2;grid.position.set(.25,0,0);scene.add(grid);drawChart();}
function resizeW(){const c=renderer.domElement,w=c.clientWidth,h=c.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
  if(CAMS()[cam]&&(camera.aspect<1)!==camPortrait)setCam(cam,true);}

/* ---- góc nhìn ---- */
function CAMS(){const C=ONG.C;return{full:{p:[1.30,-1.30,0.95],t:[0.28,0,0.35]},joint:{p:[C[0]+0.58,C[1]-0.58,C[2]+0.45],t:[C[0],C[1],C[2]+0.08]},top:{p:[0.3,-0.001,2.1],t:[0.3,0,0]},
  side:{p:[0.35,-1.9,0.42],t:[0.35,0,0.42]},back:{p:[-0.9,-0.9,1.0],t:[0.25,0,0.35]}};}
let camPortrait=false;
function setCam(k,now){cam=k;if(QD)setTimeout(()=>show(cur));camPortrait=camera.aspect<1;$('wCam').value=k;controls.enabled=!(k==='weld'||k==='wrist');const cs=CAMS()[k];
  if(cs){camFrom={p0:camera.position.clone(),t0:controls.target.clone(),p1:V(cs.p),t1:V(cs.t),s:0};
    if(camera.aspect<1)camFrom.p1.sub(camFrom.t1).multiplyScalar(1.35).add(camFrom.t1);
    if(now){camera.position.copy(camFrom.p1);controls.target.copy(camFrom.t1);camFrom.s=1;controls.update();}}else camFrom=null;}
function followCam(f,Ts,T,dt){let tgt,pos;
  if(cam==='weld'){const tcp=col(T,3);let t=f.w?V(f.w.t):new THREE.Vector3(0,1,0);t.z=0;if(t.lengthSq()<1e-6)t.set(0,1,0);t.normalize();
    const ra=new THREE.Vector3(tcp.x-ONG.C[0],tcp.y-ONG.C[1],0);if(ra.lengthSq()<1e-8)ra.set(1,0,0);ra.normalize();
    const d=t.clone().applyAxisAngle(new THREE.Vector3(0,0,1),20*D2R);tgt=tcp.clone();
    pos=tcp.clone().addScaledVector(d,-0.34).addScaledVector(ra,0.12);pos.z+=0.10;}
  else{const W=col(Ts[5],3);tgt=W.clone();pos=W.clone().add(new THREE.Vector3(0.32,-0.42,0.22));}
  const k=Math.min(1,dt*6);controls.target.lerp(tgt,k);camera.position.lerp(pos,k);camera.lookAt(controls.target);}

/* ---- mặt cắt tại mối hàn (SVG nhỏ góc khung 3D) ---- */
function veMatCat(f,a){const svg=$('wCut');if(!f.w){svg.innerHTML=`<text x="0" y="0.35" text-anchor="middle" font-size=".16" fill="var(--muted)">${manQ?'Tư thế tự nhập':'Robot chưa ở'}</text><text x="0" y="0.58" text-anchor="middle" font-size=".16" fill="var(--muted)">${manQ?'(không ở mối hàn)':'mối hàn'}</text>`;return null;}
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

/* ---- vận tốc khớp khi hàn: q̇ = J⁻¹·[v; ω] (chương 6), so với sai phân Δq/Δt ---- */
function solve6(A,b){const n=6,M=A.map((r,i)=>[...r,b[i]]);for(let c=0;c<n;c++){let p=c;for(let r=c+1;r<n;r++)if(Math.abs(M[r][c])>Math.abs(M[p][c]))p=r;
  [M[p],M[c]]=[M[c],M[p]];for(let r=0;r<n;r++){if(r===c)continue;const f=M[r][c]/M[c][c];for(let k=c;k<=n;k++)M[r][k]-=f*M[c][k];}}return M.map((r,i)=>r[n]/r[i]);}
function computeVel(){const v=Math.max(0.1,+$('wVel').value||8)/1000,N=QD.N,i0=QD.nDi+QD.nTc,W=QD.fr.slice(i0,i0+N+1);
  const P=W.map(f=>[f.T[0][3],f.T[1][3],f.T[2][3]]);let len=0;for(let k=0;k<N;k++)len+=Math.hypot(P[k+1][0]-P[k][0],P[k+1][1]-P[k][1],P[k+1][2]-P[k][2]);
  const qd=[],qdF=[];let maxDiff=0,maxAbs=[0,0,0,0,0,0];
  for(let k=0;k<=N;k++){const a=(k-1+N)%N,b=(k+1)%N,Ta=W[a].T,Tb=W[b].T,Tk=W[k].T;
    const dt=Math.hypot(Tb[0][3]-Ta[0][3],Tb[1][3]-Ta[1][3],Tb[2][3]-Ta[2][3])/v;
    const s=[Tk[0][1],Tk[1][1],Tk[2][1]];
    const dR=(i,j)=>(Tb[i][j]-Ta[i][j])/dt,Wm=(i,j)=>dR(i,0)*Tk[j][0]+dR(i,1)*Tk[j][1]+dR(i,2)*Tk[j][2];   // Ṙ·Rᵀ = [ω]×
    const w=[(Wm(2,1)-Wm(1,2))/2,(Wm(0,2)-Wm(2,0))/2,(Wm(1,0)-Wm(0,1))/2];
    const x=solve6(jacobian(W[k].q),[v*s[0],v*s[1],v*s[2],...w]).map(z=>z/D2R);qd.push(x);
    const qa=W[k===0?N-1:k-1].q,qb=W[k===N?1:k+1].q;const f=[0,1,2,3,4,5].map(j=>wrapPi(qb[j]-qa[j])/dt/D2R);qdF.push(f);
    for(let j=0;j<6;j++){maxAbs[j]=Math.max(maxAbs[j],Math.abs(x[j]));maxDiff=Math.max(maxDiff,Math.abs(x[j]-f[j]));}}
  const big=Math.max(...maxAbs);VEL={qd,qdF,maxAbs,len,time:len/v,v,rel:maxDiff/(big||1)};
  const worst=maxAbs.map((m,j)=>m/VMAX[j]);const jw=worst.indexOf(Math.max(...worst));
  $('wVelOut').innerHTML=`Đường hàn dài <b>${vn(len*1000)} mm</b>, hàn hết một vòng mất <b>${vn(len/v,1)} s</b>.<br>
   Ở mỗi điểm: v = tốc độ hàn × s (hướng đi), ω tính từ sự đổi hướng của R = [n s a], rồi giải <b>J(q)·q̇ = [v; ω]</b> ra q̇.<br>
   Vận tốc lớn nhất: ${GP7.ten.map((t,j)=>`${t} ${vn(maxAbs[j],1)}`).join(' · ')} (°/s).<br>
   So với tốc độ tối đa của GP7 (S 375, L 315, U 410, R 550, B 550, T 1000 °/s): khớp ${GP7.ten[jw]} dùng nhiều nhất, khoảng <b>${vn(worst[jw]*100,1)}%</b>. ${worst[jw]<1?'<span class="wok">Robot thừa sức.</span>':'<span class="wwarn">Vượt tốc độ tối đa, phải giảm tốc độ hàn.</span>'}<br>
   Kiểm chứng: q̇ từ J⁻¹ và q̇ từ sai phân Δq/Δt chênh nhau tối đa ${vn(VEL.rel*100,2)}% (do chia đường hàn thành 240 đoạn).`;}

/* ---- đồ thị (canvas 2D) ---- */
let chartBox=null;
function drawChart(){const cv=$('wChart');if(!cv||!QD)return;const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;const dpr=Math.min(2,window.devicePixelRatio||1);
  cv.width=w*dpr;cv.height=h*dpr;const g=cv.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);
  const ink=cssv('--ink'),mut=cssv('--muted'),line=cssv('--line');const mode=$('wChartMode').value;
  const L=44,Rr=12,T=12,B=36,pw=w-L-Rr,ph=h-T-B;let xs,ys,xmin,xmax,xl;
  if(mode==='q'){xmin=0;xmax=QD.fr.length-1;xs=QD.fr.map((f,i)=>i);ys=[0,1,2,3,4,5].map(j=>QD.fr.map(f=>dhToRobot(f.q)[j]));xl='khung hình';}
  else{xmin=0;xmax=360;xs=VEL.qd.map((_,k)=>k*360/QD.N);ys=[0,1,2,3,4,5].map(j=>VEL.qd.map(x=>x[j]));xl='φ (°)';}
  let ymin=Infinity,ymax=-Infinity;ys.forEach(a=>a.forEach(y=>{ymin=Math.min(ymin,y);ymax=Math.max(ymax,y);}));
  const span=ymax-ymin||1,stp=[1,2,5,10,20,30,45,60,90,180].find(s=>span/s<=6)||180;ymin=Math.floor(ymin/stp)*stp;ymax=Math.ceil(ymax/stp)*stp;
  const X=x=>L+(x-xmin)/(xmax-xmin)*pw,Y=y=>T+(ymax-y)/(ymax-ymin)*ph;
  if(mode==='q'){const a=QD.nDi+QD.nTc,b=a+QD.N;g.fillStyle='rgba(217,72,15,.10)';g.fillRect(X(a),T,X(b)-X(a),ph);}
  g.font='11px IBM Plex Mono, monospace';g.fillStyle=mut;g.strokeStyle=line;g.lineWidth=1;g.textAlign='right';g.textBaseline='middle';
  for(let y=ymin;y<=ymax+1e-9;y+=stp){g.beginPath();g.moveTo(L,Y(y));g.lineTo(L+pw,Y(y));g.stroke();g.fillText(String(y).replace('-','−'),L-4,Y(y));}
  g.textAlign='center';g.textBaseline='top';const xt=mode==='q'?[0,100,200,300,400]:[0,90,180,270,360];xt.forEach(x=>{if(x<=xmax)g.fillText(x,X(x),T+ph+4);});
  g.fillText(xl,L+pw/2,T+ph+19);
  ys.forEach((a,j)=>{g.strokeStyle=MAU6[j];g.lineWidth=1.8;g.beginPath();a.forEach((y,i)=>{const px=X(xs[i]),py=Y(y);i?g.lineTo(px,py):g.moveTo(px,py);});g.stroke();});
  let cx=null;if(mode==='q')cx=cur;else{const f=QD.fr[cur];if(f.gd===3&&!manQ)cx=f.phi/D2R;}
  if(cx!=null){g.strokeStyle=ink;g.lineWidth=1.2;g.setLineDash([4,3]);g.beginPath();g.moveTo(X(cx),T);g.lineTo(X(cx),T+ph);g.stroke();g.setLineDash([]);}
  chartBox={L,pw,xmin,xmax,mode};
  $('wChartLeg').innerHTML=GP7.ten.map((t,j)=>`<span><i style="background:${MAU6[j]}"></i>${t}</span>`).join('');}
function chartSeek(e){if(!chartBox)return;const r=$('wChart').getBoundingClientRect();const x=chartBox.xmin+(e.clientX-r.left-chartBox.L)/chartBox.pw*(chartBox.xmax-chartBox.xmin);
  playing=false;manQ=null;manAnim=null;
  if(chartBox.mode==='q')show(Math.round(Math.max(0,Math.min(QD.fr.length-1,x))));else show(frameOfPhi(Math.max(0,Math.min(359.9,x))));}

/* ---- 8 nghiệm động học ngược ---- */
function solInfo(q,T){const {Ts}=fk(q);const S=col(Ts[1],3),E=col(Ts[2],3),Wc=col(Ts[4],3);const u=Wc.clone().sub(S).normalize(),e=E.clone().sub(S);
  const off=e.clone().addScaledVector(u,-e.dot(u));const pW=ik(T).pW;const toward=Math.abs(wrapPi(q[0]-Math.atan2(pW[1],pW[0])))<PI/2;
  return{vai:toward?'quay về phía điểm':'với qua đầu',khuyu:off.z>=0?'khuỷu trên':'khuỷu dưới',cotay:q[4]>=0?'θ₅ > 0':'θ₅ < 0',ok:q.every((v,j)=>inLim(v,j))};}
function findSols(){const f=QD.fr[cur];let T=f.T,i=cur;if(!T||manQ){i=frameOfPhi(0);T=QD.fr[i].T;}if(i!==cur){manQ=null;show(i);}playing=false;
  const q0=QD.fr[cur].q;sols8=ik(T).Q;let used=-1,best=1e9;sols8.forEach((s,k)=>{const d=Math.hypot(...s.map((v,j)=>wrapPi(v-q0[j])));if(d<best){best=d;used=k;}});
  $('wSolMsg').innerHTML=`Tại khung hình ${cur+1}${QD.fr[cur].gd===3?` (φ = ${vn(QD.fr[cur].phi/D2R)}°)`:''}: tìm được <b>${sols8.length} nghiệm</b>. Nghiệm có viền xanh là nghiệm chương trình đang dùng (gần tư thế trước nhất). Hai nghiệm chỉ khác nhau ở cổ tay (R ± 180°, B đổi dấu, T ± 180°) cho thân robot y hệt nhau, nên robot mờ trùng robot thật.`;
  $('wSols').innerHTML=sols8.map((s,k)=>{const n=solInfo(s,T),r=dhToRobot(s);return `<button type="button" class="wsol${k===used?' used':''}" data-k="${k}" aria-pressed="false">
    <b>Nghiệm ${k+1}</b> ${n.ok?'<span class="wok">trong giới hạn</span>':'<span class="wwarn">vượt giới hạn</span>'}<br><small>${n.vai} · ${n.khuyu} · ${n.cotay}</small><br>
    <code>${GP7.ten.map((t,j)=>`${t} ${vn(r[j],0)}°`).join('  ')}</code></button>`;}).join('');
  solSel=-1;ghost.visible=false;$('wGhostKey').hidden=true;}
function showGhost(q){const {T,Ts}=fk(q);const P=Ts.map(M=>col(M,3)),Z=Ts.map(M=>col(M,2)),tcp=col(T,3),s0=P[0].clone().addScaledVector(Z[0],GP7.d[0]);const L=ghost.links;
  between(L[0],P[0],s0);between(L[1],s0,P[1]);between(L[2],P[1],P[2]);between(L[3],P[2],P[3]);between(L[4],P[3],P[4]);between(L[5],P[5],P[6]);between(L[6],P[6],tcp);ghost.visible=true;$('wGhostKey').hidden=false;}

/* ---- nhập 6 góc khớp ---- */
function manGo(){const q1=GP7.ten.map((t,j)=>(+$('wm'+j).value||0)*D2R);clearTest();playing=false;manAnim={q0:qNow(),q1,t:0};manQ=manAnim.q0.slice();show(cur);}
function manFill(q){q.forEach((v,j)=>{const el=$('wm'+j);el.value=(+(v/D2R).toFixed(2));el.classList.toggle('bad',!inLim(v,j));});}

/* ---- đổi kích thước ống ---- */
function fillPipeInputs(){const v={R:ONG.R*1000,r:ONG.r*1000,cx:ONG.C[0]*1000,cy:ONG.C[1]*1000,h:(ONG.C[2]-ONG.R)*1000};
  for(const k in v){$('wp_'+k).value=Math.round(v[k]);$('wp_'+k+'r').value=Math.round(v[k]);}}
let pipeTimer=null;function pipeChanged(){clearTimeout(pipeTimer);pipeTimer=setTimeout(applyPipe,120);}
function applyPipe(){const g=k=>(+$('wp_'+k).value)/1000;const R=g('R'),r=g('r'),cx=g('cx'),cy=g('cy'),h=g('h');const msg=$('wPipeMsg');
  if(!(r<=R-0.01)){fillPipeInputs();msg.className='wpmsg bad';msg.textContent='Ống nhỏ phải nhỏ hơn ống lớn ít nhất 10 mm (r ≤ R − 10) thì mới có mối nối chữ T. Đã trả các ô về kích thước cũ.';return;}
  const old={R:ONG.R,r:ONG.r,C:ONG.C.slice()};ONG.R=R;ONG.r=r;ONG.C=[cx,cy,R+h];
  let bad=null;for(let k=0;k<72&&bad===null;k++){const phi=2*PI*k/72;if(!ik(duongHan(phi).T).Q.length)bad=phi;}
  let Q2=null;if(bad==null){try{Q2=lapQuyDao(240);}catch(e){bad=-1;}}
  if(bad!=null){ONG.R=old.R;ONG.r=old.r;ONG.C=old.C;fillPipeInputs();msg.className='wpmsg bad';
    msg.innerHTML=`<b>Robot không với tới</b>${bad>=0?` điểm hàn ở φ = ${Math.round(bad/D2R)}°`:' điểm tiếp cận'}: tâm cổ tay nằm ngoài vùng làm việc (định lý cos cho |c₃| &gt; 1, chương 5). Đã trả các ô về kích thước cũ.`;return;}
  QD=Q2;manQ=null;manAnim=null;sols8=[];$('wSols').innerHTML='';$('wSolMsg').textContent='';ghost.visible=false;$('wGhostKey').hidden=true;
  buildPipes();computeVel();cur=Math.min(cur,QD.fr.length-1);
  const out=QD.trong.map((ok,j)=>ok?null:GP7.ten[j]).filter(Boolean);
  msg.className='wpmsg '+(out.length?'warn':'ok');
  msg.innerHTML=out.length?`Robot với tới cả vòng hàn nhưng <b>khớp ${out.join(', ')} vượt giới hạn</b> ở vài khung hình (thanh màu chuyển đỏ). Thử dời ống lại gần hoặc hạ thấp.`
    :`Robot với tới cả vòng hàn, <b>cả 6 khớp trong giới hạn</b>. Sai số FK lớn nhất ${sup(QD.loiMax)} mm.`;
  if(cam==='joint')setCam('joint');show(cur);}

/* ---- vẽ một khung hình ---- */
function qNow(){const q=(manQ?manQ:QD.fr[cur].q).slice();if(testDeg)q[testJ]+=testDeg*D2R;return q;}
function show(i){cur=Math.max(0,Math.min(QD.fr.length-1,i|0));const fr=QD.fr[cur],f=manQ?{gd:0,w:null,T:null}:fr,q=qNow(),{T,Ts}=fk(q);
  const P=Ts.map(M=>col(M,3)),Z=Ts.map(M=>col(M,2)),tcp=col(T,3);
  const s0=P[0].clone().addScaledVector(Z[0],GP7.d[0]);
  const L=robot.links;between(L[0],P[0],s0);between(L[1],s0,P[1]);between(L[2],P[1],P[2]);between(L[3],P[2],P[3]);between(L[4],P[3],P[4]);between(L[5],P[5],P[6]);
  between(L[6],P[6],tcp.clone().addScaledVector(Z[6],-0.03));
  robot.nozzle.position.copy(tcp).addScaledVector(Z[6],-0.02);robot.nozzle.quaternion.setFromUnitVectors(UPY,Z[6].clone().negate());
  const dp=[P[0].clone().addScaledVector(Z[0],0.2),P[1],P[2],P[3].clone().addScaledVector(Z[3],0.2),P[4],P[5].clone().addScaledVector(Z[5],0.045)];
  robot.drums.forEach((m,j)=>drumAt(m,dp[j],Z[j]));
  const side=[new THREE.Vector3(0.15,-0.1,0),Z[1].clone().multiplyScalar(-0.13),Z[2].clone().multiplyScalar(-0.11),new THREE.Vector3(0,0,0.08),Z[4].clone().multiplyScalar(-0.09),new THREE.Vector3(0,0,0.07)];
  robot.tags.forEach((s,j)=>{s.position.copy(dp[j]).add(side[j]);s.visible=$('wTags').checked&&cam!=='weld';});
  const R=[col(T,0),col(T,1),col(T,2)];arrows.forEach((a,k)=>{a.position.copy(tcp);a.setDirection(R[k]);a.visible=$('wAxes').checked;});
  const fon=$('wFrames').getAttribute('aria-pressed')==='true';
  robot.frames.forEach((g,i)=>{g.visible=fon;if(fon){g.matrix.set(...Ts[i][0],...Ts[i][1],...Ts[i][2],...Ts[i][3]);g.matrixWorldNeedsUpdate=true;}});
  wMark.position.copy(P[4]);wMark.visible=$('wAxes').checked;
  /* vết hàn */
  const iw0=QD.nDi+QD.nTc;let done=0;if(fr.gd===3)done=cur-iw0;else if(fr.gd>3)done=QD.N;bead.geometry.setDrawRange(0,Math.max(0,done)*8*6);
  const hot=f.gd===3&&!testDeg&&playing;sparks.visible=hot;
  if(hot){const a=sparks.geometry.attributes.position;for(let k=0;k<a.count;k++)a.setXYZ(k,tcp.x+(Math.random()-.5)*.03,tcp.y+(Math.random()-.5)*.03,tcp.z+Math.random()*.025);a.needsUpdate=true;}
  /* bảng */
  const gr=dhToRobot(q),vk=f.gd===3&&!testDeg?VEL.qd[cur-iw0]:null;
  for(let j=0;j<6;j++){$('wq'+j).textContent=vn(q[j]/D2R);$('wr'+j).textContent=vn(gr[j]);$('wv'+j).textContent=vk?vn(vk[j]):'–';
    const g=GP7.ghRobot[j],u=(gr[j]-g[0])/(g[1]-g[0]);const b=$('wb'+j);b.style.left=Math.max(0,Math.min(100,u*100))+'%';b.parentNode.classList.toggle('bad',!inLim(q[j],j));}
  $('wPhase').textContent=manQ?'Tư thế tự nhập: động học thuận T = A₁·A₂·…·A₆·T mỏ hàn':testDeg?`Đang thử khớp ${GP7.ten[testJ]}: lệch ${testDeg>0?'+':''}${testDeg}° (mỏ hàn rời đường hàn)`:GD[f.gd];
  $('wPhase').className='wphase g'+f.gd+(testDeg||manQ?' test':'');
  $('wSeek').value=cur;$('wFrame').textContent=`${cur+1}/${QD.fr.length}`;
  const cut=veMatCat(f,R[2]);
  const mm=v=>`(${vn(v.x*1000)}; ${vn(v.y*1000)}; ${vn(v.z*1000)})`;
  let h='';
  h+=f.gd===3?`<div><small>Bước 1 · điểm hàn</small>φ = ${vn(f.phi/D2R)}° → P = ${mm(tcp)} mm</div>`:`<div><small>Đầu mỏ hàn (TCP)</small>${mm(tcp)} mm</div>`;
  h+=`<div><small>Bước 2 · hướng mỏ hàn a</small>(${vn(R[2].x,3)}; ${vn(R[2].y,3)}; ${vn(R[2].z,3)})${cut?`<br>nghiêng ${cut.g1.toFixed(0)}° với ống lớn, ${cut.g2.toFixed(0)}° với ống nhỏ`:''}</div>`;
  let sol='';if(f.T&&!testDeg){const r=ik(f.T);sol=`<br>${r.Q.length} nghiệm, dùng nghiệm gần tư thế trước nhất`;}
  h+=`<div><small>Bước 3 · tâm cổ tay W</small>${mm(P[4])} mm${sol}</div>`;
  if(f.T&&!testDeg){const err=1000*Math.hypot(T[0][3]-f.T[0][3],T[1][3]-f.T[1][3],T[2][3]-f.T[2][3]);h+=`<div><small>Kiểm chứng FK(q) − P</small>${sup(err)} mm</div>`;}
  $('wInfo').innerHTML=h;
  $('wManOut').innerHTML=manQ?`<div class="mat" style="margin-top:10px">${matHTML(T,'⁰T đầu mỏ hàn = A₁·A₂·A₃·A₄·A₅·A₆·T mỏ hàn (m)')}</div><p class="note">Góc robot trên tay dạy: ${GP7.ten.map((t,j)=>`${t} = ${vn(gr[j])}°`).join(', ')}.</p>`:'';
  const dJ=det(jacobian(q));$('wJac').innerHTML=`det J = <b>${vn(dJ*1000,2)}·10⁻³</b> · sin θ₅ = <b>${vn(Math.sin(q[4]),2)}</b>`+
    (Math.abs(Math.sin(q[4]))<0.05?' <span class="wwarn">gần kỳ dị cổ tay (θ₅ ≈ 0)</span>':Math.abs(dJ)<1e-3?' <span class="wwarn">gần kỳ dị</span>':' <span class="wok">xa kỳ dị</span>');
  $('wPlay').textContent=playing?'Dừng':'Chạy';$('wPlay').classList.toggle('is-playing',playing);
  drawChart();
}
function loop(t){requestAnimationFrame(loop);const vis=root.offsetParent!==null&&!document.getElementById('lab').hidden;if(!vis){lastT=t;return;}
  const dt=Math.min(0.1,(t-(lastT||t))/1000);lastT=t;
  if(manAnim){manAnim.t=Math.min(1,manAnim.t+dt/0.9);const e=manAnim.t<.5?2*manAnim.t*manAnim.t:1-Math.pow(-2*manAnim.t+2,2)/2;
    manQ=manAnim.q0.map((v,j)=>v+(manAnim.q1[j]-v)*e);if(manAnim.t>=1)manAnim=null;show(cur);}
  if(playing){acc+=dt*30*speed;if(acc>=1){const n=Math.floor(acc);acc-=n;if(cur+n>=QD.fr.length-1){show(QD.fr.length-1);playing=false;show(cur);}else show(cur+n);}}
  if(camFrom&&camFrom.s<1){camFrom.s=Math.min(1,camFrom.s+dt*2.2);const e=camFrom.s<1?1-Math.pow(1-camFrom.s,3):1;
    camera.position.lerpVectors(camFrom.p0,camFrom.p1,e);controls.target.lerpVectors(camFrom.t0,camFrom.t1,e);}
  if(cam==='weld'||cam==='wrist'){const {T,Ts}=fk(qNow());followCam(manQ?{w:null}:QD.fr[cur],Ts,T,dt);}
  else controls.update();
  renderer.render(scene,camera);}
function play(on){if(on&&cur>=QD.fr.length-1)cur=0;playing=on;if(on){clearTest();manQ=null;manAnim=null;ghost.visible=false;$('wGhostKey').hidden=true;}show(cur);}
function setTest(v){testDeg=Math.max(-180,Math.min(180,Math.round(v)||0));$('wTest').value=testDeg;if(document.activeElement!==$('wTestV'))$('wTestV').value=testDeg;}
function clearTest(){testDeg=0;$('wTest').value=0;$('wTestV').value=0;}
function frameOfPhi(deg){return QD.nDi+QD.nTc+Math.round(((deg%360)+360)%360/360*QD.N);}
function csv(){const rows=[['khung','giai_doan','phi_deg','th1','th2','th3','th4','th5','th6','S','L','U','R','B','T','x_mm','y_mm','z_mm','qd_S','qd_L','qd_U','qd_R','qd_B','qd_T'].join(',')];const i0=QD.nDi+QD.nTc;
  QD.fr.forEach((f,i)=>{const p=fk(f.q).T,r=dhToRobot(f.q),v=f.gd===3?VEL.qd[i-i0]:null;
    rows.push([i+1,f.gd,f.phi==null?'':(f.phi/D2R).toFixed(3),...f.q.map(x=>(x/D2R).toFixed(4)),...r.map(x=>x.toFixed(4)),...[0,1,2].map(k=>(p[k][3]*1000).toFixed(3)),...(v?v.map(x=>x.toFixed(3)):['','','','','',''])].join(','));});
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['﻿'+rows.join('\r\n')],{type:'text/csv;charset=utf-8'}));a.download='goc-khop-gp7-han-ong.csv';document.body.appendChild(a);a.click();
  setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},1000);}

/* ---- sự kiện ---- */
$('wPlay').addEventListener('click',()=>play(!playing));
$('wRestart').addEventListener('click',()=>{cur=0;play(true);});
$('wSpeed').addEventListener('change',e=>speed=+e.target.value);
$('wSeek').addEventListener('input',e=>{playing=false;manQ=null;manAnim=null;show(+e.target.value);});
$('wCam').addEventListener('change',e=>setCam(e.target.value));
['wTags','wAxes'].forEach(id=>$(id).addEventListener('change',()=>show(cur)));
$('wFrames').addEventListener('click',e=>{const on=e.currentTarget.getAttribute('aria-pressed')!=='true';e.currentTarget.setAttribute('aria-pressed',on);
  e.currentTarget.textContent=on?'Ẩn hệ tọa độ':'Hiện hệ tọa độ';if(built)show(cur);});
$('wFade').addEventListener('change',e=>{if(built){setFaded(e.target.checked);show(cur);}});
$('wTestJ').addEventListener('change',e=>{testJ=+e.target.value;setTest(+$('wTestV').value);show(cur);});
$('wTest').addEventListener('input',e=>{playing=false;testJ=+$('wTestJ').value;setTest(+e.target.value);$('wTestV').value=testDeg;show(cur);});
$('wTestV').addEventListener('input',e=>{const v=parseFloat(e.target.value);if(isNaN(v))return;playing=false;testJ=+$('wTestJ').value;setTest(v);show(cur);});
$('wTestOff').addEventListener('click',()=>{clearTest();show(cur);});
$('wCsv').addEventListener('click',()=>{if(built)csv();});
$('wChartMode').addEventListener('change',drawChart);
{let drag=false;const cv=$('wChart');cv.addEventListener('pointerdown',e=>{drag=true;cv.setPointerCapture(e.pointerId);chartSeek(e);});
  cv.addEventListener('pointermove',e=>{if(drag)chartSeek(e);});cv.addEventListener('pointerup',()=>drag=false);cv.addEventListener('pointercancel',()=>drag=false);}
$('wSolFind').addEventListener('click',()=>{if(built)findSols();});
$('wSolClear').addEventListener('click',()=>{solSel=-1;ghost.visible=false;$('wGhostKey').hidden=true;document.querySelectorAll('.wsol').forEach(b=>b.setAttribute('aria-pressed','false'));});
$('wSols').addEventListener('click',e=>{const b=e.target.closest('.wsol');if(!b)return;const k=+b.dataset.k;
  document.querySelectorAll('.wsol').forEach(x=>x.setAttribute('aria-pressed',x===b?'true':'false'));solSel=k;showGhost(sols8[k]);manFill(sols8[k]);});
$('wManGo').addEventListener('click',manGo);
$('wManGet').addEventListener('click',()=>{if(built)manFill(qNow());});
$('wManOff').addEventListener('click',()=>{manQ=null;manAnim=null;if(built)show(cur);});
$('wVel').addEventListener('change',()=>{if(built){computeVel();show(cur);}});
$('wPipeReset').addEventListener('click',()=>{ONG.R=ONG0.R;ONG.r=ONG0.r;ONG.C=ONG0.C.slice();fillPipeInputs();applyPipe();});
document.addEventListener('click',e=>{const b=e.target.closest('[data-weld]');if(!b)return;e.preventDefault();
  if(curCh!==7)goChapter(7,{keepScroll:true});if(!built)build();const [k,v]=b.dataset.weld.split(':');let tgt=null;
  if(k!=='cam'){manQ=null;manAnim=null;}
  if(k==='play'){cur=0;play(true);}else if(k==='phi'){playing=false;clearTest();show(frameOfPhi(+v));}
  else if(k==='cam'){setCam(v);if(v==='weld'&&QD.fr[cur].gd!==3)show(frameOfPhi(30));}
  else if(k==='test'){playing=false;testJ=+v;$('wTestJ').value=v;setTest(40);if(QD.fr[cur].gd!==3)cur=frameOfPhi(60);show(cur);}
  else if(k==='sols'){playing=false;clearTest();show(frameOfPhi(+(v||0)));findSols();tgt='wSolCard';}
  else if(k==='chart'){$('wChartMode').value=v||'q';drawChart();tgt='wChartCard';}
  showLabOnPhone();if(tgt)setTimeout(()=>$(tgt).scrollIntoView({behavior:'smooth',block:'start'}),400);});
window.weldOnChapter=function(n){if(n!==7)return;if(!built)build();else{resizeW();show(cur);}};
if(typeof curCh!=='undefined'&&curCh===7)window.weldOnChapter(7);

/* đo chiều cao khung 3D đang hiện (và thanh Lý thuyết/Robot 3D trên điện thoại) để thẻ bên dưới cuộn tới không bị khung che */
(function(){const lab=document.getElementById('lab');if(!lab||!window.ResizeObserver)return;const seg=document.getElementById('seg');
  const upd=()=>{const st=[...lab.querySelectorAll(':scope>.stage')].find(e=>e.offsetHeight);lab.style.setProperty('--stageH',(st?st.offsetHeight:0)+'px');
    if(seg)lab.style.setProperty('--segH',(seg.offsetHeight||0)+'px');};
  const ro=new ResizeObserver(upd);lab.querySelectorAll(':scope>.stage').forEach(e=>ro.observe(e));if(seg)ro.observe(seg);upd();})();
})();

