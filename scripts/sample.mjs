import {readFile,writeFile} from 'node:fs/promises'
import {parseFile,checkAnswer} from '../review.mjs'
import {voiceModel} from '../sarvam.mjs'
const file=async (name,type)=>new Blob([await readFile('public/'+name)],{type})
const {terms,question,questionAudio}=await parseFile(await file('settlement.png','image/png'))
console.log('Vision and 105B',terms)
const {audio,...result}=await checkAnswer(terms,await file('reply.wav','audio/wav'))
console.log('Saaras, Prism, 105B and '+voiceModel,result)
if(result.state!=='different'||result.monthly!==60000||result.months!==6||terms.monthly!==10000) throw Error('Unexpected sample result. Check the transcript.')
await writeFile('public/ask.wav',Buffer.from(questionAudio,'base64'))
await writeFile('public/clarify.wav',Buffer.from(audio,'base64'))
await writeFile('public/sample.json',JSON.stringify({terms,question,result,voiceModel},null,2)+'\n')
