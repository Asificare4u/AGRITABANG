-- ============================================================================
-- MIGRATION — Policy notifications for farmers.
--
-- When the Association President publishes a NEW policy, every farmer who can
-- see that policy gets a bell notification. Clicking it opens the farmer's
-- Association Policies page (category = 'policy' in notificationPath()).
--
--   Global policy (association_id is null) -> all farmers
--   Association policy                     -> farmers of that association
--
-- Editing or deleting a policy does not create a notification.
-- Safe to run more than once. Nothing is deleted. Run in the Supabase SQL Editor.
-- ============================================================================

create or replace function public.notify_on_new_policy() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  who text;
  safe_title text;
  msg text;
begin
  who := case
    when new.created_by is not null then coalesce(
      (select case p.role::text
                when 'president' then 'Association President'
                when 'admin' then 'Admin'
                else 'The association president' end
         from public.profiles p where p.id = new.created_by),
      'The association president')
    else 'The association president' end;

  -- bell messages are rendered as HTML, so escape the policy title
  safe_title := replace(replace(replace(coalesce(new.title, ''), '&', '&amp;'), '<', '&lt;'), '>', '&gt;');
  msg := '<b>' || who || '</b> posted a new policy: ' || safe_title;

  insert into public.notifications (recipient_id, icon, message, category)
  select f.id, coalesce(new.icon, 'fa-scroll'), msg, 'policy'
  from public.farmers f
  where f.id is distinct from new.created_by
    and (new.association_id is null or f.association_id = new.association_id);

  return new;
end;
$$;

drop trigger if exists policies_notify_farmers on public.policies;
create trigger policies_notify_farmers
after insert on public.policies
for each row execute function public.notify_on_new_policy();

-- live bell: make sure the app receives the new rows instantly (ignored if already enabled)
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notifications'
     ) then
    alter publication supabase_realtime add table public.notifications;
  end if;
end $$;
