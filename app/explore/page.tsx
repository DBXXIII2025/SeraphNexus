import { nexusMetadata } from "@/lib/companySeo";
import { createClient } from "@/lib/supabase/server";
import {
  PUBLIC_EXPLORE_BUSINESSES_SELECT,
  PUBLIC_EXPLORE_BUSINESSES_SELECT_LEGACY,
} from "@/lib/publicBusinessQueries";
import { getPlatformSettings } from "@/lib/platformSettings";
import ExploreClient from "./ExploreClient";
import { isMissingServiceCategoryColumnError } from "@/lib/serviceCategories";

const categories:Record<string,string>={services:"Local services",rentals:"Rentals and stays",shops:"Shops and creators",food:"Food and restaurants"};
export async function generateMetadata({searchParams}:{searchParams:Promise<{category?:string}>}){
 const category=(await searchParams).category;
 const label=typeof category==="string"&&Object.prototype.hasOwnProperty.call(categories,category)?categories[category]:null;
 return nexusMetadata(label||"Explore businesses",label?"Discover "+label.toLowerCase()+" on the SeraphNexus marketplace.":"Browse published services, restaurants, rentals, shops and creators on SeraphNexus.",label?"/explore?category="+category:"/explore");
}

export default async function ExplorePage() {
  const supabase = await createClient();
  const settings = await getPlatformSettings();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  let businessQuery = await supabase
    .from("businesses")
    .select(PUBLIC_EXPLORE_BUSINESSES_SELECT)
    .eq("is_published", true)
    .order("name", { ascending: true });

  if (businessQuery.error && isMissingServiceCategoryColumnError(businessQuery.error)) {
    businessQuery = await supabase
      .from("businesses")
      .select(PUBLIC_EXPLORE_BUSINESSES_SELECT_LEGACY)
      .eq("is_published", true)
      .order("name", { ascending: true });
  }

  const { data: businesses } = businessQuery;

  return (
    <ExploreClient
      businesses={businesses || []}
      isLoggedIn={Boolean(user)}
      settings={settings}
    />
  );
}
