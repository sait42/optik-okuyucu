
const $=s=>document.querySelector(s),vid=$('video'),cv=$('#cv'),cx=cv.getContext('2d',{willReadFrequently:true});
const st={run:false,busy:false,phase:'bekle',cand:null,candN:0,miss:0,last:null,diff:0,tab:'hepsi',stream:null,list:[]};
try{st.list=JSON.parse(localStorage.getItem('optik_okumalar')||'[]')}catch(e){}
const kaydet=()=>{try{localStorage.setItem('optik_okumalar',JSON.stringify(st.list))}catch(e){}senkSoon()};
try{const t=localStorage.getItem('optik_tema');if(t)document.documentElement.dataset.theme=t}catch(e){}
$('#tema').onclick=()=>{const d=document.documentElement,k=(d.dataset.theme||(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'))==='dark'?'light':'dark';d.dataset.theme=k;try{localStorage.setItem('optik_tema',k)}catch(e){}};
let ac;
function ses(k){
 try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();let t=ac.currentTime;
  for(const[f,d]of({ok:[[880,.09],[1320,.16]],hata:[[180,.4]],dup:[[600,.08],[600,.08],[600,.08]]})[k]){const o=ac.createOscillator(),g=ac.createGain();o.type=k==='hata'?'sawtooth':'sine';o.frequency.value=f;g.gain.value=.25;o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+d);t+=d+.04}}catch(e){}
 try{navigator.vibrate&&navigator.vibrate(k==='ok'?[80]:k==='hata'?[350]:[60,60,60,60,60])}catch(e){}
}
function durum(c,b,k){$('#cam').className=c;$('#bant').className=c;$('#buyuk').textContent=b;$('#kucuk').textContent=k||''}
const NEDEN={isaret_az:'Dört köşedeki siyah kareler görünmüyor ya da görüntü bulanık',yon_bulunamadi:'Köşe kareleri tanınamadı, formu düz tutun',grup_bulunamadi:'Köşe kareleri tanınamadı, formu düz tutun'};
function say(){$('#nOk').textContent=st.list.length;$('#nKon').textContent=st.list.filter(x=>x.kon.length).length;const hb=document.querySelector('.tabs [data-t=hata]');if(hb)hb.textContent='Hatalı ('+V.hatalar.length+')'}
function ciz(){if(st.tab==='hata'){hataCiz();return}
 const L=st.list.map((x,i)=>[x,i]).filter(([x])=>st.tab==='hepsi'||x.kon.length).reverse(),ul=$('#liste');
 ul.innerHTML=L.length?'':'<div class="bos">'+(st.tab==='hepsi'?'Henüz optik okunmadı':'Kontrol bekleyen optik yok')+'</div>';
 for(const[x,i]of L){const li=document.createElement('li');if(x.kon.length)li.className='kon';
  const g=x.cev.match(/.{1,5}/g).join(' ');
  li.innerHTML='<div class="sat"><span><b>'+x.no+'</b> <small>'+adi(x)+'Kitapçık '+(x.kt||'?')+'</small></span><small>'+(x.kon.length?x.kon.length+' kontrol':ozet(x,i))+'</small></div><div class="det" hidden><code>'+g+'</code>'+x.kon.map(k=>'<div>• '+k+'</div>').join('')+'<button>Sil, yeniden okut</button></div>';
  li.querySelector('.sat').onclick=()=>{const d=li.querySelector('.det');d.hidden=!d.hidden};
  li.querySelector('.det button').onclick=()=>{V.sil.push('r:'+okKey(st.list[i]));vkRaw();st.list.splice(i,1);kaydet();say();ciz()};
  ul.appendChild(li)}
}
function kayit(r){
 const cev=r.cevaplar.map(c=>c.deger||(c.durum==='bos'?'-':c.durum==='coklu'?'*':'?')).join(''),kon=r.kontrol.slice(),tam=!r.ogrenciNo.includes('?');
 const ayni=tam&&st.list.find(x=>x.no===r.ogrenciNo&&x.sv===V.aktif);
 if(ayni&&ayni.cev===cev&&ayni.kt===r.kitapcik){ses('dup');durum('okuyor','Zaten okundu',r.ogrenciNo+' numaralı optik kayıtlı');return false}
 if(ayni)kon.push('Bu numara daha önce okundu, farklı cevaplarla');
 if(V.aktif){const sv=svBul(V.aktif);if(sv){if(tam&&!ogr(sv,r.ogrenciNo))kon.push('Öğrenci sınıf listesinde yok');if(!anah(sv,r.kitapcik))kon.push('Bu kitapçık için cevap anahtarı yok');if(Object.keys(sv.k).length===1)for(let q=kon.length;q--;)if(kon[q].startsWith('Kitapçık'))kon.splice(q,1)}}
 st.list.push({no:r.ogrenciNo,kt:r.kitapcik,cev,kon,t:Date.now(),sv:V.aktif});kaydet();say();ciz();
 if(kon.length){ses('hata');durum('hata','Okundu, kontrol gerekli',kon[0])}else{ses('ok');durum('tamam','Okundu '+r.ogrenciNo,'Optiği kameradan uzaklaştırın')}
 return true;
}
function islem(r){
 if(!r.ok){st.cand=null;st.candN=0;st.diff=0;st.miss++;if(st.deneme&&st.miss>=5){st.deneme=false;hataEkle('Optik tam okunamadı, yeniden okutun');ses('hata');durum('hata','Okunamadı','Optiği düz ve net tutarak yeniden okutun')}
  if(st.phase==='cikar'&&st.miss>=4){st.phase='bekle'}
  if(st.phase==='bekle')durum('bekle','Optiği arıyorum','Dört köşedeki siyah kareler görünsün, kâğıt düz olsun');return}
 st.miss=0;
 const key=r.ogrenciNo+r.kitapcik+r.cevaplar.map(c=>c.deger||c.durum).join('');
 if(st.phase==='cikar'){ if(key!==st.last){if(++st.diff>=3){st.phase='bekle';st.diff=0}}else st.diff=0; if(st.phase==='cikar')return}
 if(st.cand===key)st.candN++;else{st.cand=key;st.candN=1}st.deneme=true;
 durum('okuyor','Okuyor','Kâğıdı sabit tutun');
 if(st.candN>=3){st.deneme=false;st.last=key;st.phase='cikar';st.cand=null;kayit(r)}
}
function oku(w,h){return OMR.readForm(cx.getImageData(0,0,w,h),tplOf(),{sikSayisi:+$('#sik').value})}
function tik(){
 if(!st.run)return;
 if(!st.busy&&vid.videoWidth){st.busy=true;
  const w=Math.min(1280,vid.videoWidth),h=Math.round(w*vid.videoHeight/vid.videoWidth);cv.width=w;cv.height=h;cx.drawImage(vid,0,0,w,h);
  let r;try{r=oku(w,h)}catch(e){r={ok:false,neden:'hata'}}islem(r);st.busy=false}
 setTimeout(tik,100);
}
async function baslat(){
 try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();ac.resume()}catch(e){}
 if(!st.stream){try{st.stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}},audio:false});vid.srcObject=st.stream;await vid.play()}
  catch(e){durum('hata','Kamera açılamadı','Kamera iznini verin. Olmazsa “Fotoğraftan oku” ile devam edin');return}}
 st.run=true;st.phase='bekle';st.miss=0;$('#btn').textContent='Duraklat';durum('bekle','Optiği arıyorum','Optiği kameraya gösterin');tik();
}
function duraklat(){st.run=false;$('#btn').textContent='Devam et';durum('bekle','Duraklatıldı','Devam et’e basınca okuma sürer')}
$('#btn').onclick=()=>st.run?duraklat():baslat();
$('#bitir').onclick=()=>{st.run=false;if(st.stream){st.stream.getTracks().forEach(t=>t.stop());st.stream=null;vid.srcObject=null}
 $('#btn').textContent='Başlat';const k=st.list.filter(x=>x.kon.length).length;durum('bekle','Okuma bitti',st.list.length+' optik okundu, '+k+' tanesi kontrol bekliyor')};
