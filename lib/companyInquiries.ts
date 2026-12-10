import "server-only";
import {createAdminClient} from "@/lib/supabase/server";
import {sendEmail} from "@/lib/emailProvider";
import {companyServices} from "@/lib/companySite";

export function companyInquiryEnabled(){
 return process.env.VERCEL_ENV !== "preview" || process.env.COMPANY_INQUIRY_STAGING_ENABLED === "true";
}
export const inquiryStatuses = ["new","contacted","qualified","won","closed"] as const;
const escapeHtml = (s:string) => s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c] || c));

export async function deliverCompanyInquiry(id:string, kind:"owner"|"customer") {
 if(!companyInquiryEnabled())return;
 const db=createAdminClient();
 const state=kind==="owner"?"owner_email_status":"customer_email_status";
 const attempt=kind==="owner"?"owner_attempt_at":"customer_attempt_at";
 const now=new Date().toISOString();
 const cutoff=new Date(Date.now()-10*60*1000).toISOString();
 // Atomic claim: a concurrent worker cannot send the same notification.
 const {data:lead,error}=await db.from("company_inquiries")
   .update({[state]:"sending",[attempt]:now})
   .eq("id",id).or(state+".in.(pending,failed),and("+state+".eq.sending,"+attempt+".lt."+cutoff+")")
   .select("*").maybeSingle();
 if(error || !lead) return;
 try {
   const owner=process.env.SERAPHCORE_CONTACT_EMAIL || process.env.NEXT_PUBLIC_SERAPHCORE_CONTACT_EMAIL;
   if(!owner) throw new Error("Missing contact configuration");
   const service=companyServices.find(s=>s.slug===lead.service)?.title || "Not sure yet";
   const body=kind==="owner"
     ? ["Name: "+lead.name,"Business: "+lead.business,"Email: "+lead.email,"Service: "+service,"Budget: "+lead.budget,"Goals: "+lead.goals,...Object.entries(lead.campaign || {}).map(([k,v])=>k+": "+v)].join("\n")
     : "Thank you for contacting SeraphCore Technologies. We received your project inquiry and will review it. If you did not submit an inquiry, you can disregard this message.";
   await sendEmail({to:kind==="owner"?owner:lead.email,subject:kind==="owner"?"New SeraphCore project inquiry":"SeraphCore received your inquiry",text:body,html:"<pre>"+escapeHtml(body)+"</pre>",replyTo:kind==="owner"?lead.email:owner,idempotencyKey:"company-inquiry/"+id+"/"+kind});
   const {error:writeError}=await db.from("company_inquiries").update({[state]:"accepted"}).eq("id",id).eq(attempt,now);
   if(writeError) console.error("[company-inquiry] notification status write failed");
 } catch {
   await db.from("company_inquiries").update({[state]:"failed"}).eq("id",id).eq(attempt,now);
 }
}
