/* eslint-disable @typescript-eslint/no-require-imports */
const {test}=require('node:test'),assert=require('node:assert/strict');
const {conflicts}=require('./check-app-route-conflicts.cjs');
test('detects conflicting slug and token siblings before deployment',()=>{assert.equal(conflicts(['collections/[slug]','collections/[token]']).length,1);assert.equal(conflicts(['(public)/collections/[slug]','collections/[token]/details']).length,1);});
test('allows shared segment names and unrelated routes',()=>{assert.deepEqual(conflicts(['collections/[slug]','collections/[slug]/details','makers/[handle]/items/[slug]','guides/[slug]']),[]);});
