"use strict";
// Store: l'unico punto che legge e scrive i dati. Una sincronia futura si aggancia qui.
var Store=(function(){var KEY="bistarai-dati",PREV="bistarai-dati-prima";
function get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}}
return{read:function(){return get(KEY)},previous:function(){return get(PREV)},write:function(d){localStorage.setItem(KEY,JSON.stringify(d))},
keepPrevious:function(){try{var o=localStorage.getItem(KEY);if(o)localStorage.setItem(PREV,o)}catch(e){}},
persist:function(){if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()}}})();
var TABS=[["oggi","Oggi"],["giro","Percorso"],["zaino","Zaino"],["sos","SOS"],["altro","Altro"]];
var PHRASES=[["Namaste","Ciao, buongiorno"],["Dhanyabad","Grazie"],["Masu nahalnus","Senza carne, per favore"],["Dudh ra ghiu nahalnus","Senza latte e senza ghee"],["Maha nahalnus","Senza miele"],["Mitho chha","È buono"],["Kati ho?","Quanto costa?"],["Pani / tato pani","Acqua / acqua calda"],["Malai sanchai chhaina","Non sto bene"],["Tauko dukhyo","Mi fa male la testa"],["Charpi kaha chha?","Dov'è il bagno?"]];
var PHASES={ora:"Da subito",gen:"Gennaio",feb:"Febbraio",mar:"Marzo",ult:"Ultime 2 settimane",ktm:"A Kathmandu",rit:"Dopo il rientro"};
var S=null,tab="oggi",sub="",day=0,msg="",pending=null;
function $(id){return document.getElementById(id)}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return"&#"+c.charCodeAt(0)+";"})}
function iso(){var t=new Date();return t.getFullYear()+"-"+String(t.getMonth()+1).padStart(2,"0")+"-"+String(t.getDate()).padStart(2,"0")}
function dt(s){return new Date(s+"T12:00:00")}
function fd(s,short){var d=dt(s);return isNaN(d)?"":d.toLocaleDateString("it-IT",short?{day:"numeric",month:"short"}:{weekday:"long",day:"numeric",month:"long"})}
function num(n){return Number(n).toLocaleString("it-IT",{useGrouping:"always",maximumFractionDigits:2})}
function m(n){return n?num(n)+" m":"—"}
function eur(n){return num(Math.round(+n||0))+" €"}
function valid(d){return d&&typeof d==="object"&&Array.isArray(d.itin)&&d.itin.length&&d.itin.every(function(x){return x&&typeof x.date==="string"})&&Array.isArray(d.tasks)&&Array.isArray(d.pack)&&Array.isArray(d.budget)&&d.settings}
function fill(d){d.docs=d.docs||{};d.notes=d.notes||"";d.sos=Array.isArray(d.sos)?d.sos:[];d.flight=d.flight||{};d.flight.book=d.flight.book||{};return d}
function load(){var d=Store.read();return valid(d)?fill(d):null}
function save(){try{S.savedAt=Date.now();Store.write(S);msg=""}catch(e){msg="Non riesco a salvare sul telefono: esporta subito una copia da Altro › I miei dati."}var f=$("msg");if(f){f.textContent=msg;f.hidden=!msg}}
function start(){var t=iso(),i=S.itin.findIndex(function(x){return x.date===t});day=i>=0?i:t>S.itin[S.itin.length-1].date?S.itin.length-1:0}

