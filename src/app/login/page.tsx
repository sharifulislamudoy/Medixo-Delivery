"use client";
import {InstallCard} from "@/components/rider/InstallApp";
import {FormEvent,useEffect,useState} from "react";
import Link from "next/link";
import PasswordInput from "@/components/PasswordInput";
import PhoneInput from "@/components/PhoneInput";
export default function Login(){
  const [error,setError]=useState(""); const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState("");
  useEffect(()=>{
    const reason=new URLSearchParams(location.search).get("reason");
    if(reason==="other-device")
      setNotice("This account was signed in on another device, so it was signed out here. One account works on one device at a time.");
    else if(reason==="signed-out")
      setNotice("You have been signed out. If your password was changed, sign in with the new password.");
  },[]);
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault(); setBusy(true); setError("");
    const data=Object.fromEntries(new FormData(e.currentTarget));
    try{
      const res=await fetch("/api/auth/login",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(data)});
      if(!res.ok){const result=await res.json();throw new Error(result.message || result.error || "Sign-in failed")}
      location.replace("/");
    }catch(e){setError(e instanceof Error?e.message:"Unable to connect");setBusy(false)}
  }
  return <main className="relative grid min-h-screen place-items-center overflow-hidden bg-gradient-to-br from-[#156A98] to-[#0F9D8F] px-5">
    <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-white/10"/>
    <div className="pointer-events-none absolute -bottom-32 -right-20 h-96 w-96 rounded-full bg-white/10"/>
    <form onSubmit={submit} className="relative w-full max-w-sm rounded-3xl bg-white p-8 text-slate-900 shadow-2xl">
      <div className="mb-6 flex items-center gap-3">
        <img src="/Logo.png" alt="Medixo" className="h-12 w-auto"/>
        <span className="leading-tight">
          <span className="block bg-gradient-to-r from-[#156A98] to-[#0F9D8F] bg-clip-text text-2xl font-bold text-transparent">Medixo</span>
          <span className="block text-xs font-medium uppercase tracking-wider text-slate-400">Delivery partner</span>
        </span>
      </div>
      <h1 className="mb-1 text-xl font-bold">Sign in</h1>
      <p className="mb-6 text-sm text-slate-500">Today&apos;s deliveries, cash and earnings in one place.</p>
      <label className="mb-4 block text-sm font-medium text-slate-700">Phone number<div className="mt-1"><PhoneInput className="block w-full rounded-xl border border-slate-200 p-3 text-base outline-none focus:border-[#0F9D8F] focus:ring-2 focus:ring-[#0F9D8F]/30" name="phone" signIn autoComplete="username" required/></div></label>
      <label className="mb-5 block text-sm font-medium text-slate-700">Password<div className="mt-1"><PasswordInput className="block w-full rounded-xl border border-slate-200 p-3 text-base outline-none focus:border-[#0F9D8F] focus:ring-2 focus:ring-[#0F9D8F]/30" name="password" autoComplete="current-password" required/></div></label>
      {notice && !error && <p role="status" className="mb-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">{notice}</p>}
      {error && <p role="alert" className="mb-3 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <button disabled={busy} className="w-full rounded-xl bg-gradient-to-r from-[#156A98] to-[#0F9D8F] p-3.5 font-semibold text-white shadow-md disabled:opacity-60">{busy?"Signing in…":"Sign in"}</button>
      <Link className="mt-5 block text-center text-sm font-medium text-[#156A98]" href="/register/delivery-boy">Create a delivery account</Link>
      <InstallCard />
    </form>
  </main>
}