$('#dosya').onchange=async e=>{
 for(const f of e.target.files){try{const im=await createImageBitmap(f),s=Math.min(1,1600/Math.max(im.width,im.height)),w=Math.round(im.width*s),h=Math.round(im.height*s);
  cv.width=w;cv.height=h;cx.drawImage(im,0,0,w,h);const r=oku(w,h);
  if(!r.ok){ses('hata');durum('hata','Okunamadı',NEDEN[r.neden]||'Fotoğraf okunamadı, daha net ve düz çekin');hataEkle((f.name||'Fotoğraf')+': '+(NEDEN[r.neden]||'okunamadı'))}else kayit(r)}catch(x){durum('hata','Fotoğraf açılamadı','Başka bir fotoğraf deneyin')}}
 e.target.value='';
};
document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{st.tab=b.dataset.t;document.querySelectorAll('.tabs button').forEach(x=>x.setAttribute('aria-pressed',x===b));ciz()});
$('#kopya').onclick=async()=>{const t=JSON.stringify({okumalar:st.list,sinif:V.sinif,sinav:V.sinav},null,1);try{await navigator.clipboard.writeText(t);$('#kopya').textContent='Kopyalandı'}catch(e){$('#kopya').textContent='Kopyalanamadı'}setTimeout(()=>$('#kopya').textContent='Sonuçları kopyala',1800)};

let V={sinif:[],sinav:[],aktif:'',sablonlar:[],sil:[],bulut:false,hatalar:[]};
try{V=Object.assign(V,JSON.parse(localStorage.getItem('optik_veri')||'{}'))}catch(e){}
const vkRaw=()=>{try{localStorage.setItem('optik_veri',JSON.stringify(V))}catch(e){}},vk=()=>{vkRaw();senkSoon()};
const uid=()=>Math.random().toString(36).slice(2,9),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const svBul=id=>V.sinav.find(s=>s.id===id);
const ogr=(sv,no)=>((V.sinif.find(c=>c.id===sv.sinif)||{ogr:[]}).ogr).find(o=>o.no===no);
const anah=(sv,kt)=>sv.k[kt]||(!kt&&Object.keys(sv.k).length===1?sv.k.A:null);
function hesap(x){const sv=svBul(x.sv);if(!sv)return null;const key=anah(sv,x.kt);if(!key)return{hata:1};
 let d=0,y=0,b=0;for(let i=0;i<sv.n;i++){const c=x.cev[i];if(!c||'-*?'.includes(c))b++;else if(c===key[i])d++;else y++}
 const dy=sv.ceza<0,net=dy?d:d-(sv.ceza?y/sv.ceza:0);return{d,y,b,dy,net:+net.toFixed(2),puan:+(100*net/sv.n).toFixed(1)}}
