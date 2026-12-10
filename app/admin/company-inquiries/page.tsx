import type {Metadata} from "next";
import {revalidatePath} from "next/cache";
import {requirePlatformAdminPage} from "@/lib/platformAdmin";
import {createAdminClient} from "@/lib/supabase/server";
import {deliverCompanyInquiry,inquiryStatuses,companyInquiryEnabled} from "@/lib/companyInquiries";
export const metadata:Metadata={title:"Company inquiries",robots:{index:false,follow:false}};
export const dynamic="force-dynamic";
async function updateStatus(form:FormData){
 "use server";
 await requirePlatformAdminPage();
 if(!companyInquiryEnabled())return;
 const id=String(form.get("id")||"");
 const status=String(form.get("status")||"");
 if(!inquiryStatuses.some(s=>s===status))return;
 const {error}=await createAdminClient().from("company_inquiries").update({status}).eq("id",id);
 if(error)throw new Error("Unable to update inquiry.");
 revalidatePath("/admin/company-inquiries");
}
async function retry(form:FormData){
 "use server";
 await requirePlatformAdminPage();
 if(!companyInquiryEnabled())return;
 const id=String(form.get("id")||"");
 const kind=form.get("kind");
 if(kind!=="owner"&&kind!=="customer")return;
 await deliverCompanyInquiry(id,kind);
 revalidatePath("/admin/company-inquiries");
}
export default async function CompanyInquiries({searchParams}:{searchParams:Promise<{page?:string}>}){
 await requirePlatformAdminPage();
 if(!companyInquiryEnabled())return <p className="p-6">Company inquiries are disabled in this preview.</p>;
 const page=Math.max(1,Math.min(10000,Math.floor(Number((await searchParams).page)||1)));
 const {data,error,count}=await createAdminClient().from("company_inquiries").select("*",{count:"exact"}).order("created_at",{ascending:false}).range((page-1)*25,page*25-1);
 return <section className="mx-auto max-w-6xl space-y-6 p-4 sm:p-8"><header><h1 className="text-3xl font-semibold">SeraphCore inquiries</h1><p className="mt-2 text-[var(--text-soft)]">Corporate leads, separate from marketplace tenants. Email accepted means accepted by the provider, not confirmed delivered.</p></header>
 {error?<p role="alert">Inquiry storage is unavailable. Confirm the migration and database permissions.</p>:<><p>{count||0} total inquiries</p>{!data?.length?<p>No inquiries on this page.</p>:data.map(lead=><article key={lead.id} className="space-y-4 rounded-2xl border border-[var(--border-soft)] bg-[var(--surface)] p-5"><div className="flex flex-wrap justify-between gap-3"><div><h2 className="text-xl font-semibold">{lead.business}</h2><p>{lead.name} · <a className="underline" href={"mailto:"+encodeURIComponent(lead.email)}>{lead.email}</a></p></div><p>{new Date(lead.created_at).toLocaleString("en-US",{timeZone:"America/Chicago"})} CT</p></div><p>{lead.service} · {lead.budget}</p><p className="whitespace-pre-wrap break-words">{lead.goals}</p><p className="break-words text-sm">Campaign: {Object.entries(lead.campaign||{}).map(([k,v])=>k+": "+v).join(" · ")||"Direct / unknown"}</p><form action={updateStatus} className="flex flex-wrap gap-2"><input type="hidden" name="id" value={lead.id}/><label>Status <select className="rounded border bg-[var(--surface)] p-2" name="status" defaultValue={lead.status}>{inquiryStatuses.map(s=><option key={s}>{s}</option>)}</select></label><button className="btn-primary px-4 py-2">Save</button></form><div className="flex flex-wrap gap-3">{(["owner","customer"] as const).map(kind=><form key={kind} action={retry} className="flex items-center gap-2"><input type="hidden" name="id" value={lead.id}/><input type="hidden" name="kind" value={kind}/><span>{kind}: {lead[kind+"_email_status"]}</span>{lead[kind+"_email_status"]!=="accepted"&&<button className="btn-secondary px-3 py-2">Retry</button>}</form>)}</div></article>)}<nav className="flex gap-4" aria-label="Inquiry pages">{page>1&&<a href={"?page="+(page-1)}>Previous</a>}{(count||0)>page*25&&<a href={"?page="+(page+1)}>Next</a>}</nav></>}
 </section>;
}
