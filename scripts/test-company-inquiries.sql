-- Run ONLY on an isolated staging database after applying the migration.
-- Transaction rolls back all generated fixture rows. No email side effects.
begin;
do $$
declare id uuid:=gen_random_uuid(); addr text:=id::text||'@example.invalid'; outcome text;
begin
 if has_table_privilege('anon','public.company_inquiries','SELECT') or has_table_privilege('authenticated','public.company_inquiries','SELECT') then raise exception 'Unexpected direct access'; end if;
 if has_function_privilege('anon','public.capture_company_inquiry(uuid,text,text,text,text,text,text,jsonb)','EXECUTE') or has_function_privilege('authenticated','public.capture_company_inquiry(uuid,text,text,text,text,text,text,jsonb)','EXECUTE') then raise exception 'Unexpected RPC access'; end if;
 outcome:=public.capture_company_inquiry(id,'Test','Test',addr,'unsure','Not decided','Fixture','{}');
 if outcome<>'created' then raise exception 'Expected created: %',outcome; end if;
 outcome:=public.capture_company_inquiry(id,'Test','Test',addr,'unsure','Not decided','Fixture','{}');
 if outcome<>'duplicate' then raise exception 'Expected duplicate: %',outcome; end if;
 outcome:=public.capture_company_inquiry(id,'Test','Test',addr,'unsure','Not decided','Changed','{}');
 if outcome<>'conflict' then raise exception 'Expected conflict: %',outcome; end if;
 for i in 1..2 loop
  outcome:=public.capture_company_inquiry(gen_random_uuid(),'Test','Test',addr,'unsure','Not decided','Fixture','{}');
  if outcome<>'created' then raise exception 'Expected created: %',outcome; end if;
 end loop;
 outcome:=public.capture_company_inquiry(gen_random_uuid(),'Test','Test',addr,'unsure','Not decided','Fixture','{}');
 if outcome<>'limited' then raise exception 'Expected limited: %',outcome; end if;
end $$;
rollback;
