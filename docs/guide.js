'use strict';
const byId=id=>document.getElementById(id);
const steps={
 open:['Откройте футляр','Оставьте оба наушника внутри. Поднесите открытый футляр к разблокированному iPhone.','На экране iPhone появилось окно настройки.','case'],
 connect:['Подтвердите подключение','Нажмите «Подключить» в окне настройки iPhone и следуйте подсказкам телефона.','В настройках Bluetooth рядом с AirPods указано «Подключено».','case'],
 manual:['Дважды коснитесь футляра','При открытой крышке дважды коснитесь передней панели футляра в отмеченной области.','Индикатор на передней панели мигает белым.','case',true],
 bluetooth:['Выберите AirPods','Откройте «Настройки» → Bluetooth на iPhone. Выберите AirPods в списке устройств и вернитесь к руководству.','Рядом с названием наушников указано «Подключено».','case'],
 wear:['Включите аудиозапись','Наденьте подключённые наушники и запустите плейлист с несколькими треками.','Вы слышите звук в наушниках.','bud'],
 pause:['Сожмите ножку','Найдите отмеченную область на ножке любого наушника. Сожмите её один раз и отпустите.','Воспроизведение остановилось.','bud',true],
 resume:['Продолжите воспроизведение','Ещё раз сожмите ножку наушника и отпустите.','Музыка снова играет.','bud',true],
 forward:['Следующий трек','Дважды быстро сожмите ножку любого наушника. Между сжатиями отпускайте её.','В плеере сменилось название трека.','bud',true],
 previous:['Предыдущий трек','Трижды быстро сожмите ножку наушника, каждый раз отпуская её.','Плеер вернулся к предыдущему треку.','bud',true],
 volumeUp:['Сделайте громче','Проведите пальцем вверх по области управления на ножке в сторону головки наушника.','Громкость увеличилась. Уровень можно проверить по индикатору телефона.','bud','up'],
 volumeDown:['Сделайте тише','Проведите пальцем вниз по той же области к концу ножки.','Громкость уменьшилась.','bud','down']
};
const routes={pair:['open','connect'],manual:['open','manual','bluetooth'],music:['wear','pause','resume','forward','previous','volumeUp','volumeDown']};
let route='pair', index=0, done=false;
try{const saved=JSON.parse(localStorage.getItem('airpods-guide-v1'));if(saved && Object.hasOwn(routes,saved.route)&&Number.isInteger(saved.index)&&saved.index>=0&&saved.index<routes[saved.route].length){route=saved.route;index=saved.index;done=saved.done===true && index===routes[route].length-1;}}catch{}
const canvas=byId('model'), stage=byId('stage'), video=byId('video');
let current,stream,requestId=0,timer=null,trackingAngle=0,seen=false,frame=0,lastPaint=-Infinity;
function paint(time=0){if(!current||!window.drawModel)return;drawModel(canvas,{kind:current[3],angle:stream?trackingAngle:Number(byId('angle').value)*Math.PI/180,highlight:!!current[4],gesture:current[4],time:time/1000});}
function update(){
 const list=routes[route];current=steps[list[index]];
 byId('scenario').value=route==='music'?'music':'pair';
 byId('title').textContent=done?'Сценарий пройден':current[0];
 byId('copy').textContent=done?(route==='music'?'Вы прошли шаги управления воспроизведением, треками и громкостью.':'Вы завершили шаги подключения AirPods к iPhone.'):current[1];
 byId('check').textContent=current[2];byId('part').textContent=current[3]==='case'?'Зарядный футляр':'Наушник';
 byId('count').textContent=done?'Готово':'Шаг '+(index+1)+' из '+list.length;
 byId('bar').style.width=(100*(index+1)/list.length)+'%';
 byId('back').disabled=index===0&&!done;byId('manual').hidden=list[index]!=='open'||done;
 byId('next').textContent=done?(route==='music'?'Повторить':'К управлению музыкой'):index+1===list.length?'Завершить':'Дальше →';
 try{localStorage.setItem('airpods-guide-v1',JSON.stringify({route,index,done}));}catch{}paint();
}
byId('next').onclick=()=>{if(done){route='music';index=0;done=false;}else if(index===routes[route].length-1)done=true;else index++;update();};
byId('back').onclick=()=>{if(done)done=false;else if(index>0){index--;if(index===0&&route==='manual')route='pair';}update();};
byId('manual').onclick=()=>{route='manual';index=1;done=false;update();};
byId('scenario').onchange=e=>{route=e.target.value;index=0;done=false;update();};
byId('angle').oninput=e=>{byId('deg').textContent=e.target.value+'°';paint();};
const scratch=document.createElement('canvas'), ctx=scratch.getContext('2d',{willReadFrequently:true});
function validCard(value){try{const u=new URL(value);return ['http:','https:'].includes(u.protocol)&&u.hash==='#airpods-a3440';}catch{return false;}}
// Unit square to the four observed corners, including the perspective denominator.
function project(points){
 const [a,b,c,d]=points,dx1=b.x-c.x,dx2=d.x-c.x,dx3=a.x-b.x+c.x-d.x,dy1=b.y-c.y,dy2=d.y-c.y,dy3=a.y-b.y+c.y-d.y,det=dx1*dy2-dx2*dy1;
 if(Math.abs(det)<.01)return null;
 const g=(dx3*dy2-dx2*dy3)/det,h=(dx1*dy3-dx3*dy1)/det;
 return [b.x-a.x+g*b.x,b.y-a.y+g*b.y,0,g,d.x-a.x+h*d.x,d.y-a.y+h*d.y,0,h,0,0,1,0,a.x,a.y,0,1];
}
function detect(){
 if(!stream||video.readyState<2||!video.videoWidth)return;
 const w=Math.min(640,video.videoWidth),h=Math.max(1,Math.round(w*video.videoHeight/video.videoWidth));
 if(scratch.width!==w||scratch.height!==h){scratch.width=w;scratch.height=h;}
 ctx.drawImage(video,0,0,w,h);const data=ctx.getImageData(0,0,w,h);
 const code=jsQR(data.data,w,h,{inversionAttempts:'dontInvert'});let matrix=null;
 if(code&&validCard(code.data)){
 const compact=window.matchMedia("(max-width:720px)").matches;
 const fit=Math.min; // Video uses object-fit: contain at every viewport size.
 const s=fit(stage.clientWidth/w,stage.clientHeight/h),ox=(stage.clientWidth-w*s)/2,oy=(stage.clientHeight-h*s)/2;
 const l=code.location;const points=[l.topLeftCorner,l.topRightCorner,l.bottomRightCorner,l.bottomLeftCorner].map(p=>({x:ox+p.x*s,y:oy+p.y*s}));
 matrix=project(points);
 if(matrix && compact){
  // Enlarge the projected image about the marker centre in screen space.
  const cx=(matrix[0]/2+matrix[4]/2+matrix[12])/(1+matrix[3]/2+matrix[7]/2);
  const cy=(matrix[1]/2+matrix[5]/2+matrix[13])/(1+matrix[3]/2+matrix[7]/2);
  const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
  const width=Math.max(...xs)-Math.min(...xs),height=Math.max(...ys)-Math.min(...ys);
  const zoom=Math.max(1,Math.min(4,stage.clientWidth*.85/width,stage.clientHeight*.85/height));
  for(const column of [0,4,12]){
   const weight=matrix[column+3];
   matrix[column]=zoom*matrix[column]+(1-zoom)*cx*weight;
   matrix[column+1]=zoom*matrix[column+1]+(1-zoom)*cy*weight;
  }
 }
 if(matrix) for(const i of [0,1,3,4,5,7]) matrix[i]/=600;
 const len=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 trackingAngle=Math.max(-.8,Math.min(.8,2*Math.log((len(points[0],points[3])+1)/(len(points[1],points[2])+1))));
 }
 seen=!!matrix;canvas.hidden=!seen;
 if(seen){canvas.style.transform='matrix3d('+matrix.join(',')+')';}
 byId('status').textContent=seen?'Карточка найдена':'Поиск карточки';
}
function stopCamera(message=''){
 requestId++;clearInterval(timer);timer=null;
 if(stream){for(const track of stream.getTracks())track.stop();stream=null;}
 video.srcObject=null;stage.classList.remove('camera');canvas.hidden=false;canvas.style.transform='';
 byId('ar').setAttribute('aria-pressed','false');byId('review').setAttribute('aria-pressed','true');byId('ar').disabled=false;
 byId('cameraNote').textContent=message;byId('status').textContent='Просмотр модели';seen=false;paint();
}
byId('ar').onclick=async()=>{
 if(stream)return;const id=++requestId;
 if(!navigator.mediaDevices?.getUserMedia){stopCamera('Для камеры откройте приложение по HTTPS или на localhost. Модель доступна без камеры.');return;}
 byId('ar').disabled=true;byId('cameraNote').textContent='Разрешите браузеру использовать камеру.';
 try{
 const acquired=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280}},audio:false});
 if(id!==requestId){acquired.getTracks().forEach(t=>t.stop());return;}
 stream=acquired;video.srcObject=stream;await video.play();if(id!==requestId)return;
 stage.classList.add('camera');canvas.hidden=true;byId('ar').setAttribute('aria-pressed','true');byId('review').setAttribute('aria-pressed','false');
 byId('status').textContent='Поиск карточки';byId('cameraNote').textContent='Поместите весь QR-код в кадр.';
 stream.getVideoTracks()[0].addEventListener('ended',()=>{if(id===requestId)stopCamera('Камера отключена. Можно продолжить в режиме модели.');},{once:true});
 timer=setInterval(detect,115);detect();
 }catch(e){if(id===requestId)stopCamera(e.name==='NotAllowedError'?'Браузер не получил разрешение на камеру. Разрешите доступ в настройках сайта или продолжите в режиме модели.':'Камера недоступна. Проверьте подключение камеры или продолжите в режиме модели.');}
};
byId('review').onclick=()=>stopCamera();
window.addEventListener('pagehide',()=>stopCamera());
function animate(t){if(!document.hidden && t-lastPaint>95 && (!stream||seen)){paint(t);lastPaint=t;}frame=requestAnimationFrame(animate);}
update();frame=requestAnimationFrame(animate);