const adi=x=>{const sv=svBul(x.sv),o=sv&&ogr(sv,x.no);return o?esc(o.ad)+', ':''};
const ozet=(x,i)=>{const g=hesap(x);return g&&!g.hata?g.d+'D '+g.y+'Y '+g.b+'B'+(g.dy?'':', net '+g.net):'#'+(i+1)};
function sayfa(id){['okuma','sinavlar','siniflar','sablonlar'].forEach(k=>$('#'+k).hidden=k!==id);document.querySelectorAll('#nav button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.s===id));if(id==='sinavlar')sinavCiz();if(id==='siniflar')sinifCiz();if(id==='sablonlar')sbCiz();if(id==='okuma')ciz()}
document.querySelectorAll('#nav button').forEach(b=>b.onclick=()=>sayfa(b.dataset.s));
function svDoldur(){const s=$('#sv');s.innerHTML='<option value="">Seçilmedi</option>'+V.sinav.map(x=>'<option value="'+x.id+'">'+esc(x.ad)+'</option>').join('');if(!svBul(V.aktif))V.aktif='';s.value=V.aktif}
$('#sv').onchange=e=>{V.aktif=e.target.value;const sv=svBul(V.aktif);if(sv)$('#sik').value=sv.sik;vk()};
function sinifCiz(){const u=$('#sListe');u.innerHTML=V.sinif.length?'':'<div class="bos">Henüz sınıf yok</div>';
 for(const c of V.sinif){const li=document.createElement('li');li.innerHTML='<div class="sat"><span><b>'+esc(c.ad)+'</b></span><small>'+c.ogr.length+' öğrenci</small></div><div class="det" hidden>'+c.ogr.map(o=>'<div class="og">'+esc(o.no)+' '+esc(o.ad)+'</div>').join('')+'<div class="gec"></div><button class="sil">Sınıfı sil</button></div>';
  li.querySelector('.sat').onclick=()=>{const d=li.querySelector('.det');d.hidden=!d.hidden};
  li.querySelector('.sil').onclick=()=>{V.sil.push(c.id);V.sinif=V.sinif.filter(z=>z!==c);vk();sinifCiz()};li.querySelectorAll('.og').forEach((e,i)=>e.onclick=()=>gecmis(c,c.ogr[i],li.querySelector('.gec')));u.appendChild(li)}}
$('#sEkle').onclick=()=>{const ad=$('#sAd').value.trim(),L=[];
 for(const l of $('#sOgr').value.split(/\n/)){const p=l.trim().split(/\s+/);if(/^\d+$/.test(p[0])&&p.length>1)L.push({no:p[0],ad:p.slice(1).join(' ')})}
 if(!ad||!L.length){$('#sMsg').textContent='Sınıf adı ve en az bir satır “numara ad soyad” girin';return}
 const v=V.sinif.find(c=>c.ad===ad);if(v)v.ogr=L;else V.sinif.push({id:uid(),ad,ogr:L});vk();$('#sAd').value=$('#sOgr').value='';$('#sMsg').textContent=L.length+' öğrenci kaydedildi';sinifCiz()};
function sinavCiz(){
 $('#eSinif').innerHTML=V.sinif.map(c=>'<option value="'+c.id+'">'+esc(c.ad)+'</option>').join('')||'<option value="">Önce sınıf ekleyin</option>';
 $('#eSb').innerHTML='<option value="">Hazır form (20 soru)</option>'+V.sablonlar.map(z=>'<option value="'+z.id+'">'+esc(z.ad)+'</option>').join('');const u=$('#eListe');u.innerHTML=V.sinav.length?'':'<div class="bos">Henüz sınav yok</div>';
 for(const s of V.sinav){const c=V.sinif.find(z=>z.id===s.sinif),li=document.createElement('li'),n=st.list.filter(x=>x.sv===s.id).length;
  li.innerHTML='<div class="sat"><span><b>'+esc(s.ad)+'</b> <small>'+esc(s.ders||'')+', '+s.n+' soru, '+(c?esc(c.ad):'sınıf yok')+'</small></span><small>'+n+' optik</small></div><div class="det"><button class="k">Okumada kullan</button> <button class="r">Sonuçlar</button> <button class="s">Sil</button><textarea class="kz" rows="4" placeholder="Kazanımlar. Her satır: soru no ve kazanım (örn. 1-3 F.8.2.1 Kuvvet)"></textarea><textarea class="kn" rows="4" placeholder="Konular. Her satır: soru no ve konu (örn. 1-5 Basınç)"></textarea><button class="kk">Kazanım ve konuları kaydet</button></div>';
  li.querySelector('.k').onclick=()=>{V.aktif=s.id;vk();svDoldur();$('#sik').value=s.sik;sayfa('okuma')};
  li.querySelector('.r').onclick=()=>sonuc(s.id);li.querySelector('.kz').value=kzMetin(s.kz);li.querySelector('.kn').value=kzMetin(s.kn);li.querySelector('.kk').onclick=()=>{s.kz=parseKz(li.querySelector('.kz').value);s.kn=parseKz(li.querySelector('.kn').value);vk();toast('Kazanım ve konular kaydedildi')};
  li.querySelector('.s').onclick=()=>{V.sil.push(s.id);V.sinav=V.sinav.filter(z=>z!==s);st.list.forEach(x=>{if(x.sv===s.id)x.sv=''});kaydet();vk();svDoldur();sinavCiz();$('#sonuc').innerHTML=''};
  u.appendChild(li)}}
$('#eEkle').onclick=()=>{const n=+$('#eN').value,sik=+$('#eSik').value,L='ABCDE'.slice(0,sik),k={},m=$('#eMsg'),t=s=>s.toUpperCase().replace(/[^A-E]/g,'');
 if(!$('#eAd').value.trim()||!V.sinif.length){m.textContent='Sınav adı girin ve önce bir sınıf ekleyin';return}
 const sb=V.sablonlar.find(z=>z.id===$('#eSb').value),mx=sb?sb.tpl.fields.cevap.rows.length:20;if(!(n>=1&&n<=mx)){m.textContent='Soru sayısı 1 ile '+mx+' arasında olmalı';return}if(sb&&sik>sb.tpl.fields.cevap.options.length){m.textContent='Bu şablonda en fazla '+sb.tpl.fields.cevap.options.length+' şık var';return}
 for(const[nm,v]of[['A',t($('#eA').value)],['B',t($('#eB').value)]]){if(!v&&nm==='B')continue;if(v.length!==n||[...v].some(c=>!L.includes(c))){m.textContent=nm+' anahtarı '+n+' harf olmalı ve yalnızca '+L.split('').join(', ')+' içermeli (şu an '+v.length+' harf)';return}k[nm]=v}
 V.sinav.push({id:uid(),ad:$('#eAd').value.trim(),tarih:$('#eTar').value,sinif:$('#eSinif').value,ders:$('#eDers').value.trim(),n,sik,ceza:+$('#eCeza').value,sablon:$('#eSb').value,k,kz:parseKz($('#eK').value),kn:parseKz($('#eKn').value)});vk();svDoldur();m.textContent='Sınav kaydedildi';['eAd','eDers','eA','eB','eK','eKn'].forEach(i=>$('#'+i).value='');sinavCiz()};
function sonuc(id){const sv=svBul(id),c=V.sinif.find(z=>z.id===sv.sinif),R=[],T=$('#sonuc');
 for(const x of st.list)if(x.sv===id){const g=hesap(x);if(g&&!g.hata)R.push({x,g,o:ogr(sv,x.no)})}
 if(!R.length){T.innerHTML='<div class="bos">Bu sınav için değerlendirilen optik yok. Okuma ekranında sınavı seçip optikleri okutun.</div>';return}
 R.sort((p,q)=>q.g.net-p.g.net||p.x.no-q.x.no);const ort=f=>(R.reduce((s,r)=>s+r.g[f],0)/R.length).toFixed(1);
 const dy=sv.ceza<0;let h='<h2>'+esc(sv.ad)+' sonuçları</h2><p>'+R.length+' öğrenci, '+(dy?'ortalama doğru '+ort('d')+', ortalama yanlış '+ort('y')+', ortalama başarı %'+ort('puan'):'ortalama net '+ort('net')+', ortalama puan '+ort('puan')+', en yüksek net '+R[0].g.net+', en düşük net '+R[R.length-1].g.net)+'</p><p class="not">Öğrencinin soru, kazanım ve konu dökümü için satırına dokunun.</p><div class="tbl"><table><tr><th>Sıra</th><th>No</th><th>Ad Soyad</th><th>D</th><th>Y</th><th>B</th>'+(dy?'<th>Başarı %</th>':'<th>Net</th><th>Puan</th>')+'</tr>';
 R.forEach((r,ri)=>{h+='<tr data-i="'+ri+'"><td>'+(1+R.filter(z=>z.g.net>r.g.net).length)+'</td><td>'+esc(r.x.no)+'</td><td>'+(r.o?esc(r.o.ad):'Listede yok')+'</td><td>'+r.g.d+'</td><td>'+r.g.y+'</td><td>'+r.g.b+'</td>'+(dy?'<td>'+r.g.puan+'</td>':'<td>'+r.g.net+'</td><td>'+r.g.puan+'</td>')+'</tr>'});
 const okn=new Set(R.map(r=>r.x.no)),yok=(c?c.ogr:[]).filter(o=>!okn.has(o.no));
 h+='</table></div>'+(yok.length?'<p>Okunmayan öğrenciler: '+yok.map(o=>esc(o.ad)).join(', ')+'</p>':'')+'<h2>Soru analizi</h2><div class="tbl"><table><tr><th>Soru</th><th>Doğru</th><th>Boş</th><th>En çok yanlış</th><th>Zorluk</th></tr>';
 for(let i=0;i<sv.n;i++){let d=0,b=0;const w={};for(const r of R){const ch=r.x.cev[i];if(!ch||'-*?'.includes(ch))b++;else if(ch===anah(sv,r.x.kt)[i])d++;else w[ch]=(w[ch]||0)+1}
  const p=100*d/R.length,top=Object.entries(w).sort((a,z)=>z[1]-a[1])[0];
  h+='<tr><td>'+(i+1)+'</td><td>%'+p.toFixed(0)+'</td><td>%'+(100*b/R.length).toFixed(0)+'</td><td>'+(top?top[0]+' ('+top[1]+')':'-')+'</td><td>'+(p>=70?'Kolay':p>=40?'Orta':'Zor')+'</td></tr>'}
 T.innerHTML=h+'</table></div>'+kazHtml(id)+'<div class="wctl"><button id="xl">Excel olarak kaydet</button><button id="pd">PDF olarak kaydet</button></div>';$('#xl').onclick=()=>excel(id);$('#pd').onclick=()=>pdf(sv.ad+'.pdf',sv.ad+' sonuç raporu',sheetsOf(id).filter(z=>z.ad!=='Cevaplar'));T.querySelectorAll('tr[data-i]').forEach(tr=>tr.onclick=()=>detay(id,+tr.dataset.i,tr));T.scrollIntoView&&T.scrollIntoView()}
let DL=null;try{if(typeof window!=='undefined'&&window.claude)window.claude.use('downloads').then(d=>{DL=d}).catch(()=>{})}catch(e){}
if(!window.claude)DL={save:async({filename,data})=>{const ext=filename.split('.').pop().toLowerCase(),mt={xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',pdf:'application/pdf',json:'application/json'}[ext]||'application/octet-stream',u=URL.createObjectURL(new Blob([data],{type:mt})),a=document.createElement('a');a.href=u;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)}};
const parseKz=t=>{const o={};for(const l of t.split(/\n/)){const m=l.trim().match(/^([\d,\-]+)\s+(.+)$/);if(!m)continue;for(const p of m[1].split(',')){const a=p.split('-').map(Number);if(a.length===2&&a[0]&&a[1]>=a[0]&&a[1]<=60)for(let q=a[0];q<=a[1];q++)o[q]=m[2];else if(a.length===1&&a[0])o[a[0]]=m[2]}}return o};
const dur=p=>p>=70?'Güçlü':p>=40?'Gelişmeli':'Zayıf';
function toast(m){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(toast.h);toast.h=setTimeout(()=>t.hidden=true,3500)}
async function xls(dosya,sheets){
 if(!DL||!window.XLSX){toast('Dosya kaydetme bu görünümde kullanılamıyor');return}
 try{const wb=XLSX.utils.book_new();for(const s of sheets)XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(s.rows),s.ad.slice(0,31));
  await DL.save({filename:dosya.replace(/[\\/:*?"<>|]/g,'-'),data:XLSX.write(wb,{type:'array',bookType:'xlsx'})});toast('Dosya kaydedildi')}
 catch(e){toast(e&&e.code==='declined'?'Kaydetme iptal edildi':'Dosya kaydedilemedi')}}
function analiz(id){const sv=svBul(id),R=[];
 for(const x of st.list)if(x.sv===id){const g=hesap(x);if(g&&!g.hata)R.push({x,g,o:ogr(sv,x.no)})}
 R.sort((p,q)=>q.g.net-p.g.net||p.x.no-q.x.no);
 const S=[];for(let i=0;i<sv.n;i++){let d=0,b=0;const w={};for(const r of R){const ch=r.x.cev[i];if(!ch||'-*?'.includes(ch))b++;else if(ch===anah(sv,r.x.kt)[i])d++;else w[ch]=(w[ch]||0)+1}
  const top=Object.entries(w).sort((a,z)=>z[1]-a[1])[0];S.push({q:i+1,p:R.length?100*d/R.length:0,b:R.length?100*b/R.length:0,top:top?top[0]+' ('+top[1]+')':'-'})}
 const gr=m=>{const G={};for(const s of S){const k=(m||{})[s.q];if(!k)continue;(G[k]=G[k]||[]).push(s)}return Object.entries(G).map(([k,a])=>({k,q:a.map(s=>s.q).join(', '),p:a.reduce((t,s)=>t+s.p,0)/a.length})).sort((a,b)=>a.p-b.p)};
 return{sv,R,S,K:gr(sv.kz),N:gr(sv.kn)}}
function kazHtml(id){const{K,N}=analiz(id),t=(b,A)=>A.length?'<h2>'+b+' analizi</h2><div class="tbl"><table><tr><th>'+b+'</th><th>Sorular</th><th>Başarı</th><th>Durum</th></tr>'+A.map(k=>'<tr><td>'+esc(k.k)+'</td><td>'+k.q+'</td><td>%'+k.p.toFixed(0)+'</td><td>'+dur(k.p)+'</td></tr>').join('')+'</table></div>':'';
 return t('Kazanım',K)+t('Konu',N)||'<p>Kazanım veya konu analizi için sınav kartında soruların kazanım ve konusunu girin.</p>'}
function sheetsOf(id){const{sv,R,S,K,N}=analiz(id),dy=sv.ceza<0,sira=r=>1+R.filter(z=>z.g.net>r.g.net).length;
 return[
  {ad:'Sonuçlar',rows:[['Sıra','No','Ad Soyad','Kitapçık','Doğru','Yanlış','Boş',...(dy?['Başarı %']:['Net','Puan'])],...R.map(r=>[sira(r),r.x.no,r.o?r.o.ad:'',r.x.kt,r.g.d,r.g.y,r.g.b,...(dy?[r.g.puan]:[r.g.net,r.g.puan])])]},
  {ad:'Soru analizi',rows:[['Soru','Doğru %','Boş %','En çok yanlış','Zorluk'],...S.map(s=>[s.q,+s.p.toFixed(0),+s.b.toFixed(0),s.top,s.p>=70?'Kolay':s.p>=40?'Orta':'Zor'])]},
  ...(K.length?[{ad:'Kazanım analizi',rows:[['Kazanım','Sorular','Başarı %','Durum'],...K.map(k=>[k.k,k.q,+k.p.toFixed(0),dur(k.p)])]}]:[]),
  ...(N.length?[{ad:'Konu analizi',rows:[['Konu','Sorular','Başarı %','Durum'],...N.map(k=>[k.k,k.q,+k.p.toFixed(0),dur(k.p)])]}]:[]),
  {ad:'Cevaplar',rows:[['No','Ad Soyad','Kitapçık',...Array.from({length:sv.n},(_,i)=>'S'+(i+1))],...R.map(r=>[r.x.no,r.o?r.o.ad:'',r.x.kt,...r.x.cev.slice(0,sv.n)])]}]}
function excel(id){xls(svBul(id).ad+'.xlsx',sheetsOf(id))}
function gecmis(c,o,el){const rows=[];
 for(const sv of V.sinav.filter(s=>s.sinif===c.id)){const x=st.list.find(z=>z.sv===sv.id&&z.no===o.no),g=x&&hesap(x);if(g&&!g.hata)rows.push({sv,g})}
 rows.sort((a,b)=>(a.sv.tarih||'').localeCompare(b.sv.tarih||''));
 if(!rows.length){el.innerHTML='<p>'+esc(o.ad)+' için okunmuş sınav yok</p>';return}
 let h='<p><b>'+esc(o.ad)+'</b></p><div class="tbl"><table><tr><th>Sınav</th><th>Ders</th><th>D</th><th>Y</th><th>B</th><th>Net</th><th>Puan</th><th>Değişim</th></tr>';
 rows.forEach((r,i)=>{const f=i?r.g.puan-rows[i-1].g.puan:null;h+='<tr><td>'+esc(r.sv.ad)+'</td><td>'+esc(r.sv.ders||'')+'</td><td>'+r.g.d+'</td><td>'+r.g.y+'</td><td>'+r.g.b+'</td><td>'+(r.g.dy?'-':r.g.net)+'</td><td>'+r.g.puan+(r.g.dy?' (başarı %)':'')+'</td><td>'+(f===null?'-':(f>=0?'+':'')+f.toFixed(1))+'</td></tr>'});
 el.innerHTML=h+'</table></div><div class="wctl"><button class="gx">Excel olarak kaydet</button><button class="gp">PDF olarak kaydet</button></div>';
 el.querySelector('.gp').onclick=()=>pdf(o.ad+' gelişim.pdf',o.ad+' gelişim raporu',gs());el.querySelector('.gx').onclick=()=>xls(o.ad+' gelişim.xlsx',gs());const gs=()=>[{ad:'Gelişim',rows:[['Sınav','Tarih','Ders','Doğru','Yanlış','Boş','Net','Puan'],...rows.map(r=>[r.sv.ad,r.sv.tarih||'',r.sv.ders||'',r.g.d,r.g.y,r.g.b,r.g.net,r.g.puan])]}]}

const tplOf=()=>{const sv=svBul(V.aktif),sb=sv&&sv.sablon&&V.sablonlar.find(z=>z.id===sv.sablon);return sb?sb.tpl:TPL};
const W={img:null,sq:[],kose:[],sz:[],buf:[],blocks:[],ogr:null,step:'',bekle:false},wcv=$('#wCv'),wx=wcv.getContext('2d');
const ADIM={kose:['Sol üst köşedeki siyah kareye dokunun','Sağ üst köşedeki siyah kareye dokunun','Sağ alt köşedeki siyah kareye dokunun','Sol alt köşedeki siyah kareye dokunun'],
 blok:['Cevap bloğu: ilk sorunun ilk şıkkına (A) dokunun','Aynı satırın son şıkkına dokunun','Bloğun son satırının ilk şıkkına dokunun'],
 kt:['Kitapçık alanı: A kabarcığına dokunun','Kitapçık alanı: B kabarcığına dokunun'],
 no:['Öğrenci no: ilk sütunun 0 kabarcığına dokunun','Aynı sütunun 9 kabarcığına dokunun','Son sütunun 0 kabarcığına dokunun']};
const lerp=(a,b,c,i,j,R,O)=>{const t=O>1?j/(O-1):0,u=R>1?i/(R-1):0;return[a[0]+(b[0]-a[0])*t+(c[0]-a[0])*u,a[1]+(b[1]-a[1])*t+(c[1]-a[1])*u]};
function wCiz(){if(!W.img)return;wcv.width=W.img.width;wcv.height=W.img.height;wx.putImageData(W.img,0,0);
 const r=+$('#wR').value,dot=(p,c,q)=>{wx.beginPath();wx.arc(p[0],p[1],q,0,6.3);wx.strokeStyle=c;wx.lineWidth=Math.max(2,wcv.width/500);wx.stroke()};
 W.kose.forEach(p=>dot(p,'#d14343',r*1.4));
 for(const b of W.blocks)for(let i=0;i<b.rows;i++)for(let j=0;j<b.opts;j++)dot(lerp(b.p0,b.pOpt,b.pRow,i,j,b.rows,b.opts),'#1e9e5a',r);
 const g=W.ogr;if(g)for(let c=0;c<g.cols;c++)for(let k=0;k<10;k++){const t=g.cols>1?c/(g.cols-1):0;dot([g.p0[0]+(g.pDown[0]-g.p0[0])*k/9+(g.pRight[0]-g.p0[0])*t,g.p0[1]+(g.pDown[1]-g.p0[1])*k/9+(g.pRight[1]-g.p0[1])*t],'#2a7de1',r)}
 if(W.kt)W.kt.forEach(p=>dot(p,'#8a4fd1',r));
 W.buf.forEach(p=>dot(p,'#d9902b',r*1.1))}
function wAdim(){const s=W.step,n=W.buf.length;
 $('#wMsg').textContent=s==='kose'?(W.kose.length+1)+'/4 · '+ADIM.kose[W.kose.length]:
  s==='blok'?(W.bekle?'Satır ve şık sayısını yazıp “Ekle”ye basın':(n+1)+'/3 · '+ADIM.blok[n]):
  s==='no'?(W.bekle?'Hane sayısını yazıp “Ekle”ye basın':(n+1)+'/3 · '+ADIM.no[n]):s==='kt'?(n+1)+'/2 · '+ADIM.kt[n]+' (yoksa aşağıdaki düğmeye basın)':'Çemberler kabarcıkların üstüne oturana kadar boyutu ayarlayın, ad verip kaydedin';
 $('#wGiris').hidden=!W.bekle;$('#wBitir').hidden=!(s==='blok'&&W.blocks.length&&!W.bekle);$('#wSon').hidden=s!=='son';$('#wKtYok').hidden=s!=='kt';
 $('#wLB').hidden=s!=='blok';$('#wLA').firstChild.textContent=s==='no'?'Hane sayısı':'Satır sayısı';wCiz()}
function wSifirla(){Object.assign(W,{kose:[],sz:[],buf:[],blocks:[],ogr:null,kt:null,bekle:false,step:'kose'});wAdim()}
wcv.onclick=e=>{if(!W.img||W.bekle||W.step==='son')return;
 const b=wcv.getBoundingClientRect(),p=[(e.clientX-b.left)*wcv.width/b.width,(e.clientY-b.top)*wcv.height/b.height];
 if(W.step==='kose'){const q=W.sq.map(s=>({s,d:Math.hypot(s.cx-p[0],s.cy-p[1])})).sort((a,c)=>a.d-c.d)[0];
  if(!q||q.d>q.s.size*3){toast('Orada siyah kare bulunamadı, kareye daha yakın dokunun');return}
  W.kose.push([q.s.cx,q.s.cy]);W.sz.push(q.s.size);if(W.kose.length===4)W.step='blok'}
 else if(W.step==='kt'){W.buf.push(p);if(W.buf.length===2){W.kt=W.buf.slice();W.buf=[];W.step='son'}}
 else{W.buf.push(p);if(W.buf.length===3){W.bekle=true;$('#wA').value=W.step==='blok'?10:4;$('#wB').value=5}}
 wAdim()};
$('#wOk').onclick=()=>{const a=+$('#wA').value,b=+$('#wB').value,B=W.buf;
 if(W.step==='blok'){if(!(a>=1&&b>=2&&b<=5)){toast('Satır en az 1, şık 2 ile 5 arasında olmalı');return}
  W.blocks.push({p0:B[0],pOpt:B[1],pRow:B[2],rows:a,opts:b});
  if(W.blocks.length===1){const sp=Math.min(Math.hypot(B[1][0]-B[0][0],B[1][1]-B[0][1])/(b-1),a>1?Math.hypot(B[2][0]-B[0][0],B[2][1]-B[0][1])/(a-1):1e9);$('#wR').max=Math.max(4,Math.round(sp*.5));$('#wR').value=Math.round(sp*.3)}}
 else{if(!(a>=1&&a<=10)){toast('Hane sayısı 1 ile 10 arasında olmalı');return}W.ogr={p0:B[0],pDown:B[1],pRight:B[2],cols:a};W.step='kt'}
 W.buf=[];W.bekle=false;wAdim()};
$('#wBitir').onclick=()=>{W.step='no';W.buf=[];wAdim()};
$('#wGeri').onclick=()=>{if(W.step==='son'){W.step='kt';W.kt=null;W.buf=[]}else if(W.step==='kt'&&!W.buf.length){W.step='no';W.ogr=null}else if(W.buf.length||W.bekle){W.buf.pop();W.bekle=false}else if(W.step==='no')W.step='blok';else if(W.step==='blok'&&W.blocks.length)W.blocks.pop();else if(W.kose.length){W.kose.pop();W.sz.pop();W.step='kose'}wAdim()};
$('#wSifir').onclick=wSifirla;$('#wR').oninput=wCiz;
$('#wKaydet').onclick=()=>{const ad=$('#wAd').value.trim();if(!ad){toast('Şablona bir ad verin');return}
 try{const tpl=OMR.buildTemplate(W.img,W.kose,{blocks:W.blocks,ogr:W.ogr,rad:+$('#wR').value,msize:W.sz.reduce((a,b)=>a+b,0)/4,kt:W.kt,name:ad});
  V.sablonlar.push({id:uid(),ad,tpl});vk();$('#wAd').value='';W.img=null;$('#wAlan').hidden=true;toast('Şablon kaydedildi');sbCiz()}catch(x){toast('Şablon oluşturulamadı, baştan deneyin')}};
const okKey=x=>x.sv+'|'+x.no+'|'+x.t;
const bundle=()=>({sinif:V.sinif,sinav:V.sinav,sablonlar:V.sablonlar,okumalar:st.list,sil:V.sil});
function birles(A,B){const sil=new Set([...(A.sil||[]),...(B.sil||[])]);
 const uni=(a,b,k,pre)=>{const m=new Map();for(const x of[...(b||[]),...(a||[])])m.set(k(x),x);return[...m.entries()].filter(([q])=>!sil.has((pre||'')+q)).map(e=>e[1])};
 return{sinif:uni(A.sinif,B.sinif,x=>x.id),sinav:uni(A.sinav,B.sinav,x=>x.id),sablonlar:uni(A.sablonlar,B.sablonlar,x=>x.id),okumalar:uni(A.okumalar,B.okumalar,okKey,'r:'),sil:[...sil]}}
function uygula(M){V.sinif=M.sinif;V.sinav=M.sinav;V.sablonlar=M.sablonlar;V.sil=M.sil;st.list=M.okumalar;if(!svBul(V.aktif))V.aktif='';
 vkRaw();try{localStorage.setItem('optik_okumalar',JSON.stringify(st.list))}catch(e){}svDoldur();say();ciz();sinifCiz();sinavCiz();sbCiz()}
let DB=null,UID=null,mesgul=false;
const h=x=>JSON.stringify([x.sinif,x.sinav,x.sablonlar,x.okumalar,x.sil]),yol=()=>DB.collection('data/users/'+UID);
function bdurum(m){$('#bulutDurum').textContent=m||(!DB?'Bulut eşitleme bu görünümde kullanılamıyor (claude.ai hesabıyla giriş gerekir)':V.bulut?'Açık':'Kapalı')}
(async()=>{try{if(window.claude){DB=await claude.use('db');const u=await claude.use('user');UID=u?await u.id():null;if(!UID)DB=null}}catch(e){DB=null}bdurum();if(V.bulut)senk()})();
async function bulutOku(){const m=await yol().doc('optik_meta').get();if(!m.exists)return null;let s='';for(let i=0;i<m.data().n;i++){const d=await yol().doc('optik_p'+i).get();if(!d.exists)throw new Error('eksik');s+=d.data().s}return JSON.parse(s)}
async function bulutYaz(B){const s=JSON.stringify(B),P=[];for(let i=0;i<s.length;i+=90000)P.push(s.slice(i,i+90000));
 const o=await yol().doc('optik_meta').get(),on=o.exists?o.data().n:0;
 for(let i=0;i<P.length;i++)await yol().doc('optik_p'+i).set({s:P[i]});
 await yol().doc('optik_meta').set({n:P.length,t:Date.now()});
 for(let i=P.length;i<on;i++)await yol().doc('optik_p'+i).delete()}
async function senk(){if(!V.bulut||!DB||mesgul)return;mesgul=true;bdurum('Eşitleniyor…');
 try{const C=await bulutOku(),L=bundle(),M=C?birles(L,C):L;
  if(h(M)!==h(L))uygula(M);
  if(!C||h(M)!==h(C))await bulutYaz(M);
  bdurum('Eşitlendi, '+new Date().toLocaleTimeString('tr-TR',{hour:'2-digit',minute:'2-digit'}))}
 catch(e){bdurum('Eşitlenemedi. İnternet gelince yeniden denenecek')}
 mesgul=false}
function senkSoon(){if(!V.bulut)return;clearTimeout(senkSoon.h);senkSoon.h=setTimeout(senk,3000)}
addEventListener('online',()=>senk());
$('#bulut').checked=!!V.bulut;
$('#bulut').onchange=e=>{if(e.target.checked&&!DB){e.target.checked=false;bdurum();toast('Bulut eşitleme bu görünümde kullanılamıyor');return}V.bulut=e.target.checked;vkRaw();bdurum();if(V.bulut)senk()};
$('#senkBtn').onclick=()=>{if(!V.bulut){toast('Önce “Bulutla eşitle”yi açın');return}senk()};
$('#yedek').onclick=()=>{if(!DL){toast('Dosya kaydetme bu görünümde kullanılamıyor');return}
 DL.save({filename:'optik-yedek-'+new Date().toISOString().slice(0,10)+'.json',data:JSON.stringify(Object.assign({surum:1},bundle()))}).then(()=>toast('Yedek kaydedildi')).catch(e=>toast(e&&e.code==='declined'?'Kaydetme iptal edildi':'Yedek kaydedilemedi'))};
$('#geri').onchange=async e=>{const f=e.target.files[0];if(!f)return;
 try{const B=JSON.parse(await f.text());if(!Array.isArray(B.okumalar)||!Array.isArray(B.sinif)||!Array.isArray(B.sinav))throw 0;
  const ks=new Set([...B.sinif.map(x=>x.id),...B.sinav.map(x=>x.id),...(B.sablonlar||[]).map(x=>x.id),...B.okumalar.map(x=>'r:'+okKey(x))]),L=bundle();
  uygula(birles(Object.assign({},L,{sil:L.sil.filter(k=>!ks.has(k))}),Object.assign({},B,{sablonlar:B.sablonlar||[],sil:(B.sil||[]).filter(k=>!ks.has(k))})));
  senkSoon();toast('Yedek geri yüklendi, mevcut verilerle birleştirildi')}catch(x){toast('Bu dosya geçerli bir yedek değil')}e.target.value=''};
function yukle(src){return new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.appendChild(s)})}
async function pdfResim(f){if(!window.pdfjsLib)await yukle('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js');
 pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
 const d=await pdfjsLib.getDocument({data:await f.arrayBuffer()}).promise,p=await d.getPage(1),v0=p.getViewport({scale:1}),v=p.getViewport({scale:1600/Math.max(v0.width,v0.height)}),c=document.createElement('canvas');
 c.width=Math.round(v.width);c.height=Math.round(v.height);const q=c.getContext('2d');q.fillStyle='#fff';q.fillRect(0,0,c.width,c.height);
 await p.render({canvasContext:q,viewport:v}).promise;return q.getImageData(0,0,c.width,c.height)}
$('#wDosya').onchange=async e=>{const f=e.target.files[0];if(!f)return;
 try{if(/pdf/i.test(f.type)||/\.pdf$/i.test(f.name)){toast('PDF açılıyor…');W.img=await pdfResim(f)}
  else{const im=await createImageBitmap(f),s=Math.min(1,1600/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);const x=c.getContext('2d');x.drawImage(im,0,0,c.width,c.height);W.img=x.getImageData(0,0,c.width,c.height)}
  W.sq=OMR.squares(W.img);
  if(W.sq.length<4){toast('Köşe kareleri bulunamadı. Daha net ve düz bir görüntü deneyin');W.img=null;return}
  $('#wAlan').hidden=false;wSifirla()}catch(x){toast('Dosya açılamadı. PDF ise fotoğrafını çekip deneyin')}e.target.value=''};
$('#wKtYok').onclick=()=>{W.kt=null;W.step='son';W.buf=[];wAdim()};
function hataEkle(n){V.hatalar.unshift({t:Date.now(),n});V.hatalar=V.hatalar.slice(0,100);vkRaw();say();if(st.tab==='hata')hataCiz()}
function hataCiz(){const u=$('#liste');u.innerHTML=V.hatalar.length?'':'<div class="bos">Hatalı okuma yok</div>';
 for(const h of V.hatalar){const li=document.createElement('li');li.className='kon';li.innerHTML='<div class="sat"><span><b>'+esc(h.n)+'</b></span><small>'+new Date(h.t).toLocaleTimeString('tr-TR',{hour:'2-digit',minute:'2-digit'})+'</small></div><div class="det"><button>Sil</button></div>';
  li.querySelector('button').onclick=()=>{V.hatalar=V.hatalar.filter(z=>z!==h);vkRaw();say();hataCiz()};u.appendChild(li)}
 if(V.hatalar.length){const b=document.createElement('button');b.textContent='Listeyi temizle';b.onclick=()=>{V.hatalar=[];vkRaw();say();hataCiz()};u.appendChild(b)}}
function sbCiz(){const u=$('#wListe');u.innerHTML=V.sablonlar.length?'':'<div class="bos">Henüz özel şablon yok. Hazır form (20 soru) her zaman kullanılabilir.</div>';
 for(const s of V.sablonlar){const li=document.createElement('li'),f=s.tpl.fields;
  li.innerHTML='<div class="sat"><span><b>'+esc(s.ad)+'</b> <small>'+f.cevap.rows.length+' soru, '+f.cevap.options.length+' şık, '+f.ogrno.cols.length+' haneli no'+(f.kitapcik?', A/B kitapçık':'')+'</small></span></div><div class="det form" hidden><input class="ad" value="'+esc(s.ad)+'"><label>Kabarcık boyutu<input type="range" class="rr" min="50" max="150" value="'+Math.round(100*s.tpl.bubble.r/(s.r0||s.tpl.bubble.r))+'"></label><button class="kay">Adı ve boyutu kaydet</button><button class="sil">Sil</button></div>';
  li.querySelector('.sat').onclick=()=>{const d=li.querySelector('.det');d.hidden=!d.hidden};
  li.querySelector('.kay').onclick=()=>{const ad=li.querySelector('.ad').value.trim();if(!ad){toast('Ad boş olamaz');return}
   if(!s.r0)s.r0=s.tpl.bubble.r;const r=s.r0*li.querySelector('.rr').value/100,q=v=>+v.toFixed(2);s.ad=ad;s.tpl.name=ad;s.tpl.bubble={r:q(r),innerR:q(r*.7),annulus:[q(r*1.3),q(r*1.7)]};vk();toast('Şablon güncellendi');sbCiz()};
  li.querySelector('.sil').onclick=()=>{if(V.sinav.some(x=>x.sablon===s.id)){toast('Bu şablonu kullanan bir sınav var');return}V.sil.push(s.id);V.sablonlar=V.sablonlar.filter(z=>z!==s);vk();sbCiz()};u.appendChild(li)}}
async function pdf(dosya,baslik,sheets){
 if(!DL){toast('Dosya kaydetme bu görünümde kullanılamıyor');return}
 try{toast('PDF hazırlanıyor…');if(!window.jspdf)await yukle('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
  const PW=1240,PH=1754,M=70,pg=[],T=v=>{v=String(v);return v.length>38?v.slice(0,37)+'…':v};let c,x,y;
  const yeni=()=>{c=document.createElement('canvas');c.width=PW;c.height=PH;x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,PW,PH);x.fillStyle='#000';y=M;pg.push(c)};
  yeni();x.font='bold 40px sans-serif';x.fillText(baslik,M,y+30);y+=70;
  for(const sh of sheets){const R=sh.rows,nc=R[0].length;let fs=24;
   const gen=f=>{x.font=f+'px sans-serif';const w=Array(nc).fill(0);R.forEach(r=>r.forEach((v,i)=>{w[i]=Math.max(w[i],x.measureText(T(v)).width)}));return w.map(v=>v+24)};
   let w=gen(fs);while(w.reduce((a,b)=>a+b,0)>PW-2*M&&fs>12){fs--;w=gen(fs)}
   const rh=fs*1.7,tw=w.reduce((a,b)=>a+b,0);if(y+rh*3+46>PH-M)yeni();
   x.font='bold 30px sans-serif';x.fillStyle='#000';x.fillText(sh.ad,M,y+26);y+=46;
   R.forEach((r,ri)=>{if(y+rh>PH-M)yeni();if(!ri){x.fillStyle='#e3edef';x.fillRect(M,y,tw,rh)}x.fillStyle='#000';x.font=(ri?'':'bold ')+fs+'px sans-serif';
    let q=M;r.forEach((v,i)=>{x.fillText(T(v),q+12,y+rh*.7);q+=w[i]});x.strokeStyle='#ccc';x.beginPath();x.moveTo(M,y+rh);x.lineTo(M+tw,y+rh);x.stroke();y+=rh});y+=36}
  const{jsPDF}=window.jspdf,d=new jsPDF({unit:'px',format:[PW,PH],compress:true});
  pg.forEach((p,i)=>{if(i)d.addPage([PW,PH]);d.addImage(p.toDataURL('image/jpeg',.9),'JPEG',0,0,PW,PH)});
  await DL.save({filename:dosya.replace(/[\\/:*?"<>|]/g,'-'),data:d.output('arraybuffer')});toast('PDF kaydedildi')}
 catch(e){toast(e&&e.code==='declined'?'Kaydetme iptal edildi':'PDF oluşturulamadı')}}
function karsil(){const T=$('#karsAlan'),nm=e=>e.c?e.c.ad:'Sınıf yok',dr=e=>e.sv.ders||'Ders yok';
 const E=V.sinav.map(sv=>{const a=analiz(sv.id),n=a.R.length;return{sv,c:V.sinif.find(z=>z.id===sv.sinif),n,ort:n?a.R.reduce((t,r)=>t+r.g.puan,0)/n:0,net:n?a.R.reduce((t,r)=>t+r.g.net,0)/n:0}}).filter(e=>e.n);
 if(!E.length){T.innerHTML='<div class="bos">Karşılaştırma için değerlendirilmiş sınav yok</div>';return}
 const ders=[...new Set(E.map(dr))],sin=[...new Set(E.map(nm))];
 const cell=(s,d)=>{const L=E.filter(e=>nm(e)===s&&dr(e)===d);return L.length?(L.reduce((t,e)=>t+e.ort,0)/L.length).toFixed(1):'-'};
 const M=[['Sınıf',...ders],...sin.map(s=>[s,...ders.map(d=>cell(s,d))])];
 const L=[['Sınav','Sınıf','Ders','Tarih','Öğrenci','Ort. net','Ort. puan'],...E.slice().sort((a,b)=>(a.sv.tarih||'').localeCompare(b.sv.tarih||'')).map(e=>[e.sv.ad,nm(e),dr(e),e.sv.tarih||'',e.n,+e.net.toFixed(2),+e.ort.toFixed(1)])];
 const tb=R=>'<div class="tbl"><table>'+R.map((r,i)=>'<tr>'+r.map(v=>(i?'<td>':'<th>')+esc(v)+(i?'</td>':'</th>')).join('')+'</tr>').join('')+'</table></div>';
 T.innerHTML='<h2>Sınıf ve ders karşılaştırması (ortalama puan)</h2>'+tb(M)+'<h2>Sınav listesi</h2>'+tb(L)+'<div class="wctl"><button id="kx">Excel olarak kaydet</button><button id="kp">PDF olarak kaydet</button></div>';
 const SH=[{ad:'Karşılaştırma',rows:M},{ad:'Sınavlar',rows:L}];
 $('#kx').onclick=()=>xls('karşılaştırma.xlsx',SH);$('#kp').onclick=()=>pdf('karşılaştırma.pdf','Genel karşılaştırma raporu',SH)}
$('#kars').onclick=karsil;
const kzMetin=o=>{const ks=Object.keys(o||{}).map(Number).sort((a,b)=>a-b),L=[];let i=0;while(i<ks.length){let j=i;while(j+1<ks.length&&ks[j+1]===ks[j]+1&&o[ks[j+1]]===o[ks[i]])j++;L.push((i===j?ks[i]:ks[i]+'-'+ks[j])+' '+o[ks[i]]);i=j+1}return L.join('\n')};
function detay(id,i,tr){const nx=tr.nextElementSibling;if(nx&&nx.className==='dt'){nx.remove();return}
 const{sv,R}=analiz(id),r=R[i],key=anah(sv,r.x.kt),bos=c=>!c||'-*?'.includes(c);
 const cl=m=>{const G={};for(const q in(m||{}))(G[m[q]]=G[m[q]]||[]).push(+q);
  return Object.entries(G).map(([k,qs])=>{qs.sort((a,b)=>a-b);const d=qs.filter(q=>r.x.cev[q-1]===key[q-1]).length,y=qs.filter(q=>!bos(r.x.cev[q-1])&&r.x.cev[q-1]!==key[q-1]).length;return[k,qs.join(', '),d,y,qs.length-d-y,Math.round(100*d/qs.length)]}).sort((a,b)=>a[5]-b[5])};
 const tb=(b,A)=>A.length?'<p><b>'+b+'</b></p><div class="tbl"><table><tr><th>'+b+'</th><th>Sorular</th><th>D</th><th>Y</th><th>B</th><th>Başarı</th></tr>'+A.map(a=>'<tr><td>'+esc(a[0])+'</td><td>'+a[1]+'</td><td>'+a[2]+'</td><td>'+a[3]+'</td><td>'+a[4]+'</td><td>%'+a[5]+'</td></tr>').join('')+'</table></div>':'';
 const row=document.createElement('tr'),td=document.createElement('td');row.className='dt';td.colSpan=9;
 td.innerHTML='<b>Soru soru:</b> '+Array.from({length:sv.n},(_,q)=>{const c=r.x.cev[q],ok=c===key[q];return'<span style="color:var(--'+(ok?'ok':bos(c)?'mut':'err')+')">'+(q+1)+(ok?'✓':bos(c)?'–':'✗')+'</span>'}).join(' ')+(tb('Kazanım',cl(sv.kz))+tb('Konu',cl(sv.kn))||'<p class="not">Kazanım veya konu dökümü için sınav kartında soruların kazanım ve konusunu girin.</p>');
 row.appendChild(td);tr.after(row)}
svDoldur();
say();ciz();

if(!window.claude){document.querySelectorAll('.bulutBlok').forEach(e=>e.hidden=true);const n=$('#yerelNot');if(n)n.hidden=false}
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(()=>{});
