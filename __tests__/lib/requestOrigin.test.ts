import {requestOriginAllowed} from '@/lib/requestOrigin';
describe('mutation origin checks',()=>{
 const host='www.freshpick.lk',front='https://freshpick.lk/';
 it('accepts matching deployment origins and normalizes configured trailing slash',()=>{
  expect(requestOriginAllowed('https://www.freshpick.lk',null,host,front)).toBe(true);
  expect(requestOriginAllowed('https://freshpick.lk',null,host,front)).toBe(true);
 });
 it('rejects foreign or opaque explicit origins even with a same-site referer',()=>{
  expect(requestOriginAllowed('https://evil.example','https://www.freshpick.lk/admin',host,front)).toBe(false);
  expect(requestOriginAllowed('null','https://www.freshpick.lk/admin',host,front)).toBe(false);
 });
 it('requires a trustworthy fallback when origin is absent',()=>{
  expect(requestOriginAllowed(null,'https://www.freshpick.lk/admin',host,front)).toBe(true);
  expect(requestOriginAllowed(null,'https://www.freshpick.lk.evil.example/',host,front)).toBe(false);
  expect(requestOriginAllowed(null,null,host,front)).toBe(false);
 });
});
