create table if not exists public.site_config (
  id integer primary key default 1 check (id = 1),
  zalo_phone text not null,
  hotline_display text not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.boxes (
  id text primary key,
  name text not null,
  tier text not null check (tier in ('staff', 'partner', 'vip')),
  tier_label text not null,
  price text not null,
  vat text not null,
  discount text not null,
  dim text not null,
  img text not null,
  summary text not null,
  story text not null,
  items jsonb not null default '[]'::jsonb,
  tiers jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_updated_at on public.site_config;
create trigger set_updated_at
  before update on public.site_config
  for each row execute function public.set_updated_at();

drop trigger if exists set_updated_at on public.boxes;
create trigger set_updated_at
  before update on public.boxes
  for each row execute function public.set_updated_at();

alter table public.site_config enable row level security;
alter table public.boxes enable row level security;

drop policy if exists site_config_read on public.site_config;
create policy site_config_read on public.site_config
  for select to anon, authenticated using (true);

drop policy if exists site_config_insert on public.site_config;
create policy site_config_insert on public.site_config
  for insert to authenticated with check (true);

drop policy if exists site_config_update on public.site_config;
create policy site_config_update on public.site_config
  for update to authenticated using (true) with check (true);

drop policy if exists boxes_anon_read_active on public.boxes;
create policy boxes_anon_read_active on public.boxes
  for select to anon using (is_active = true);

drop policy if exists boxes_authenticated_read on public.boxes;
create policy boxes_authenticated_read on public.boxes
  for select to authenticated using (true);

drop policy if exists boxes_insert on public.boxes;
create policy boxes_insert on public.boxes
  for insert to authenticated with check (true);

drop policy if exists boxes_update on public.boxes;
create policy boxes_update on public.boxes
  for update to authenticated using (true) with check (true);

drop policy if exists boxes_delete on public.boxes;
create policy boxes_delete on public.boxes
  for delete to authenticated using (true);

insert into storage.buckets (id, name, public)
values ('box-images', 'box-images', true)
on conflict (id) do nothing;

drop policy if exists box_images_read on storage.objects;
create policy box_images_read on storage.objects
  for select to public using (bucket_id = 'box-images');

drop policy if exists box_images_insert on storage.objects;
create policy box_images_insert on storage.objects
  for insert to authenticated with check (bucket_id = 'box-images');

drop policy if exists box_images_update on storage.objects;
create policy box_images_update on storage.objects
  for update to authenticated
  using (bucket_id = 'box-images') with check (bucket_id = 'box-images');

drop policy if exists box_images_delete on storage.objects;
create policy box_images_delete on storage.objects
  for delete to authenticated using (bucket_id = 'box-images');
