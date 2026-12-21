create table if not exists public.surat (
    id uuid primary key default gen_random_uuid(),
    kode_tracking text not null unique,
    nomor_surat text not null,
    pengirim text not null,
    perihal text not null,
    nomor_surat_balasan text,
    file_balasan_url text,
    tanggal_masuk timestamptz not null default now()
);

create table if not exists public.log_disposisi (
    id uuid primary key default gen_random_uuid(),
    surat_id uuid not null references public.surat (id) on delete cascade,
    unit_tujuan text not null,
    status_publik text not null,
    catatan_internal text,
    waktu timestamptz not null default now()
);

alter table public.surat enable row level security;
alter table public.log_disposisi enable row level security;

grant usage on schema public to anon, authenticated;
revoke all on table public.surat, public.log_disposisi from anon, public;
grant select, insert, update, delete on table public.surat, public.log_disposisi to authenticated;

drop policy if exists "Authenticated users manage surat" on public.surat;
create policy "Authenticated users manage surat"
    on public.surat for all to authenticated
    using (true) with check (true);

drop policy if exists "Authenticated users manage log_disposisi" on public.log_disposisi;
create policy "Authenticated users manage log_disposisi"
    on public.log_disposisi for all to authenticated
    using (true) with check (true);

create or replace function public.add_initial_disposisi_log()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
    insert into public.log_disposisi (surat_id, unit_tujuan, status_publik, catatan_internal)
    values (
        new.id,
        'Loket Penerimaan',
        'Surat diterima di Loket Pelayanan',
        'Input awal petugas'
    );
    return new;
end;
$$;

drop trigger if exists surat_add_initial_log on public.surat;
create trigger surat_add_initial_log
    after insert on public.surat
    for each row execute function public.add_initial_disposisi_log();

create or replace function public.get_public_tracking(p_kode text)
returns table (
    kode_tracking text,
    nomor_surat text,
    pengirim text,
    perihal text,
    nomor_surat_balasan text,
    unit_tujuan text,
    status_publik text,
    waktu timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
    select
        s.kode_tracking,
        s.nomor_surat,
        s.pengirim,
        s.perihal,
        s.nomor_surat_balasan,
        l.unit_tujuan,
        l.status_publik,
        l.waktu
    from public.surat as s
    left join public.log_disposisi as l on l.surat_id = s.id
    where s.kode_tracking = p_kode
    order by l.waktu desc nulls last;
$$;

revoke all on function public.get_public_tracking(text) from public;
grant execute on function public.get_public_tracking(text) to anon, authenticated;
