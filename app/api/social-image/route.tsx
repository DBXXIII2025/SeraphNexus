import {ImageResponse} from "next/og";
import {companyServices} from "@/lib/companySite";
import {createAdminClient} from "@/lib/supabase/server";
export const runtime="nodejs";
export async function GET(req:Request){
 const params=new URL(req.url).searchParams;
 const service=companyServices.find(s=>s.slug===params.get("service"));
 const slug=params.get("business");
 let brand="SERAPHCORE TECHNOLOGIES",headline="Technology built around your business.",sub="AI engineering · Software · Web development · Digital growth";
 if(params.get("brand")==="nexus"||slug){brand="SERAPHNEXUS";headline="Discover great businesses.";sub="Bookings · Shops · Rentals · Business workspace";}
 if(service&&!slug){headline=service.title;sub="Engineering solutions for your business";}
 if(slug&&/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,119}$/.test(slug)){
  try{const {data}=await createAdminClient().from("businesses").select("name").eq("slug",slug).eq("is_published",true).maybeSingle();if(data?.name){headline=String(data.name).slice(0,80);sub="Discover this business on SeraphNexus";}}catch{/* branded fallback */}
 }
 return new ImageResponse(<div style={{width:"100%",height:"100%",display:"flex",flexDirection:"column",justifyContent:"space-between",background:"linear-gradient(125deg,#0c0a12,#25143c)",color:"#f5f1fa",padding:66,border:"2px solid #403052"}}><div style={{display:"flex",flexDirection:"column",gap:10}}><div style={{fontSize:28,letterSpacing:6,color:"#d1b47a"}}>{brand}</div><div style={{display:"flex",width:92,height:5,background:"#c5a4ff"}}/></div><div style={{display:"flex",flexDirection:"column",gap:24}}><div style={{fontSize:headline.length>55?52:76,fontWeight:700,lineHeight:1.1,letterSpacing:-3}}>{headline}</div><div style={{fontSize:30,color:"#c5a4ff"}}>{sub}</div></div><div style={{display:"flex",justifyContent:"space-between",fontSize:23,color:"#c1b8cd"}}><span>Rio Grande Valley · Nationwide</span><span>seraphnexus.com</span></div></div>,{width:1200,height:630,headers:{"Cache-Control":slug?"no-store":"public, max-age=3600, s-maxage=3600"}});
}
