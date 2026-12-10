"use client";
import {useEffect} from "react";
import {usePathname,useSearchParams} from "next/navigation";
import {track} from "@vercel/analytics";
import {isCompanyPath,companyServices} from "@/lib/companySite";
import {campaignKeys,cleanCampaign} from "@/lib/campaignAttribution";
export const CAMPAIGN_STORAGE_KEY="seraphcore_campaign";
export default function CampaignCapture(){
 const path=usePathname();
 const search=useSearchParams().toString();
 useEffect(()=>{
  if(!isCompanyPath(path))return;
  const query=new URLSearchParams(search);
  const campaign=cleanCampaign(Object.fromEntries(campaignKeys.map(k=>[k,query.get(k)])));
  if(Object.keys(campaign).length){try{sessionStorage.setItem(CAMPAIGN_STORAGE_KEY,JSON.stringify(campaign));}catch{/* Storage may be disabled. */}}
 },[path,search]);
 useEffect(()=>{
  if(!isCompanyPath(path))return;
  const click=(event:MouseEvent)=>{
   const element=event.target instanceof Element?event.target.closest("a"):null;
   if(!element)return;
   const url=new URL(element.href,window.location.origin);
   if(url.origin!==window.location.origin||url.pathname!=="/contact")return;
   const service=url.searchParams.get("service");
   try{track("company_cta_clicked",{page:path,service:companyServices.some(s=>s.slug===service)?service!:"unspecified"});}catch{}
  };
  document.addEventListener("click",click);
  return()=>document.removeEventListener("click",click);
 },[path]);
 return null;
}
