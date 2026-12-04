'use strict';
// A small triangle-free polygon renderer. All parts share a depth-sorted face list.
window.drawModel=(()=>{
 const meshes=new Map(), sp=(v,p)=>Math.sign(v)*Math.pow(Math.abs(v),p);
 function ellipsoid(out,center,size,color,round=1,tilt=0,roll=0,topRound=round){
  const ring=(lat,lon)=>{
   const profile=lat>0?topRound:round; const c=sp(Math.cos(lat),profile),x=c*sp(Math.cos(lon),round)*size[0],y=sp(Math.sin(lat),profile)*size[1],z=c*sp(Math.sin(lon),round)*size[2];
   const tx=x*Math.cos(roll)-y*Math.sin(roll),ty=x*Math.sin(roll)+y*Math.cos(roll);
   return [center[0]+tx,center[1]+ty*Math.cos(tilt)-z*Math.sin(tilt),center[2]+ty*Math.sin(tilt)+z*Math.cos(tilt)];
  };
  for(let i=0;i<16;i++)for(let j=0;j<36;j++){const a=i*Math.PI/16-Math.PI/2,b=(i+1)*Math.PI/16-Math.PI/2,c=j*Math.PI/18,d=(j+1)*Math.PI/18;
   out.push({points:[ring(a,c),ring(b,c),ring(b,d),ring(a,d)],color});
  }
 }
 const white=[239,245,243],rim=[205,216,215],dark=[41,51,53],green=[110,236,133];
 function make(kind,hi){
  let out=[];
  if(kind==='case'){
   // The reference shows upright stems and one earbud raised above the open lid.
   ellipsoid(out,[0,.36,-.31],[.76,.36,.18],white,.56,-.18);
   ellipsoid(out,[0,.38,-.16],[.66,.25,.10],rim,.63,-.18);
   ellipsoid(out,[0,.07,-.04],[.30,.041,.045],[136,144,142],.55);
   for(const side of [-1,1]){
    const x=side*.40,y=side===1?.92:.46;
    ellipsoid(out,[x,y-.31,.02],[.097,.34,.11],white,.63);
    ellipsoid(out,[x,y,.04],[.31,.29,.26],white,.92,0,side*.36);
    ellipsoid(out,[x-side*.19,y+.013,.245],[.064,.13,.033],dark,.9,0,-side*.27);
    ellipsoid(out,[x+side*.06,y+.041,.294],[.053,.040,.021],dark,.88);
    ellipsoid(out,[x+side*.075,y+.25,.13],[.104,.025,.035],dark,.78,0,-side*.34);
   }
   ellipsoid(out,[0,-.64,0],[.77,.70,.34],white,.60,0,0,.24);
   ellipsoid(out,[0,-.15,.337],[.024,.025,.014],green);
  }else{
   ellipsoid(out,[.05,-.36,0],[.19,.86,.20],white,.62,0,-.15);
   ellipsoid(out,[-.06,-1.16,.02],[.16,.045,.15],rim,.7);
   ellipsoid(out,[-.09,.49,.01],[.52,.46,.39],white,.83,0,.24);
   ellipsoid(out,[-.43,.56,.20],[.24,.20,.13],dark,.82,-.18,.18);
   ellipsoid(out,[.14,.65,.34],[.14,.042,.03],dark,.8,0,.2);
   ellipsoid(out,[.076,-.37,.19],[.094,.25,.026],hi?[135,229,159]:rim,.78,0,-.15);
  }return out;
 }
 return function(canvas,{kind='case',angle=0,highlight=false,gesture=null,time=0}={}){
  const key=kind+highlight;if(!meshes.has(key))meshes.set(key,make(kind,highlight));
  const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height,scale=Math.min(w,h)*(kind==='case'?.29:.34);
  const yaw=kind==="case"?angle:angle-.12; const c=Math.cos(yaw),s=Math.sin(yaw),tilt=kind==="case"?.045:.17,ct=Math.cos(tilt),st=Math.sin(tilt);
  const rotate=([x,y,z])=>{const a=c*x+s*z,b=c*z-s*x;return [a,ct*y-st*b,st*y+ct*b];};
  const screen=([x,y,z])=>[w/2+x*scale/(1-z*.045),h*(kind==="case"?.50:.53)-y*scale/(1-z*.045)];
  ctx.clearRect(0,0,w,h);
  const faces=[];
  for(const f of meshes.get(key)){
   const pts=f.points.map(rotate),[a,b,d]=[pts[0],pts[1],pts[2]];
   const u=b.map((v,i)=>v-a[i]),v=d.map((val,i)=>val-a[i]);
   const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],length=Math.hypot(...n);
   if(!length||n[2]<=0)continue;
   const shade=.73+.27*Math.max(0,(-n[0]*.43+n[1]*.61+n[2]*.66)/length);
   faces.push({z:pts.reduce((a,p)=>a+p[2],0),p:pts.map(screen),color:'rgb('+f.color.map(v=>Math.min(255,Math.round(v*shade+5))).join(',')+')'});
  }
  faces.sort((a,b)=>a.z-b.z);ctx.lineWidth=.85;ctx.lineJoin='round';
  for(const f of faces){ctx.beginPath();f.p.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=ctx.strokeStyle=f.color;ctx.fill();ctx.stroke();}
  if(highlight&&c>.35){const p=screen(rotate(kind==='case'?[0,-.15,.35]:[.075,-.37,.23]));ctx.strokeStyle='#237748';ctx.lineWidth=2.8;ctx.beginPath();ctx.arc(...p,scale*(.15+.025*Math.sin(time*3)),0,Math.PI*2);ctx.stroke();}
  if((gesture==='up'||gesture==='down')&&c>.35){
   const p=screen(rotate([.20,-.35,.24])), direction=gesture==='up'?-1:1;
   const tip=p[1]+direction*scale*.20,base=p[1]-direction*scale*.20;
   ctx.strokeStyle='#17693b';ctx.lineWidth=4;ctx.lineCap='round';ctx.beginPath();
   ctx.moveTo(p[0],base);ctx.lineTo(p[0],tip);ctx.lineTo(p[0]-7,tip-direction*9);
   ctx.moveTo(p[0],tip);ctx.lineTo(p[0]+7,tip-direction*9);ctx.stroke();
  }
 };
})();