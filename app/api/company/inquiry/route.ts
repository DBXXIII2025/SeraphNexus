import {NextResponse} from "next/server";
import {createAdminClient} from "@/lib/supabase/server";
import {deliverCompanyInquiry,companyInquiryEnabled} from "@/lib/companyInquiries";
import {after} from "next/server";
import {cleanCampaign} from "@/lib/campaignAttribution";
import {companyServices} from "@/lib/companySite";
const budgets=["Not decided","Under $500","$500–$1,500","$1,500–$5,000","$5,000+"];
const emailPattern=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export async function POST(req:Request){
 if(!companyInquiryEnabled())return NextResponse.json({error:"Inquiry submission is disabled in this preview."},{status:503});
 const origin=req.headers.get("origin");if(!origin||origin!==new URL(req.url).origin&&origin!=="https://seraphnexus.com")return NextResponse.json({error:"Invalid request origin."},{status:403});
 if(!req.headers.get("content-type")?.startsWith("application/json"))return NextResponse.json({error:"Invalid request format."},{status:415});
 try{
 const raw=await req.text();if(raw.length>10000)return NextResponse.json({error:"Inquiry is too long."},{status:413});
 let d;try{d=JSON.parse(raw);}catch{return NextResponse.json({error:"Invalid JSON."},{status:400});}if(!d||typeof d!=="object"||Array.isArray(d))return NextResponse.json({error:"Invalid inquiry."},{status:400});
 const field=(k:string,max:number)=>typeof d[k]==="string"&&d[k].trim().length<=max?d[k].trim():"";
 const name=field("name",120),business=field("business",160),email=field("email",254),service=field("service",80),budget=field("budget",80),goals=field("goals",3000);
 if(d.website)return NextResponse.json({error:"Invalid submission."},{status:400});
 const label=companyServices.find(x=>x.slug===service)?.title||(service==="unsure"?"Not sure yet":"");
 if(!name||!business||!emailPattern.test(email)||!label||!budgets.includes(budget)||!goals)return NextResponse.json({error:"Please check all required fields."},{status:400});
 const id=typeof d.requestId==="string" && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(d.requestId)?d.requestId:null;
 if(!id)return NextResponse.json({error:"Invalid request identifier."},{status:400});
 const db=createAdminClient();
 const {data:result,error}=await db.rpc("capture_company_inquiry",{p_id:id,p_name:name,p_business:business,p_email:email,p_service:service,p_budget:budget,p_goals:goals,p_campaign:cleanCampaign(d.campaign)});
 if(error) return NextResponse.json({error:"Inquiry storage is temporarily unavailable. Please retry."},{status:503});
 if(result==="conflict")return NextResponse.json({error:"This request identifier was used for a different inquiry. Please review and submit again."},{status:409});
 if(result==="limited") return NextResponse.json({error:"Too many inquiries. Please try again later."},{status:429});
 if(result!=="created"&&result!=="duplicate")return NextResponse.json({error:"Unable to save inquiry."},{status:503});
 if(result==="created") after(async()=>{await Promise.allSettled([deliverCompanyInquiry(id,"owner"),deliverCompanyInquiry(id,"customer")]);});
 return NextResponse.json({ok:true});
 }catch{ return NextResponse.json({error:"We could not send your inquiry. Please try again."},{status:502});}
}
