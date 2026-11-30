-- Proof pictures for assistance applications.
-- Run once in Supabase -> SQL Editor. Safe to run again.

-- 1. where the picture paths are saved (up to 3 per application)
alter table public.assistance_records
  add column if not exists proof_paths text[] not null default '{}';

-- 2. a PRIVATE storage bucket (pictures of IDs / farms are personal data)
insert into storage.buckets (id, name, public)
values ('assistance-proofs', 'assistance-proofs', false)
on conflict (id) do nothing;

-- 3. who may do what
drop policy if exists "proofs_farmer_insert" on storage.objects;
create policy "proofs_farmer_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'assistance-proofs' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "proofs_farmer_select" on storage.objects;
create policy "proofs_farmer_select" on storage.objects for select to authenticated
  using (bucket_id = 'assistance-proofs' and (storage.foldername(name))[1] = auth.uid()::text);

-- a farmer can only delete a picture that is NOT attached to an application yet
-- (used to clean up when an upload fails halfway); submitted proof cannot be removed
drop policy if exists "proofs_farmer_delete" on storage.objects;
create policy "proofs_farmer_delete" on storage.objects for delete to authenticated
  using (
    bucket_id = 'assistance-proofs'
    and (storage.foldername(name))[1] = auth.uid()::text
    and not exists (select 1 from public.assistance_records r where storage.objects.name = any (r.proof_paths))
  );

-- ADMIN and Association President can view every proof picture
drop policy if exists "proofs_staff_select" on storage.objects;
create policy "proofs_staff_select" on storage.objects for select to authenticated
  using (
    bucket_id = 'assistance-proofs'
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin', 'president'))
  );
