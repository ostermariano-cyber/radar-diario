'use strict';
const $=id=>document.getElementById(id), channels={mundo:{label:'BRASIL E MUNDO',title:'Brasil e Mundo',subtitle:'As principais notícias do Brasil e do mundo, com contexto, fontes e uma narração feita para o seu dia.',schedule:'Edição diária · 6h'},educacao:{label:'JURÍDICO E EDUCACIONAL',title:'Jurídico e Educacional',subtitle:'Legislação, jurisprudência, políticas educacionais e gestão pública: o que mudou e por que importa.',schedule:'Edição diária · 8h'}};
const synth=window.speechSynthesis, speechSupported=!!synth&&'SpeechSynthesisUtterance'in window;
let channel='mundo',index=[],edition=null,selectedId='',pageSize=12,loadToken=0,editionToken=0,queue=[],part=0,generation=0,current=null,paused=false,playing=false,playLabel='',voices=[];
const dateFmt=d=>new Intl.DateTimeFormat('pt-BR',{dateStyle:'long',timeZone:'UTC'}).format(new Date(d+'T12:00:00Z'));
const fold=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR');
const safeId=s=>/^[0-9]{4}-[0-9]{2}-[0-9]{2}(?:-[a-z0-9-]{1,35})?$/.test(s);
const el=(tag,txt,cls)=>{const x=document.createElement(tag);if(txt!==undefined)x.textContent=txt;if(cls)x.className=cls;return x};
const pref=(key,val)=>{try{if(val===undefined)return localStorage.getItem(key);localStorage.setItem(key,val)}catch{}};
function dateToday(){return new Intl.DateTimeFormat('pt-BR',{dateStyle:'full',timeZone:'America/Sao_Paulo'}).format(new Date())}
$('today').textContent=dateToday();
document.body.classList.toggle('dark',pref('theme')==='dark'||(!pref('theme')&&matchMedia('(prefers-color-scheme: dark)').matches));
$('theme').addEventListener('click',()=>{document.body.classList.toggle('dark');pref('theme',document.body.classList.contains('dark')?'dark':'light')});
function viewMessage(title,body){$('briefing-list').replaceChildren(el('li',title));const box=el('div',undefined,'empty');box.append(el('p','EDIÇÃO DO DIA','kicker'),el('h2',title),el('p',body));$('edition').replaceChildren(box)}
function setVoiceList(){if(!speechSupported)return;const old=$('voice').value||pref('voice')||'';voices=synth.getVoices().filter(v=>/^pt(?:-|_)/i.test(v.lang));$('voice').replaceChildren(new Option('Português (padrão do dispositivo)',''));for(const v of voices)$('voice').append(new Option(v.name+' · '+v.lang,v.voiceURI));if(voices.some(v=>v.voiceURI===old))$('voice').value=old}
if(speechSupported){setVoiceList();synth.addEventListener('voiceschanged',setVoiceList)}
$('voice').addEventListener('change',()=>pref('voice',$('voice').value));
const savedRate=pref('rate');if([...$('rate').options].some(o=>o.value===savedRate))$('rate').value=savedRate;
$('rate').addEventListener('change',()=>pref('rate',$('rate').value));
function controls(){ $('play').disabled=!speechSupported||playing;$('play').textContent=edition?'▶ Ouvir edição':'▶ Testar narração'; $('pause').disabled=!playing;$('pause').textContent=paused?'▶ Retomar':'Ⅱ Pausar';$('stop').disabled=!playing;document.querySelectorAll('.listen').forEach(b=>b.disabled=!speechSupported)}
function stop(reset=true){generation++;if(speechSupported)synth.cancel();playing=false;paused=false;current=null;if(reset){queue=[];part=0;$('progress').value=0;$('progress').max=1;$('player-status').textContent=edition?'Pronto para ouvir.':'Escolha uma edição publicada.'}controls()}
function splitSpeech(text){const words=String(text).replace(/\s+/g,' ').trim().split(' '),out=[];let chunk='';for(const word of words){if(chunk&&chunk.length+word.length+1>210){out.push(chunk);chunk=''}chunk+=(chunk?' ':'')+word;if(chunk.length>105&&/[.!?]$/.test(word)){out.push(chunk);chunk=''}}if(chunk)out.push(chunk);return out.filter(Boolean)}
function next(token){if(token!==generation||!playing)return;if(part>=queue.length){playing=false;paused=false;current=null;$('progress').value=queue.length;$('player-status').textContent='Narração concluída.';controls();return}const u=new SpeechSynthesisUtterance(queue[part]);u.lang='pt-BR';u.rate=Number($('rate').value);const v=voices.find(v=>v.voiceURI===$('voice').value)||voices.find(v=>/^pt[-_]BR$/i.test(v.lang));if(v)u.voice=v;current=u;$('player-status').textContent=playLabel+' · trecho '+(part+1)+' de '+queue.length;u.onend=()=>{if(token!==generation)return;part++;$('progress').value=part;next(token)};u.onerror=e=>{if(token!==generation)return;stop(false);$('player-status').textContent='Não foi possível continuar a voz. Tente outra voz ou navegador.'};synth.speak(u)}
function speak(text,label){if(!speechSupported||!text)return;stop();queue=splitSpeech(text);if(!queue.length)return;part=0;playLabel=label;playing=true;$('progress').max=queue.length;$('progress').value=0;controls();next(generation)}
function narration(a){return a.narration||[a.title,a.body].filter(Boolean).join('. ')}
$('play').addEventListener('click',()=>{if(edition)speak(edition.narration||[edition.intro,...edition.articles.map(narration),edition.outro].filter(Boolean).join(' '),'Edição completa');else speak('Olá, você está ouvindo o Radar Diário. Este é um teste de narração. Quando as novas edições forem publicadas, você poderá ouvir as notícias do Brasil e do mundo, ou acompanhar as novidades do direito, da educação e da gestão pública.','Teste de narração')});
$('pause').addEventListener('click',()=>{if(!playing)return;if(paused){synth.resume();paused=false;$('player-status').textContent=playLabel+' · trecho '+(part+1)+' de '+queue.length}else{synth.pause();paused=true;$('player-status').textContent='Narração pausada.'}controls()});
$('stop').addEventListener('click',()=>stop());window.addEventListener('pagehide',()=>{if(speechSupported)synth.cancel()});
function sectionTheme(a){
 const s=fold(a.category+' '+a.title);
 if(/tecnologia|seguranca digital|inteligencia artificial|chips/.test(s))return 'technology';
 if(/clima|meio ambiente|saude publica|humanitaria/.test(s))return 'environment';
 if(/direito administrativo|gestao de pessoas|direito financeiro|controle externo|icms|tribunal/.test(s))return 'government';
 if(/educacao|educacional|censo|fundeb|estudante|academica/.test(s))return 'school';
 if(/economia|comercio|contas publicas|financiamento|banco/.test(s))return 'economy';
 return 'world';
}
function excerpt(body,max=190){const p=String(body).split(/\n\s*\n/)[0].trim();if(p.length<=max)return p;return p.slice(0,max).replace(/\s+\S*$/,'')+'…'}
function visual(a,eager=false){
 const im=a.image;
 if(!im||typeof im.path!=='string'||!/^assets\/edicoes\/(mundo|educacao)\/[a-z0-9-]+\/[a-z0-9-]+\.(webp|jpe?g|png)$/.test(im.path))return null;
 const pic=el('figure',undefined,'news-visual'),img=el('img');
 img.src=im.path;img.alt=typeof im.alt==='string'?im.alt:'Imagem temática ilustrativa';img.loading=eager?'eager':'lazy';img.decoding='async';
 pic.append(img,el('figcaption',typeof im.credit==='string'?im.credit:'Imagem ilustrativa','image-credit'));
 img.addEventListener('error',()=>{pic.parentElement?.classList.add('no-visual');pic.remove()},{once:true});
 return pic;
}
function attachVisual(parent,a,eager=false,seen=null){const image=visual(a,eager);if(!image||(seen&&seen.has(a.image.path))){parent.classList.add('no-visual');return}if(seen)seen.add(a.image.path);parent.append(image)}
function jumpToArticle(i){const target=$('materia-'+(i+1));if(!target)return;const details=target.querySelector('details');if(details)details.open=true;target.scrollIntoView({behavior:'smooth',block:'start'});target.focus({preventScroll:true})}
function headlineLink(a,i,cls){const link=el('a',a.title,cls);link.href='#materia-'+(i+1);link.addEventListener('click',e=>{e.preventDefault();jumpToArticle(i)});return link}
function renderEdition(data){
 const header=el('section',undefined,'edition-header');
 header.append(el('p','EDIÇÃO • '+channels[channel].label,'kicker'),el('h2',data.title),el('div',dateFmt(data.date)+' · '+data.articles.length+' matérias','meta'));
 if(data.summary)header.append(el('p',data.summary));
 const nodes=[header],top=el('section',undefined,'headlines'),heading=el('div',undefined,'section-heading');heading.append(el('h2','Destaques'));top.append(heading);
 const mosaic=el('div',undefined,'headline-grid'),lead=data.articles[0],seenImages=new Set();
 if(lead){
  const big=el('article',undefined,'lead');attachVisual(big,lead,true,seenImages);const body=el('div',undefined,'lead-text');body.append(el('p',lead.category||channels[channel].label,'kicker'));const h=el('h3');h.append(headlineLink(lead,0));body.append(h,el('p',excerpt(lead.body,240),'deck'));big.append(body);mosaic.append(big);
  const side=el('div',undefined,'secondary-stories');
  for(let i=1;i<Math.min(3,data.articles.length);i++){const a=data.articles[i],story=el('article',undefined,'secondary');attachVisual(story,a,true,seenImages);const text=el('div',undefined,'secondary-text');text.append(el('p',a.category||channels[channel].label,'kicker'));const h=el('h3');h.append(headlineLink(a,i));text.append(h);story.append(text);side.append(story)}
  if(side.children.length)mosaic.append(side);else mosaic.classList.add('single');
  top.append(mosaic);nodes.push(top);
 }
 const listHeading=el('div',undefined,'section-heading feed-heading');listHeading.id='todas-noticias';listHeading.append(el('h2','Todas as notícias'));nodes.push(listHeading);
 const briefing=[];
 for(const [i,a] of data.articles.entries()){
  const b=el('li');b.append(el('p',a.category||channels[channel].label,'brief-category'),headlineLink(a,i));briefing.push(b);
  const article=el('article',undefined,'article news-row');article.id='materia-'+(i+1);article.tabIndex=-1;
  const teaser=el('div',undefined,'news-teaser');if(i>=3)attachVisual(teaser,a,false,seenImages);else teaser.classList.add('no-visual');
  const text=el('div',undefined,'news-text');text.append(el('p',a.category||channels[channel].label,'kicker'),el('h3',a.title),el('p',excerpt(a.body,230),'deck'));
  const listen=el('button','▶ Ouvir matéria','listen');listen.type='button';listen.addEventListener('click',()=>speak(narration(a),a.title));text.append(listen);teaser.append(text);article.append(teaser);
  const details=el('details',undefined,'article-details'),summary=el('summary','Ler matéria e fontes');details.append(summary);
  const full=el('div',undefined,'article-full');full.append(el('p',a.body,'article-body'));
  if(a.impact){const block=el('div',undefined,'impact');block.append(el('h4','Por que importa / o que acompanhar'),el('p',a.impact));full.append(block)}
  const sources=el('ul',undefined,'source-list');let count=0;
  for(const source of a.sources||[]){try{const url=new URL(source.url);if(!['http:','https:'].includes(url.protocol))continue;const item=el('li'),link=el('a',source.label||url.hostname);link.href=url.href;link.target='_blank';link.rel='noopener noreferrer';item.append(link);if(source.date)item.append(document.createTextNode(' · '+source.date));sources.append(item);count++}catch{}}
  if(count){const label=el('li');label.append(el('b','Fontes e documentos'));sources.prepend(label);full.append(sources)}
  details.append(full);article.append(details);nodes.push(article);
 }
 if(data.corrections)nodes.push(el('p',data.corrections,'empty'));
 $('edition').replaceChildren(...nodes);
 $('briefing-list').replaceChildren(...(briefing.length?briefing.slice(0,6):[el('li','Nenhuma matéria publicada.')]));if(briefing.length>6){const more=el('li');const a=el('a','Ver todas as notícias →','briefing-more');a.href='#todas-noticias';more.append(a);$('briefing-list').append(more)}
 controls();$('player-status').textContent=speechSupported?'Pronto para ouvir.':'Síntese de voz indisponível neste navegador.';
}
async function getJSON(path){const res=await fetch(path,{cache:'no-cache'});if(!res.ok)throw Error('HTTP '+res.status);return res.json()}
function filtered(){const q=fold($('search').value).trim(),date=$('date').value;return index.filter(e=>(!date||e.date===date)&&(!q||q.split(/\s+/).every(w=>fold([e.title,e.summary,...(e.keywords||[]),...(e.headlines||[])].join(' ')).includes(w))))}
function renderArchive(){const hits=filtered(),nodes=[];for(const e of hits.slice(0,pageSize)){const button=el('button',undefined,'archive-item');button.type='button';button.setAttribute('aria-current',String(e.id===selectedId));button.append(el('small',dateFmt(e.date)),el('span',e.title));button.addEventListener('click',()=>openEdition(e.id,true));nodes.push(button)}if(!nodes.length)nodes.push(el('p',index.length?'Nenhuma edição encontrada.':'Nenhuma edição publicada nesta editoria.'));$('archive-list').replaceChildren(...nodes);$('more').hidden=hits.length<=pageSize}
async function openEdition(id,fromArchive=false){if(!safeId(id)||!index.some(x=>x.id===id))return;const ct=channel,token=++editionToken;stop();edition=null;selectedId=id;controls();renderArchive();viewMessage('Carregando edição…','Aguarde um instante.');try{const d=await getJSON('data/'+ct+'/'+id+'.json');if(token!==editionToken||ct!==channel)return;if(d.id!==id||d.channel!==ct||!Array.isArray(d.articles)||!d.articles.every(a=>typeof a.title==='string'&&typeof a.body==='string'))throw Error('Formato inválido');edition=d;renderEdition(d);const url=new URL(location.href);url.searchParams.set('canal',ct);url.searchParams.set('edicao',id);history.replaceState(null,'',url);if(fromArchive)$('edition').scrollIntoView({behavior:'smooth',block:'start'})}catch(e){if(token!==editionToken||ct!==channel)return;viewMessage('Não foi possível carregar a edição.','Tente novamente em alguns instantes ou escolha outra edição.');$('player-status').textContent='Edição indisponível.'}}
async function setChannel(ch,requested=''){if(!channels[ch])return;channel=ch;const token=++loadToken;++editionToken;stop();edition=null;selectedId='';index=[];pageSize=12;$('search').value='';$('date').value='';controls();const c=channels[ch];$('channel-label').textContent=c.label;$('channel-title').textContent=c.title;$('channel-subtitle').textContent=c.subtitle;$('schedule').textContent=c.schedule;document.querySelectorAll('[data-channel]').forEach(b=>{const active=b.dataset.channel===ch;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active))});$('archive-list').replaceChildren(el('p','Carregando…'));viewMessage('Buscando as edições…','Aguarde um instante.');try{const d=await getJSON('data/'+ch+'/index.json');if(token!==loadToken)return;if(!Array.isArray(d.editions))throw Error('Formato inválido');index=d.editions.filter(e=>safeId(e.id)&&/^\d{4}-\d{2}-\d{2}$/.test(e.date)).sort((a,b)=>String(b.publishedAt||b.date).localeCompare(String(a.publishedAt||a.date)));renderArchive();if(index.length)await openEdition(index.some(e=>e.id===requested)?requested:index[0].id);else{viewMessage('A primeira edição está a caminho.','As notícias aparecerão aqui assim que forem publicadas. Você poderá ler ou ouvir cada edição e acessar as anteriores no arquivo.');$('player-status').textContent=speechSupported?'Aguardando publicação.':'Síntese de voz indisponível neste navegador.';const url=new URL(location.href);url.searchParams.set('canal',ch);url.searchParams.delete('edicao');history.replaceState(null,'',url)}}catch(e){if(token!==loadToken)return;viewMessage('Arquivo temporariamente indisponível.','Não foi possível consultar as edições. Recarregue a página para tentar novamente.');$('archive-list').replaceChildren(el('p','Não foi possível carregar o arquivo.'))}}
document.querySelectorAll('[data-channel]').forEach(b=>b.addEventListener('click',()=>setChannel(b.dataset.channel)));for(const id of ['search','date'])$(id).addEventListener('input',()=>{pageSize=12;renderArchive()});$('clear').addEventListener('click',()=>{$('search').value='';$('date').value='';pageSize=12;renderArchive()});$('more').addEventListener('click',()=>{pageSize+=12;renderArchive()});const params=new URLSearchParams(location.search);setChannel(channels[params.get('canal')]?params.get('canal'):'mundo',params.get('edicao')||'');

