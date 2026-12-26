import test from 'node:test'
import assert from 'node:assert/strict'
import {compare,validateTerms} from '../review.mjs'
import sample from '../public/sample.json' with {type:'json'}
const t=sample.terms
test('monthly versus total',()=>{
 const terms=validateTerms(t.quote,t)
 assert.equal(terms.monthly,10000)
 const r=compare(terms,{amount:60000,basis:'monthly',months:6},'different')
 assert.equal(r.total,360000)
 assert.equal(r.state,'different')
 assert.equal(compare(t,{amount:60000,basis:'total',months:6},'consistent').state,'consistent')
})
test('no guess when ambiguous or models disagree',()=>{
 assert.equal(compare(t,{amount:60000,basis:'monthly'},'consistent').state,'unclear')
 assert.equal(compare(t,{},'different').state,'unclear')
 assert.throws(()=>validateTerms(t.quote,{...t,total:120000}))
})
