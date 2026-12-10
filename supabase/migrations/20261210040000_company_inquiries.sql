
-- Corporate leads are isolated from all marketplace tenants.
create table public.company_inquiries (
 id uuid primary key,
 created_at timestamptz not null default now(),
 name text not null, business text not null, email text not null,
 service text not null, budget text not null, goals text not null,
 campaign jsonb not null default '{}'::jsonb,
 status text not null default 'new' check (status in ('new','contacted','qualified','won','closed')),
 owner_email_status text not null default 'pending' check (owner_email_status in ('pending','sending','accepted','failed')),
 customer_email_status text not null default 'pending' check (customer_email_status in ('pending','sending','accepted','failed')),
 owner_attempt_at timestamptz, customer_attempt_at timestamptz
);
alter table public.company_inquiries enable row level security;
revoke all on public.company_inquiries from public, anon, authenticated;
grant select, insert, update, delete on public.company_inquiries to service_role;
create index company_inquiries_created_idx on public.company_inquiries(created_at desc);
create index company_inquiries_email_created_idx on public.company_inquiries(lower(email),created_at desc);

-- Serialize admission so concurrent requests cannot bypass the limits.
create function public.capture_company_inquiry(p_id uuid,p_name text,p_business text,p_email text,p_service text,p_budget text,p_goals text,p_campaign jsonb)
returns text language plpgsql security invoker set search_path = '' as $$
begin
 perform pg_catalog.pg_advisory_xact_lock(81260129);
 if exists(select 1 from public.company_inquiries where id=p_id) then
   if exists(select 1 from public.company_inquiries where id=p_id and name=p_name and business=p_business and email=lower(p_email) and service=p_service and budget=p_budget and goals=p_goals and campaign=p_campaign) then
     return 'duplicate';
   end if;
   return 'conflict';
 end if;
 if (select count(*) from public.company_inquiries where created_at > now()-interval '1 hour') >= 100
 or (select count(*) from public.company_inquiries where lower(email)=lower(p_email) and created_at > now()-interval '1 hour') >= 3 then
   return 'limited';
 end if;
 insert into public.company_inquiries(id,name,business,email,service,budget,goals,campaign)
 values(p_id,p_name,p_business,lower(p_email),p_service,p_budget,p_goals,p_campaign);
 return 'created';
end;
$$;
revoke all on function public.capture_company_inquiry(uuid,text,text,text,text,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.capture_company_inquiry(uuid,text,text,text,text,text,text,jsonb) to service_role;