function oggi(){
  var x=S.itin[day],prev=S.itin[day-1],d=x.alt&&prev&&prev.alt?x.alt-prev.alt:null,left=Math.round((dt(S.itin[0].date)-dt(iso()))/864e5);
  var h=left>0?'<div class="flag">Mancano '+left+' giorni. Sfoglia le giornate per vedere come saranno.</div>':'';
  h+='<div class="brand">Bistarai</div><div class="days"><button data-go="-1" aria-label="Giorno prima">‹</button><div><b>Giorno '+(day+1)+' di '+S.itin.length+(x.date===iso()?" · oggi":"")+'</b><br><span class="mut">'+fd(x.date)+'</span></div><button data-go="1" aria-label="Giorno dopo">›</button></div>';
  h+='<h1>'+esc(x.title)+'</h1>'+(x.info?'<p class="mut">'+esc(x.info)+'</p>':'');
  h+='<div class="nums"><div><b>'+m(x.alt)+'</b><span>dove dormi</span></div><div><b>'+(d===null?"—":(d>0?"+":"")+num(d)+" m")+'</b><span>da ieri</span></div><div><b>'+m(x.peak||x.alt)+'</b><span>punto più alto</span></div></div>';
  if(d>500&&x.alt>3000)h+='<div class="alert">Sali di '+num(d)+' m per la notte: oltre i 500 consigliati. Parlane con la guida.</div>';
  h+='<div class="card"><span class="mut">Stanotte dormi a</span><div class="big">'+esc(x.sleep)+'</div></div>';
  h+='<label class="chk"><input type="checkbox" data-done="1"'+(x.done?" checked":"")+'><span>Giornata fatta</span></label>';
  h+='<h2>Diario del giorno</h2><textarea id="diary" aria-label="Diario del giorno" placeholder="Scrivi qui, resta sul telefono">'+esc(x.note)+'</textarea>';
  return h;
}
function giro(){return '<h1>Percorso</h1>'+S.itin.map(function(x,i){return'<button class="row" data-day="'+i+'" aria-current="'+(i===day)+'"><b>'+(i+1)+'</b><span>'+esc(x.title)+'<br><span class="mut">'+fd(x.date)+(x.done?" · fatta":"")+'</span></span><span>'+m(x.alt)+'</span></button>'}).join("")}
function zaino(){
  var n=S.pack.filter(function(p){return p.in}).length,g=0,cats=[];
  S.pack.forEach(function(p){if(!p.worn)g+=+p.g||0;if(cats.indexOf(p.cat)<0)cats.push(p.cat)});
  return'<h1>Zaino</h1><p><span class="big">'+n+' di '+S.pack.length+'</span> già dentro · peso stimato '+num(Math.round(g/100)/10)+' kg</p>'+cats.map(function(c){return'<h2>'+esc(c)+'</h2>'+S.pack.map(function(p,i){return p.cat!==c?"":'<label class="chk"><input type="checkbox" data-pack="'+i+'"'+(p.in?" checked":"")+'><span>'+esc(p.name)+'</span></label>'}).join("")}).join("")
}
function sos(){
  return'<h1>Emergenza</h1><div class="card"><dl><dt>Polizia turistica (parlano inglese)</dt><dd>1144</dd><dt>Ambulanza</dt><dd>102</dd><dt>Polizia</dt><dd>100</dd><dt>Vigili del fuoco</dt><dd>101</dd><dt>Polizia turistica, Thamel (Kathmandu)</dt><dd>+977 9851289453</dd><dt>Polizia turistica, Pokhara</dt><dd>+977 9856082761</dd></dl></div>'+
  '<div class="card"><dl>'+S.sos.map(function(r){return'<dt>'+esc(r[0])+'</dt><dd class="pre">'+(r[1]?esc(r[1]):'<span class="late">da compilare</span>')+'</dd>'}).join("")+'</dl></div><button class="wide" data-sub="sosmod">Modifica questi dati</button>';
}
function sosmod(){return'<h1>Dati di emergenza</h1>'+S.sos.map(function(r,i){return'<h2><label for="s'+i+'">'+esc(r[0])+'</label></h2><textarea id="s'+i+'" data-sos="'+i+'">'+esc(r[1])+'</textarea>'}).join("")}
function altro(){return'<h1>Altro</h1>'+[["scad","Scadenze"],["budget","Budget"],["volo","Volo"],["doc","Documenti"],["utile","Rupie, frasi e quota"],["note","Note"],["dati","I miei dati"]].map(function(a){return'<button class="wide" data-sub="'+a[0]+'">'+a[1]+'</button>'}).join("")}
function scad(){
  var t=iso(),todo=S.tasks.map(function(x,i){return[x,i]}).sort(function(a,b){return(!!a[0].done-!!b[0].done)||(a[0].due||"9").localeCompare(b[0].due||"9")});
  return'<h1>Scadenze</h1><p>'+S.tasks.filter(function(x){return x.done}).length+' fatte su '+S.tasks.length+'</p>'+todo.map(function(p){var x=p[0];return'<label class="chk"><input type="checkbox" data-task="'+p[1]+'"'+(x.done?" checked":"")+'><span>'+esc(x.text)+'<br><span class="'+(!x.done&&x.due&&x.due<t?"late":"mut")+'">'+(x.due?fd(x.due,true):esc(PHASES[x.ph]||""))+'</span></span></label>'}).join("")+
  '<h2>Aggiungi</h2><input type="text" id="nt" aria-label="Cosa da fare" placeholder="Cosa da fare"><input type="date" id="nd" aria-label="Scadenza"><button class="primary wide" data-act="addtask">Aggiungi</button>'
}
function tot(f){return S.budget.reduce(function(a,b){return a+(+b[f]||0)},0)}
function budget(){return'<h1>Budget</h1><div class="card"><span class="mut">Speso</span><div class="big" id="bt">'+eur(tot("act"))+'</div><span class="mut">Stima: '+eur(tot("min"))+' – '+eur(tot("max"))+'</span></div>'+S.budget.map(function(b,i){return'<div class="card"><label for="b'+i+'">'+esc(b.label)+'</label><p class="mut">Stima '+eur(b.min)+(b.max!==b.min?" – "+eur(b.max):"")+'. Speso in euro:</p><input type="number" inputmode="decimal" min="0" id="b'+i+'" data-budget="'+i+'" value="'+(+b.act||0)+'"></div>'}).join("")}
function volo(){var b=S.flight.book;return'<h1>Volo</h1><div class="card"><dl>'+[["Compagnia",b.airline],["Codice prenotazione",b.pnr],["Andata",b.out],["Ritorno",b.back],["Bagaglio",b.bag],["Posti e pasto",b.seat],["Pagato",b.paid?num(b.paid)+" €":""]].map(function(r){return'<dt>'+r[0]+'</dt><dd class="pre">'+esc(r[1]||"—")+'</dd>'}).join("")+'</dl></div>'}
var DOCL={ag:"Agenzia",gd:"Guida",gd_rate:"Accordi e pagamenti",pass_exp:"Scadenza passaporto",visa:"Visto",ins_co:"Assicurazione e polizza",ins_tel:"Numero d'emergenza assicurazione",avs:"Tessera AVS"};
function doc(){Object.keys(DOCL).forEach(function(k){if(!(k in S.docs))S.docs[k]=""});return'<h1>Documenti</h1><p class="mut">Niente numeri di carte né password.</p>'+Object.keys(S.docs).map(function(k){return'<h2><label for="d-'+esc(k)+'">'+esc(DOCL[k]||k)+'</label></h2><textarea id="d-'+esc(k)+'" data-doc="'+esc(k)+'">'+esc(S.docs[k])+'</textarea>'}).join("")}
function utile(){return'<h1>Utile</h1><h2>Rupie in euro</h2><div class="card"><label for="npr">Rupie</label><input id="npr" type="number" inputmode="decimal" value="900"><div class="big" id="eur" aria-live="polite"></div><span class="mut">Cambio indicativo, da controllare prima di partire.</span></div><h2>Da dire (e mostrare)</h2>'+PHRASES.map(function(p){return'<div class="card"><div class="big">'+esc(p[0])+'</div><span class="mut">'+esc(p[1])+'</span></div>'}).join("")+'<h2>Quota</h2><div class="card">Sopra i 3.000 m alza il posto dove dormi di 300–500 m al giorno al massimo. Sali di giorno e dormi più in basso. Se stai male, non salire e dillo alla guida.</div>'}
function fx(){var v=+$("npr").value||0,s=S.settings;$("eur").textContent=num(Math.round(v/((+s.eurUsd||1.15)*(+s.usdNpr||136))*100)/100)+" €"}
function note(){return'<h1>Note</h1><textarea id="notes" style="min-height:50vh" aria-label="Note">'+esc(S.notes)+'</textarea>'}
function picker(){return'<input type="file" id="file" accept=".json,application/json" aria-label="File dei dati">'}
function dati(){return'<h1>I miei dati</h1><p>Stanno solo su questo telefono. Se cancelli i dati di Chrome o perdi il telefono li perdi: ogni tanto salva una copia.</p><button class="primary wide" data-act="export">Salva una copia</button><h2>Carica da file</h2>'+(pending?'<div class="alert">Il file sostituisce i dati che hai ora.</div><button class="primary wide" data-act="yes">Sostituisci</button><button class="wide" data-act="no">Annulla</button>':picker()+'<button class="wide" data-act="undo">Torna ai dati di prima dell\'ultimo caricamento</button>')}
function vuoto(){return'<div class="brand">Bistarai</div><h1>Carica i tuoi dati</h1><p>Scegli il file <b>bistarai-dati.json</b>. Resta sul telefono, non viene spedito da nessuna parte.</p>'+picker()}

