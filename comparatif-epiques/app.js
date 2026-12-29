"use strict";
const $=id=>document.getElementById(id);
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fr=n=>n==null?"—":new Intl.NumberFormat("fr-FR",{maximumFractionDigits:2}).format(n);
const arts=DATA.arts;
const idx=Object.fromEntries(arts.map(a=>[a.slug,a]));
const flat=arts.flatMap(a=>a.spells.map((s,i)=>({...s,art:a,order:i})));
const opts=(arr)=>arr.map(([k,v])=>'<option value="'+esc(k)+'">'+esc(v)+'</option>').join("");
$("grade").innerHTML=opts(DATA.grades.map(g=>[g.n,"Grade "+g.n]));
$("grade").value="3";
for(const k of ["left","right"]) $(k).innerHTML=opts(arts.map(a=>[a.slug,a.name+" · "+a.faction]));
$("left").value="grimmjow";$("right").value="byakuya-kuchiki";
const state=()=>({grade:+$("grade").value,lvl:+$("level").value,points:+$("points").value,scope:$("scope").value});
const val=(s,l)=>s.passive?[null,null,null]:s.levels[Math.min(l,s.levels.length-1)];
const active=(a,g)=>a.spells.filter(s=>!s.passive&&s.grade<=g);
const gradeInfo=g=>DATA.grades.find(v=>v.n===g);
const multiplier=(g,p)=> (1+gradeInfo(g).damage/100)*(1+p*DATA.pointPct/100);
const active2=(a,g)=>active(a,g).filter(s=>!s.resurrection).slice(0,2);
const total=(items,i,l)=>items.length?items.reduce((sum,s)=>sum+(val(s,l)[i]??0),0):null;
const color=a=>esc(a.color);
const fac=a=>'<span class="badge '+(a.faction==="Hollow"?"hollow":"shini")+'">'+esc(a.faction)+'</span>';
function displayValue(v,s,l){return v==null?"—":fr(v)}
function kit(a,st){const a2=active2(a,st.grade);return {a,a2,cost:total(a2,2,st.lvl),base:total(a2,0,st.lvl),cd:a2.map(s=>val(s,st.lvl)[1]),act:active(a,st.grade).length,pass:a.spells.filter(s=>s.passive&&s.grade<=st.grade).length}}
function benchmark(a,st,k){
 const d=k.a2.map(s=>val(s,st.lvl)[0]);const x=d[0]??0,y=d[1]??0;const has=k.a2.length>1,pass=st.grade>=2;
 let value=x+(has?y:0),desc="Ref. cumulée, si tous les impacts touchent.";
 if(a.slug==="grimmjow"){value=x*(pass?1.15:1)+(has?y:0);desc="Griffe"+(pass?" +15 %":"")+" et morsure ; griffes/temps de forme non comptés. Description de Griffe Azur à corriger."}
 if(a.slug==="byakuya-kuchiki"){value=x*(pass?1.2:1)+(has?y:0);desc="Entaille"+(pass?" +20 %":"")+" et référence de l'aura ; mitigation et touches non quantifiées."}
 if(a.slug==="nnoitra"){value=x*1.3+(has?y:0);desc="Fauchage aller et retour (+30 %)"+(has?" + Tranchant":"")+" ; saignement non ajouté."}
 if(a.slug==="plantes"){value=x+(has?y*2*1.7:0);desc=has?"Épines + deux morsures réveillées à 170 % ; nécessite deux plantes qui touchent. Morsures simples : "+fr(x+y*2)+".":"Épines seules, invocation bloquée."}
 if(a.slug==="raijin"){value=x+(has?y:0);desc=has?"Chute complète + explosion Shunkō ; pas de bouclier simultané supposé. Charge complète : "+fr(x)+" + buff.":"Chute complète (total, pas par impact)."}
 if(a.slug==="carcasse"){desc=has?"Lance + cage si les deux touchent. L'entrave et le rapprochement ne sont pas valorisés en dégâts.":"Lance seule."}
 return {value,desc};
}
function renderKits(st){
 const g=gradeInfo(st.grade);const m=multiplier(st.grade,st.points);
 $("pointText").textContent=st.points+" pt"+(st.points===1?"":"s")+" · +"+fr(st.points*DATA.pointPct)+" %";
 $("scale").innerHTML="<span><b>Grade "+st.grade+"</b></span><span>PV "+fr(g.hp)+"</span><span>Reiatsu de grade "+fr(g.reiatsu)+"</span><span>Sorts +"+fr(g.damage)+" % par grade</span><span>Estimation grade × points : <b>×"+fr(m)+"</b></span>";
 const ks=arts.map(a=>kit(a,st)).sort((a,b)=>a.cost-b.cost||a.a.name.localeCompare(b.a.name));
 $("kits").innerHTML=ks.map(k=>'<tr><th><span style="color:'+color(k.a)+'">●</span> '+esc(k.a.name)+'<small>'+esc(k.a.faction)+' · '+esc(k.a.power)+'</small></th><td>'+k.act+'</td><td>'+k.pass+'</td><td><strong>'+fr(k.cost)+'</strong><small>'+k.a2.map(s=>fr(val(s,st.lvl)[2])).join(" + ")+'</small></td><td>'+fr(k.cost/g.reiatsu*100)+' %</td><td>'+k.cd.map(c=>fr(c)+" s").join(" / ")+'</td><td>'+k.a2.map(s=>fr(val(s,st.lvl)[0])).join(" + ")+'<small>Unités à vérifier pour multihits</small></td></tr>').join("");
 const max=Math.max(...ks.map(k=>k.cost));
 $("bench").innerHTML=ks.map(k=>{const b=benchmark(k.a,st,k);return '<article class="bcard"><div class="bhead"><b>'+esc(k.a.name)+'</b><strong>'+fr(k.cost)+' <small>reiatsu</small></strong></div><div class="bar"><span style="width:'+k.cost/max*100+'%;background:'+color(k.a)+'"></span></div><p><strong>'+fr(b.value)+'</strong> puissance conditionnelle <span class="muted">/ '+fr(b.value*m)+' après grade/points (indicatif)</span></p><p class="muted">'+esc(b.desc)+'</p><p><small>'+fr(b.value/k.cost)+' référence / reiatsu · non comparable à un DPS réel</small></p></article>'}).join("");
}
function renderCompare(st){
 $("compare").innerHTML=["left","right"].map(x=>{const a=idx[$(x).value],k=kit(a,st),b=benchmark(a,st,k);
 const rows=a.spells.filter(s=>st.scope==="all"||s.grade<=st.grade).map(s=>{const [d,c,r]=val(s,st.lvl);return '<div class="mini"><strong>'+esc(s.name)+' <small>G'+s.grade+(s.grade>st.grade?' · verrouillé':'')+(s.passive?' · passif':'')+'</small></strong>'+(!s.passive?'<small>'+fr(d)+' puissance · '+fr(c)+' s CD · '+fr(r)+' reiatsu</small>':'')+'<p>'+esc(s.effect)+'</p></div>'}).join("");
 return '<article class="artbox" style="--art:'+color(a)+'">'+fac(a)+'<h3>'+esc(a.name)+'</h3><span class="muted">'+esc(a.role)+'</span><div class="ministat"><span><strong>'+k.act+'</strong> actifs</span><span><strong>'+k.pass+'</strong> passifs</span><span><strong>'+fr(k.cost)+'</strong> reiatsu (2 sorts)</span></div><p><strong>Atout :</strong> '+esc(a.strength)+'</p><p><strong>Limite :</strong> '+esc(a.weakness)+'</p>'+rows+'</article>'}).join("");
}
const norm=v=>String(v).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
function resetArt(){const f=$("faction").value,old=$("art").value;const filtered=arts.filter(a=>f==="all"||a.faction===f);$("art").innerHTML=opts([["all","Tous les arts"],...filtered.map(a=>[a.slug,a.name])]);$("art").value=filtered.some(a=>a.slug===old)?old:"all"}
function renderSpells(st){
 const f=$("faction").value,a=$("art").value,t=$("type").value,q=norm($("search").value),sort=$("sort").value;
 let list=flat.filter(s=>(st.scope==="all"||s.grade<=st.grade)&&(f==="all"||f===s.art.faction)&&(a==="all"||a===s.art.slug)&&(t==="all"||(t==="active"&&!s.passive)||(t==="passive"&&s.passive)||(t==="res"&&s.resurrection))&&(!q||norm(s.name+" "+s.type+" "+s.effect+" "+s.art.name+" "+s.note).includes(q)));
 if(sort==="grade")list.sort((a,b)=>a.grade-b.grade);
 else if(["cost","cd","power"].includes(sort)){const n={power:0,cd:1,cost:2}[sort];list.sort((a,b)=>{let x=val(a,st.lvl)[n],y=val(b,st.lvl)[n];if(x==null)return y==null?0:1;if(y==null)return -1;return sort==="power"?y-x:x-y})}
 $("count").textContent=list.length+" / 51 entrées";
 const m=multiplier(st.grade,st.points);
 $("spellList").innerHTML=list.map(s=>{
 const [d,cd,cost]=val(s,st.lvl),locked=s.grade>st.grade;
 const p=s.passive?'':'<div class="statgrid"><div><b>'+fr(d)+'</b><span>Puissance réf.</span></div><div><b>'+fr(cd)+(cd!=null?' s':'')+'</b><span>Recharge</span></div><div><b>'+fr(cost)+'</b><span>Reiatsu</span></div></div>';
 const lvl=s.passive||s.levels.length<=1?"":'<details><summary>Voir base et les '+(s.levels.length-1)+' paliers</summary><table><thead><tr><th>Palier</th><th>Puiss.</th><th>CD s</th><th>Coût</th><th>Points</th></tr></thead><tbody>'+s.levels.map((v,i)=>'<tr><th>'+(!i?'Base':i===s.levels.length-1?'Max':i)+'</th><td>'+fr(v[0])+'</td><td>'+fr(v[1])+'</td><td>'+fr(v[2])+'</td><td>'+fr(i?s.paliers[i-1]?.points:s.price)+'</td></tr>'+((i&&s.paliers[i-1]?.mods.length)?'<tr><td colspan="5"><small>'+esc(s.paliers[i-1].mods.join(" · "))+'</small></td></tr>':'')).join("")+'</tbody></table><p class="fine">Points : acquisition puis points d’amélioration de chaque palier, selon l’export.</p></details>';
 return '<article class="spell '+(locked?'locked':'')+'" style="--art:'+color(s.art)+'"><div class="head">'+fac(s.art)+'<span class="badge">G'+s.grade+(locked?' · verrouillé':' · accessible')+'</span></div><h3>'+esc(s.name)+'</h3><div class="artname">'+esc(s.art.name)+' · '+esc(s.type)+'</div>'+p+(d!=null&&!locked&&!s.passive&&!s.resurrection?'<p class="fine">Référence × grade/points : '+fr(d*m)+' (pas les PV réellement retirés).</p>':'')+'<p class="effect">'+esc(s.effect)+'</p><p class="note"><strong>Lecture :</strong> '+esc(s.note)+'</p>'+lvl+'</article>';
 }).join("")||'<p class="empty">Aucun sort pour ces filtres.</p>';
}
function render(){const st=state();renderKits(st);renderCompare(st);renderSpells(st)}
resetArt();for(const id of ["grade","level","scope","left","right","art","type","sort"])$(id).addEventListener("change",render);$("points").addEventListener("input",render);$("search").addEventListener("input",()=>renderSpells(state()));$("faction").addEventListener("change",()=>{resetArt();renderSpells(state())});render();
