import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {key} from './sarvam.mjs'
import {parseFile,checkAnswer,validateTerms} from './review.mjs'
const types={html:'text/html; charset=utf-8',js:'text/javascript',wav:'audio/wav',png:'image/png',json:'application/json'}
export const server=createServer(async(req,res)=>{
  const json=x=>{res.setHeader('Content-Type',types.json);res.end(JSON.stringify(x))}
  res.setHeader('Cache-Control','no-store')
  try{
    if(!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host))throw Error()
    if(req.url==='/status')return json({live:!!key})
    if(req.method==='GET'){
      const name=req.url==='/'?'index.html':req.url.slice(1)
      if(!/^[a-z]+\.(html|js|wav|png|json)$/.test(name))throw Error()
      const body=await readFile(new URL('./public/'+name,import.meta.url))
      res.setHeader('Content-Type',types[name.split('.')[1]])
      return res.end(body)
    }
    if(!key||req.method!=='POST'||req.headers.origin!=='http://'+req.headers.host) throw Error()
    const chunks=[];let size=0
    for await(const c of req){size+=c.length;if(size>8e6)throw Error();chunks.push(c)}
    const form=await new Response(Buffer.concat(chunks),{headers:{'Content-Type':req.headers['content-type']}}).formData()
    const file=form.get('file')
    if(req.url==='/upload'&&['image/png','image/jpeg','application/pdf'].includes(file.type))return json(await parseFile(file))
    if(req.url==='/answer'){
      const terms=JSON.parse(form.get('terms'))
      return json(await checkAnswer(validateTerms(terms.quote,terms),file||form.get('answer')))
    }
    throw Error()
  }catch{res.statusCode=400;json({error:'Could not verify the input. Check the file, voice reply or Sarvam connection and try again.'})}
})
if(process.argv[1]?.endsWith('/server.mjs'))server.listen(4173,'127.0.0.1',()=>console.log('http://127.0.0.1:4173'))
