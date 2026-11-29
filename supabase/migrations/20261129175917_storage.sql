-- Milestone 4 · 7/…: storage buckets and policies (docs/database.md §5 storage, PROJECT_PLAN §7.4).
--
-- business-images     public read (public URLs, no listing); admins (aal2) write.
-- submission-uploads  private; admins (aal2) read via signed URLs; nobody writes through the API —
--                     the server uploads with the secret key after validation (ADR-004, ADR-005).
-- Both: 2 MB per file, JPEG/PNG/WebP only (no SVG). Object names are random, never user-supplied.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('business-images', 'business-images', true, 2097152, array['image/jpeg', 'image/png', 'image/webp']),
  ('submission-uploads', 'submission-uploads', false, 2097152, array['image/jpeg', 'image/png', 'image/webp']);

-- No SELECT policy on business-images: files are served through public URLs, and without a
-- policy the bucket cannot be listed through the API.
create policy business_images_admin_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'business-images' and (select public.is_admin()));

create policy business_images_admin_update on storage.objects
  for update to authenticated
  using (bucket_id = 'business-images' and (select public.is_admin()))
  with check (bucket_id = 'business-images' and (select public.is_admin()));

create policy business_images_admin_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'business-images' and (select public.is_admin()));

create policy submission_uploads_admin_read on storage.objects
  for select to authenticated
  using (bucket_id = 'submission-uploads' and (select public.is_admin()));
