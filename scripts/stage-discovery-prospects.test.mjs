import {test} from 'node:test';
import assert from 'node:assert/strict';
import {prepareCandidates} from './stage-discovery-prospects.mjs';
const sample={name:'Example Bakery',category:'Bakery',area:'Colombo',sourceUrl:'https://www.example.com/business/bakery?utm_source=example',website:'https://www.example.com/bakery',sourceKind:'owner_submission',authorizationReference:'Synthetic fixture only',retrievedAt:'2026-11-29T00:00:00Z'};
test('creates only pending, private candidates with provenance',()=>{
 const {accepted,rejected}=prepareCandidates([sample]);
 assert.equal(rejected.length,0);assert.equal(accepted.length,1);
 assert.equal(accepted[0].reviewStatus,'pending');assert.equal(accepted[0].permissionStatus,'not_assessed');assert.equal(accepted[0].reviewedAt,null);
 assert.equal(accepted[0].sourceUrl,'https://www.example.com/business/bakery');
 assert.match(accepted[0].reviewNotes,/Synthetic fixture/);
 assert.equal(prepareCandidates([sample]).accepted[0].id,accepted[0].id);
});
test('flags repeated names and URLs without overwriting',()=>{
 const result=prepareCandidates([sample,{...sample,name:'example bakery',sourceUrl:'https://another.example.com/bakery'}]);
 assert.equal(result.accepted.length,1);assert.equal(result.duplicates.length,1);
 assert.equal(prepareCandidates([sample],[{name:'Example Bakery',makerTown:'Colombo'}]).duplicates.length,1);
 assert.equal(prepareCandidates([sample],[{sourceUrl:'https://example.com/business/bakery/'}]).duplicates.length,1);
});
test('rejects private data fields, forged approval, credential URLs and missing provenance',()=>{
 for(const raw of [{...sample,email:'test@example.com'},{...sample,reviewStatus:'approved'},{...sample,sourceUrl:'https://example.com/?access_token=secret'},{...sample,authorizationReference:''},{...sample,instagram:'https://example.com/not-instagram'}])assert.equal(prepareCandidates([raw]).rejected.length,1);
});
