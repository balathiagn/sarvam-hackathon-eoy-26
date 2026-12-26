const $=id=>document.getElementById(id)
const sample=await (await fetch('/sample.json')).json()
const {live}=await (await fetch('/status')).json()
let doc=sample,audio,rec,timer,run=0,clip
const money=n=>n==null?'Unclear':'₹'+n.toLocaleString('en-IN')
for(let i=0;i<50;i++){
  const bar=document.createElement('i')
  bar.style.cssText='--height:'+(30+55*Math.sin(i*.41)**2)+'px;animation-delay:-'+(i*.13)+'s'
  $('wave').append(bar)
}
function question(){
  $('quote').textContent=doc.terms.quote
  $('law').textContent='In your own words, explain what the employer would pay you each month.'
  $('status').textContent='01   /   Samjhauta asks in Tamil'
  $('ta').textContent=doc.question
  $('translation').textContent='How much do you expect to receive each month?'
  $('ta').className='';$('wave').className='wave';$('wave').hidden=false
  $('numbers').hidden=true;$('explain').hidden=true;$('prompt').textContent=''
}
function reply(txt){
  $('status').textContent='02   /   Your answer · Saaras v4'
  $('ta').textContent=txt;$('wave').className='wave reply'
  $('translation').textContent=txt===sample.result.transcript?'“I’ll get ₹60,000 a month for six months.”':''
}
function result(r){
  const t=doc.terms
  $('wave').hidden=true;$('numbers').hidden=false
  $('status').textContent=r.state==='different'?'03   /   Payment mismatch':r.state==='consistent'?'03   /   Figures mentioned match':'03   /   Please clarify the amount'
  $('quote').replaceChildren()
  const mark=document.createElement('mark')
  mark.textContent=t.quote;$('quote').append(mark)
  $('numbers').innerHTML=[['Your answer',r],['The draft',t]].map(([label,x])=>'<div>'+label+'<strong>'+money(x.monthly)+'</strong>per month<span>'+money(x.total)+' total</span></div>').join('')
  $('ta').className='correction'
  $('ta').textContent=r.explanation
  $('translation').textContent=money(t.total)+' in total, paid over '+t.months+' months.'
  $('prompt').textContent=r.state==='different'?'The monthly payment and the total are different amounts.':r.state==='unclear'?'Please restate the total and monthly amount separately.':'Check the other terms with a lawyer.'
  $('law').replaceChildren()
  const b=document.createElement('b');b.textContent='Ask your lawyer'
  $('law').append(b,document.createElement('br'),t.final?'Which wage claims does “full and final” settle? What happens if a payment is missed?':'What happens if a payment is missed?')
  clip=r.audio?'data:audio/wav;base64,'+r.audio:'/clarify.wav'
  $('explain').hidden=false
}
function stop(){audio?.pause();run++;$('demo').textContent='▶ Play Tamil demo';$('message').textContent=''}
function play(src,next){
  const id=run
  audio=new Audio(src)
  audio.onended=()=>{if(id===run)next?.()}
  audio.play().catch(()=>{if(id===run)$('message').textContent='Audio unavailable. Try playing again.'})
}
$('demo').onclick=()=>{
  stop();doc=sample;question()
  $('name').textContent='Fictional draft  /  English';$('clause').textContent='Clause 3  /  Payment terms'
  $('demo').textContent='↻ Restart demo'
  play('/ask.wav',()=>{reply(sample.result.transcript);play('/reply.wav',()=>{
    result(sample.result);play(clip,()=>{$('demo').textContent='▶ Replay Tamil demo'})
  })})
}
$('listen').onclick=()=>{stop();question();play(doc.questionAudio?'data:audio/wav;base64,'+doc.questionAudio:'/ask.wav')}
$('explain').onclick=()=>{stop();play(clip)}
function lock(on){document.querySelectorAll('button,input').forEach(el=>el.disabled=on)}
async function send(path,form){
  $('message').textContent='Checking with Sarvam…';lock(true)
  try{
    const res=await fetch(path,{method:'POST',body:form})
    const data=await res.json()
    if(!res.ok)throw Error(data.error)
    $('message').textContent=''
    return data
  }catch(e){$('message').textContent=e.message}finally{lock(false)}
}
async function check(input){
  stop();question()
  const form=new FormData()
  form.set('terms',JSON.stringify(doc.terms))
  form.set(typeof input==='string'?'answer':'file',input)
  const r=await send('/answer',form)
  if(r){result(r);$('message').textContent='Transcript · '+r.transcript;play(clip)}
}
$('type').onclick=()=>{stop();const a=prompt('Explain the monthly payment or total in Tamil or English. Your reply goes to Sarvam.');if(a?.trim())check(a)}
$('record').onclick=async()=>{
  if(rec?.state==='recording'){rec.stop();return}
  stop();question()
  let stream
  try{
    stream=await navigator.mediaDevices.getUserMedia({audio:true})
    rec=new MediaRecorder(stream)
    const parts=[]
    rec.ondataavailable=e=>parts.push(e.data)
    rec.onstop=()=>{
      clearTimeout(timer);stream.getTracks().forEach(t=>t.stop())
      lock(false);$('record').textContent='Record answer'
      check(new Blob(parts,{type:rec.mimeType}))
    }
    rec.start();lock(true);$('record').disabled=false;$('record').textContent='Stop and check'
    timer=setTimeout(()=>{if(rec.state==='recording')rec.stop()},25000)
  }catch{stream?.getTracks().forEach(t=>t.stop());$('message').textContent='Microphone unavailable. Try typing your answer.'}
}
$('file').onchange=async e=>{
  stop()
  const f=e.target.files[0];e.target.value=''
  if(!f||!confirm('Send this draft to Sarvam for OCR and processing? Use fictional documents for testing.'))return
  const form=new FormData();form.set('file',f)
  const next=await send('/upload',form)
  if(next){doc=next;$('name').textContent='Uploaded draft';$('clause').textContent='Payment terms · OCR excerpt';question()}
}
if(!live){['file','record','type'].forEach(id=>$(id).disabled=true);$('message').textContent='Sample mode. Set SARVAM_API_KEY for live replies.'}
else $('privacy').textContent='Live uploads and replies go to Sarvam · Demo uses a synthetic reply'
question()
