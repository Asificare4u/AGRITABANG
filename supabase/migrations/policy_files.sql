-- Supporting documents / pictures for association policies.
-- Run once in Supabase -> SQL Editor. Safe to run again.

-- 1. the list of files attached to a policy: [{ "path", "name", "type", "size" }]
alter table public.policies
  add column if not exists attachments jsonb not null default '[]'::jsonb;

-- 1b. the other information a policy can carry (all optional)
alter table public.policies
  add column if not exists effective_date date,
  add column if not exists location text,
  add column if not exists sort_order integer;

-- 2. a PRIVATE bucket: pictures and PDF / Word / Excel files, up to 10 MB each
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'policy-files', 'policy-files', false, 10485760,
  array[
    'image/jpeg', 'image/png', 'image/webp', 'application/pdf',
    'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  ]
)
on conflict (id) do update
  set file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- 3. who may do what
-- only the Association President can upload or delete (farmers can only view)
drop policy if exists "policyfiles_staff_insert" on storage.objects;
create policy "policyfiles_staff_insert" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'policy-files'
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'president')
  );

drop policy if exists "policyfiles_staff_delete" on storage.objects;
create policy "policyfiles_staff_delete" on storage.objects for delete to authenticated
  using (
    bucket_id = 'policy-files'
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'president')
  );

-- ADMIN / President can open every file; a farmer can open a file only if it is attached
-- to a policy that the farmer is allowed to see (the policies table's own rules apply here)
drop policy if exists "policyfiles_read" on storage.objects;
create policy "policyfiles_read" on storage.objects for select to authenticated
  using (
    bucket_id = 'policy-files'
    and (
      exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin', 'president'))
      or exists (
        select 1 from public.policies pol
        where pol.attachments @> jsonb_build_array(jsonb_build_object('path', storage.objects.name))
      )
    )
  );
