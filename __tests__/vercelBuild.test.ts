const {runVercelBuild}=jest.requireActual('../scripts/vercel-build.cjs');
beforeEach(()=>jest.spyOn(console,'error').mockImplementation(()=>{}));
afterEach(()=>jest.restoreAllMocks());
it('checks schema compatibility before production builds',()=>{
 const run=jest.fn().mockReturnValue({status:0});
 expect(runVercelBuild({VERCEL_ENV:'production'},run)).toBe(0);
 expect(run.mock.calls.map(c=>c[1])).toEqual([['run','check:production','--','--schema-only'],['run','build']]);
});
it('blocks production build on schema drift',()=>{
 const run=jest.fn().mockReturnValue({status:1});
 expect(runVercelBuild({VERCEL_ENV:'production'},run)).toBe(1);
 expect(run).toHaveBeenCalledTimes(1);
});
it.each(['preview','development',undefined])('does not mutate or gate shared preview database (%s)',env=>{
 const run=jest.fn().mockReturnValue({status:0});
 expect(runVercelBuild({VERCEL_ENV:env},run)).toBe(0);
 expect(run.mock.calls.map(c=>c[1])).toEqual([['run','build']]);
});
