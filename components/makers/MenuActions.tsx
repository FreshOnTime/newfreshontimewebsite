'use client';
import {useState} from 'react';
export default function MenuActions(){
 const [status,setStatus]=useState('');
 async function copy(){try{await navigator.clipboard.writeText(window.location.href);setStatus('Menu link copied.');}catch{setStatus('Copy the menu address from your browser.');}}
 return <div className="flex flex-wrap items-center gap-3 print:hidden"><button type="button" onClick={()=>void copy()} className="min-h-11 rounded-full border border-[#a9db76] px-4 text-[#a9db76]">Copy menu link</button><button type="button" onClick={()=>window.print()} className="min-h-11 rounded-full border border-[#a9db76] px-4 text-[#a9db76]">Print menu</button><span role="status" className="text-sm">{status}</span></div>;
}