var VIEWS={oggi:oggi,giro:giro,zaino:zaino,sos:sos,altro:altro,sosmod:sosmod,scad:scad,budget:budget,volo:volo,doc:doc,utile:utile,note:note,dati:dati};
function draw(){
  var back=sub?'<button class="back" data-act="back">‹ Indietro</button>':'';
  $("m").innerHTML='<div class="alert" id="msg"'+(msg?"":" hidden")+'>'+esc(msg)+'</div>'+(S?back+VIEWS[sub||tab]():vuoto());
  $("n").hidden=!S;
  $("n").innerHTML=TABS.map(function(t){return'<button data-tab="'+t[0]+'" aria-current="'+(t[0]===tab)+'" aria-selected="'+(t[0]===tab)+'">'+t[1]+'</button>'}).join("");
  if(S&&sub==="utile")fx();
}
function replace(d){Store.keepPrevious();S=fill(d);msg="";save();start();pending=null;sub="";tab="oggi";draw();Store.persist()}
function act(a){
  if(a==="back"){sub="";pending=null}
  else if(a==="yes")return replace(pending);
  else if(a==="no")pending=null;
  else if(a==="undo"){var p=Store.previous();if(valid(p))return replace(p);msg="Non ci sono dati di prima."}
  else if(a==="addtask"){var v=$("nt").value.trim();if(!v)return;S.tasks.push({id:"b"+Date.now(),text:v,due:$("nd").value,ph:"ora",done:false});save()}
  else if(a==="export"){var u=URL.createObjectURL(new Blob([JSON.stringify(S,null,1)],{type:"application/json"})),l=document.createElement("a");l.href=u;l.download="bistarai-copia-"+iso()+".json";l.click();setTimeout(function(){URL.revokeObjectURL(u)},1000);return}
  draw();
}
document.addEventListener("click",function(e){var b=e.target.closest("button");if(!b)return;var d=b.dataset;
  if(d.tab){tab=d.tab;sub="";pending=null}
  else if(d.sub)sub=d.sub;
  else if(d.go)day=Math.max(0,Math.min(S.itin.length-1,day+ +d.go));
  else if(d.day){day=+d.day;tab="oggi"}
  else if(d.act)return act(d.act);
  draw();if(!d.go)scrollTo(0,0)});
document.addEventListener("input",function(e){var t=e.target,d=t.dataset;
  if(t.id==="diary"){S.itin[day].note=t.value;save()}
  else if(t.id==="notes"){S.notes=t.value;save()}
  else if(t.id==="npr")fx();
  else if(d.sos){S.sos[+d.sos][1]=t.value;save()}
  else if(d.doc){S.docs[d.doc]=t.value;save()}
  else if(d.budget){S.budget[+d.budget].act=+t.value||0;save();$("bt").textContent=eur(tot("act"))}});
document.addEventListener("change",function(e){var t=e.target,d=t.dataset;
  if(t.id==="file"){var f=t.files[0];if(!f)return;f.text().then(function(x){var j=JSON.parse(x);if(!valid(j))throw 0;if(S){pending=j;draw()}else replace(j)}).catch(function(){msg="Questo file non è un file di Bistarai: non ho cambiato niente.";draw()})}
  else if(d.done){S.itin[day].done=t.checked;save()}
  else if(d.pack){S.pack[+d.pack].in=t.checked;save();var y=scrollY;draw();scrollTo(0,y)}
  else if(d.task){S.tasks[+d.task].done=t.checked;save()}});
S=load();if(S)start();draw();
if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js");
