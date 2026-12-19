import { concurrentReads } from '@/lib/publicDirectoryReads';

it('shares a public read only while pending and separates filters', async () => {
  const share=concurrentReads();
  let resolve!: (value:string)=>void;
  const read=jest.fn(()=>new Promise<string>(done=>{resolve=done;}));
  const first=share('Kandy',read);
  const second=share('Kandy',read);
  expect(read).toHaveBeenCalledTimes(1);
  expect(await share('Jaffna',async()=>'other')).toBe('other');
  resolve('published');
  expect(await Promise.all([first,second])).toEqual(['published','published']);
  expect(await share('Kandy',async()=>'hidden')).toBe('hidden');
});

it('discards failed reads so retries can recover',async()=>{
  const share=concurrentReads();
  await expect(share('a',async()=>{throw Error('temporary');})).rejects.toThrow('temporary');
  expect(await share('a',async()=>true)).toBe(true);
});
