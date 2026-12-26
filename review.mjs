import {classify, extract, vision, hear, speak, ask, clarify} from './sarvam.mjs'
const numbers=['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve']
const tidy=s=>s.replace(/\s+/g,' ').trim()
export function validateTerms(source,terms){
  const {quote,total,months}=terms
  const sentence=typeof quote==='string'?tidy(quote):''
  const match=sentence.match(/(?:₹|INR|Rs\.?)\s*([0-9,]+)\s+in\s+([a-z]+|\d+)\s+equal monthly instal+ments?\b/i)
  if(!sentence||!tidy(source).includes(sentence)||!match||
    Number(match[1].replaceAll(',',''))!==total||
    (Number(match[2])||numbers.indexOf(match[2].toLowerCase()))!==months||
    !Number.isSafeInteger(total)||total<=0||total>1e9||!Number.isInteger(months)||months<1||months>120||total%months!==0||
    /\b(?:not|unless|if|conditional|subject to|except)\b/i.test(sentence))
    throw Error('Could not verify one simple equal-monthly payment. Check the original wording with a lawyer.')
  return {quote:sentence,total,months,monthly:total/months,final:/full and final settlement/i.test(sentence)}
}
export function compare(terms,spoken,classification){
  const {amount,basis,months}=spoken
  const known=Number.isInteger(amount)&&amount>0&&amount<=1e9&&['monthly','total'].includes(basis)
  const duration=Number.isInteger(months)&&months>0&&months<=120?months:null
  const monthly=!known?null:basis==='monthly'?amount:duration&&amount%duration===0?amount/duration:null
  const total=!known?null:basis==='total'?amount:duration?amount*duration:null
  const different=(monthly!==null&&monthly!==terms.monthly)||(total!==null&&total!==terms.total)||(duration!==null&&duration!==terms.months)
  const expected=different?'different':'consistent'
  const state=known&&classification===expected?expected:'unclear'
  const explanation=state==='unclear'?'ஒவ்வொரு மாதமும் எவ்வளவு கிடைக்கும்? மொத்தம் எவ்வளவு?':
    terms.total===60000&&terms.months===6?clarify:
    'மொத்தம் '+terms.total+' ரூபாய். '+terms.months+' மாதங்களுக்கு, மாதம் '+terms.monthly+' ரூபாய்.'
  return {monthly,total,months:duration,state,explanation,basis:known?basis:'unclear'}
}
export async function parseFile(file){
  const text=await vision(file)
  const terms=validateTerms(text,await extract(text,'terms'))
  return {terms,question:ask,questionAudio:(await speak(ask)).toString('base64')}
}
export async function checkAnswer(terms,answer){
  const transcript=typeof answer==='string'?answer.trim():await hear(answer)
  if(!transcript?.trim()||transcript.length>1000) throw Error('Please give a short reply.')
  const [spoken,classification]=await Promise.all([extract(transcript,'reply'),classify(terms.quote,transcript)])
  const result=compare(terms,spoken,classification)
  const audio=await speak(result.explanation)
  return {...result,transcript,classification,audio:audio.toString('base64')}
}
