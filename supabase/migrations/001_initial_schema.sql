create table brand_context (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade unique,
  content_md text not null,
  updated_at timestamptz default now()
);

create table posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  status text not null check (status in ('rascunho','aguardando_aprovacao','aprovado','publicado','bloqueado')),
  briefing_input jsonb,
  entendimento text,
  copy_output jsonb,
  estrategia_visual jsonb,
  imagem_url text,
  user_feedback text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table post_iterations (
  id uuid primary key default gen_random_uuid(),
  post_id uuid references posts(id) on delete cascade,
  iteration_number int not null,
  copy_output jsonb,
  feedback text,
  created_at timestamptz default now()
);

-- RLS
alter table brand_context enable row level security;
alter table posts enable row level security;
alter table post_iterations enable row level security;

create policy "users own brand" on brand_context for all using (auth.uid() = user_id);
create policy "users own posts" on posts for all using (auth.uid() = user_id);
create policy "users own iterations" on post_iterations for all using (
  exists (select 1 from posts where posts.id = post_id and posts.user_id = auth.uid())
);

-- Storage bucket para imagens geradas (rodar via dashboard ou CLI)
-- insert into storage.buckets (id, name, public) values ('post-images', 'post-images', true);
