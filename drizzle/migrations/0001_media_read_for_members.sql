create policy "media_select_members" on storage.objects for select to authenticated
  using (bucket_id = 'media');