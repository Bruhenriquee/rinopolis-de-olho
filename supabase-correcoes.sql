-- Rinópolis de Olho: correções de segurança do banco.
-- Rode POR ÚLTIMO, depois de todos os outros arquivos .sql, no SQL Editor do Supabase (cole tudo e clique em Run).
-- Pode rodar de novo sem problema. Aqui está a versão FINAL de cada função que ele mexe:
-- se você rodar de novo algum arquivo antigo (supabase.sql, supabase-painel.sql...), rode este de novo logo depois.
--
-- O que muda, em resumo:
--  1. foto só entra se for JPEG de verdade (nada de código escondido no lugar da foto)
--  2. ninguém troca a foto "depois" que outra pessoa mandou; limite de 6 fotos por hora por aparelho
--  3. rua e "perto de" só aceitam nomes do mapa da cidade (tabela lugares); o resto fica em branco
--  4. limites por conexão de internet, limite da cidade toda (40 placas por hora) e aparelho novo (menos de 24h)
--     não fecha placa dos outros nem tira frase do ar sozinho
--  5. "ainda está aqui" agora pede o código do aparelho, uma vez por dia por placa
--  6. o código do aparelho (autor) deixa de ser público
--  7. limpeza automática só roda pelo agendamento ou pela equipe; guarda de pedidos e limites
--  8. pedido de aviso no celular com limites e conferência das chaves
--  9. a função "avisar" só aceita chamada com a senha guardada no Vault
-- 10. placa reaberta volta a avisar quando for consertada de novo

-- ============================================================
-- Tabelas novas
-- ============================================================

-- nomes que podem aparecer em "rua" e "perto de": as ruas e os lugares do ruas.js, mais "Área rural"
create table if not exists public.lugares (
  nome text primary key
);
alter table public.lugares enable row level security;
revoke all on public.lugares from public, anon, authenticated;

-- contador de limites. "chave" é sempre embaralhada (sha256): da conexão de internet (IP + sal) ou do aparelho.
-- Nunca guarda o IP de verdade. Sai sozinho depois de 2 dias (limpar_antigos).
create table if not exists public.limites (
  chave text not null,
  acao text not null,
  quando timestamptz not null default now()
);
create index if not exists limites_chave_acao_quando on public.limites (chave, acao, quando);
alter table public.limites enable row level security;
revoke all on public.limites from public, anon, authenticated;

-- quando cada aparelho apareceu pela primeira vez. Aparelho com menos de 24h não fecha placa dos outros
-- nem tira frase do ar (assim não adianta inventar código novo a cada pedido)
create table if not exists public.aparelhos (
  autor text primary key,
  primeiro timestamptz not null default now()
);
alter table public.aparelhos enable row level security;
revoke all on public.aparelhos from public, anon, authenticated;

-- os aparelhos que já usavam o site contam desde a primeira coisa que fizeram
insert into public.aparelhos (autor, primeiro)
select autor, min(quando) from (
  select autor, criado as quando from public.reclamacoes
  union all select autor, criado from public.apoios
  union all select autor, criado from public.denuncias
  union all select autor, criado from public.pedidos
  union all select autor, criado from public.avisos
  union all select autor, criado from public.fotos_pendentes
) t
group by autor
on conflict (autor) do update set primeiro = least(public.aparelhos.primeiro, excluded.primeiro);

-- ============================================================
-- Ajudantes internos (o público não chama; ficam fechados lá embaixo)
-- ============================================================

-- código embaralhado da conexão de quem chamou (IP + sal fixo). Sem IP no pedido, devolve nada.
create or replace function public.ip_chave() returns text
language plpgsql stable security definer set search_path = public as $$
declare cab json; ip text;
begin
  begin
    cab := nullif(current_setting('request.headers', true), '')::json;
  exception when others then
    cab := null;
  end;
  if cab is null then return null; end if;
  ip := nullif(btrim(cab ->> 'cf-connecting-ip'), '');
  if ip is null then
    ip := nullif(btrim(split_part(coalesce(cab ->> 'x-forwarded-for', ''), ',', 1)), '');
  end if;
  if ip is null then return null; end if;
  return encode(extensions.digest(ip || '|rinopolis-de-olho|limites|v1', 'sha256'), 'hex');
end $$;

-- limite por conexão: no máximo p_max vezes a mesma ação dentro de p_janela. Sem IP, não limita.
create or replace function public.limite_ip(p_acao text, p_max int, p_janela interval) returns void
language plpgsql security definer set search_path = public as $$
declare k text := public.ip_chave();
begin
  if k is null then return; end if;
  perform pg_advisory_xact_lock(hashtext('ip:' || p_acao || ':' || k));
  if (select count(*) from public.limites
       where chave = k and acao = p_acao and quando > now() - p_janela) >= p_max then
    raise exception 'muitos pedidos desta conexão agora; tente mais tarde';
  end if;
  insert into public.limites (chave, acao) values (k, p_acao);
end $$;

-- anota o aparelho na primeira vez que ele faz alguma coisa
create or replace function public.registrar_aparelho(h text) returns void
language sql security definer set search_path = public as $$
  insert into public.aparelhos (autor) values (h) on conflict (autor) do nothing;
$$;

-- fecha a placa quando 2 aparelhos com mais de 24h dizem "já consertaram" (ou quem marcou, de qualquer idade)
create or replace function public.fechar_se_confirmado(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare n int; d text;
begin
  select count(*) into n
    from public.apoios a
    join public.reclamacoes r on r.id = a.reclamacao
    left join public.aparelhos ap on ap.autor = a.autor
   where a.reclamacao = p_id and a.tipo = 'ok'
     and (a.autor = r.autor or ap.primeiro < now() - interval '24 hours');
  if n >= 2 then
    update public.reclamacoes set resolvido = now() where id = p_id and resolvido is null
      returning tipo || ' · ' || coalesce(rua, '') into d;
    if found then
      insert into public.historico (quem, acao, detalhe) values ('morador', 'fechou placa', d || ' (2 confirmações)');
    end if;
  end if;
end $$;

-- ============================================================
-- 1. Fotos: só JPEG de verdade
-- ============================================================

-- tira as fotos que não são JPEG (sem anotar "recusou foto" no histórico)
do $$
begin
  perform set_config('app.limpeza', '1', true);
  delete from public.fotos_pendentes where foto !~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+=*$';
  delete from public.fotos_publicas where foto !~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+=*$';
  perform set_config('app.limpeza', '', true);
end $$;

-- placa sem foto guardada (nem esperando, nem aprovada) volta a "sem foto"
update public.reclamacoes r set tem_foto = false
 where r.tem_foto
   and not exists (select 1 from public.fotos_pendentes f where f.chave = r.id::text)
   and not exists (select 1 from public.fotos_publicas p where p.chave = r.id::text);
update public.reclamacoes r set tem_foto_depois = false
 where r.tem_foto_depois
   and not exists (select 1 from public.fotos_pendentes f where f.chave = r.id::text || '_d')
   and not exists (select 1 from public.fotos_publicas p where p.chave = r.id::text || '_d');

-- troca a regra antiga (só olhava o começo) pela nova (olha a foto inteira)
do $$
declare c record;
begin
  for c in
    select con.conrelid::regclass as tabela, con.conname
      from pg_constraint con
     where con.contype = 'c'
       and con.conrelid in ('public.fotos_pendentes'::regclass, 'public.fotos_publicas'::regclass)
       and pg_get_constraintdef(con.oid) ilike '%foto%'
  loop
    execute format('alter table %s drop constraint %I', c.tabela, c.conname);
  end loop;
end $$;
alter table public.fotos_pendentes add constraint fotos_pendentes_foto_jpeg
  check (char_length(foto) <= 200000 and foto ~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+=*$');
alter table public.fotos_publicas add constraint fotos_publicas_foto_jpeg
  check (char_length(foto) <= 200000 and foto ~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+=*$');

-- ============================================================
-- 2. Mandar foto
-- ============================================================
create or replace function public.enviar_foto(p_id uuid, p_tipo text, p_foto text, p_segredo text) returns void
language plpgsql security definer set search_path = public as $$
declare h text := public.codigo(p_segredo); k text; dono text;
begin
  perform public.checar_bloqueio(h);
  if p_foto is null or char_length(p_foto) > 200000
     or p_foto !~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+=*$' then
    raise exception 'foto inválida';
  end if;
  if p_tipo = 'antes' then
    if not exists (select 1 from public.reclamacoes where id = p_id and autor = h) then
      raise exception 'só quem marcou manda a foto do problema';
    end if;
    k := p_id::text;
  elsif p_tipo = 'depois' then
    if not exists (select 1 from public.reclamacoes where id = p_id) then
      raise exception 'placa não existe';
    end if;
    k := p_id::text || '_d';
  else
    raise exception 'tipo inválido';
  end if;
  perform public.registrar_aparelho(h);
  perform public.limite_ip('enviar_foto', 20, interval '1 hour');
  -- até 6 fotos por hora por aparelho
  perform pg_advisory_xact_lock(hashtext('foto:' || h));
  if (select count(*) from public.limites where chave = h and acao = 'foto' and quando > now() - interval '1 hour') >= 6 then
    raise exception 'limite de 6 fotos por hora';
  end if;
  -- foto de outra pessoa esperando conferência: não troca
  select autor into dono from public.fotos_pendentes where chave = k;
  if found and dono is distinct from h then
    raise exception 'ja tem foto em conferencia';
  end if;
  insert into public.limites (chave, acao) values (h, 'foto');
  insert into public.fotos_pendentes (chave, reclamacao, tipo, foto, autor) values (k, p_id, p_tipo, p_foto, h)
  on conflict (chave) do update set foto = excluded.foto, criado = now()
    where public.fotos_pendentes.autor = excluded.autor;
  if p_tipo = 'antes' then
    update public.reclamacoes set tem_foto = true where id = p_id;
  else
    update public.reclamacoes set tem_foto_depois = true where id = p_id;
  end if;
end $$;

-- ============================================================
-- 3. Ruas e lugares conhecidos (tirados do ruas.js: "nomes" e "pois", mais "Área rural")
-- ============================================================
insert into public.lugares (nome) values
  ('Rodovia João Fiorillo'), ('Rua Professor Sud Menucci'), ('Rua São Luiz'), ('Rodovia Assis Chateaubriand'),
  ('Estrada Vicinal Iacri-Rinópolis'), ('RNP-020'), ('Rua São Luis'), ('Estrada para o Barreirinho'),
  ('Viaduto Domingos Brait'), ('Rua Mem de Sá'), ('Estrada para Rinópolis'), ('Estrada Municipal'),
  ('Rua Birigui'), ('Avenida Rinópolis'), ('Rua Expedicionários Paulistas'), ('Rua Franklin José Monteiro'),
  ('Rua Luiz Wolff'), ('Rua Campos Sales'), ('Rua Humberto de Campos'), ('Rua São Lucas'),
  ('Rua José Bonifácio'), ('RNP-030'), ('Rua Elpidio Lucim'), ('Rua 10'),
  ('Rua Carlos Gomes'), ('Rua São Tihago'), ('Rua São Paulo'), ('Rua Osvaldo Cruz'),
  ('Rua Dois'), ('Rua Celso de Souza e Silva'), ('Rua Job Mariano'), ('Rua Vinte e um de Abril'),
  ('Rua São Tarciso'), ('Rua Dom Pedro II'), ('Rua Antenor de Matos'), ('Rua Sete de Setembro'),
  ('Rua Pará'), ('Rua Floriano Peixoto'), ('Rua São Miguel'), ('Rua São Rafael'),
  ('Rua Santo Inácio'), ('Rua Olavo Bilac'), ('Rua Duque de Caxias'), ('Rua Bandeira'),
  ('Rua Benedito S. Pinheiro'), ('Rua João Piccolo'), ('Rua Cônego Antônio B. Esser'), ('Rua Joaquim Olea'),
  ('Rua Francisco Lopes Munhoz'), ('Rua São Bartolomeu'), ('Rua Francisco Stramandionolli'), ('Rua Ceará'),
  ('Estrada Vicinal RNP-040'), ('Rua Primeiro de Maio'), ('Rua Eugênio Rino Filho'), ('Rua Pedro Balsalobre Lopes'),
  ('Rua 1'), ('Rua Santos Dumont'), ('Rua Alagoas'), ('Rua Francisco Nascimento Silva'),
  ('Rua Rui Barbosa'), ('Rua José S. Lins Filho'), ('Rua Francisco L. Munhoz'), ('Rua São Vicente'),
  ('Rua São Joaquim'), ('Rua São José'), ('Rua Maranhão'), ('Rua Inácio de Oliveira'),
  ('Rua São Benedito'), ('Pascoal Trevizan'), ('Rua Rubens Rossato'), ('Rua Pernambuco'),
  ('Rua Waldomiro Anselmo'), ('Rua Orestes Pagliuso'), ('Rua Domingos de Rizzo'), ('Rua São Jorge'),
  ('Rua José de Anchieta'), ('Rua Doutor Gnes Carmona Martinez'), ('Rua São Judas Tadeu'), ('Rua Piauí'),
  ('Antonio L. Manzano'), ('Rua João Rubio'), ('Rua São Carlos'), ('Rua São Gabriel'),
  ('Avenida São João'), ('Rua Santo Antônio'), ('Rua Barão do Rio Branco'), ('Rua Miguel Couto'),
  ('Rua São Roque'), ('Rua Jorge Braz'), ('Rua São Pedro'), ('Rua São Cristóvão'),
  ('Rua São Marcos'), ('Rua Gastão Vidigal'), ('Rua Arlindo Fiorillo'), ('Rua Dom Bosco'),
  ('Rua Bahia'), ('Rua Sergipe'), ('Rua da Saudade'), ('Via de acesso à rodovia SP-425'),
  ('Rua Marcilio Aldrovaldi'), ('Rua Antônio Fiorillio Tonhao'), ('Rua Manoel Garcia Rodrigues'), ('Rua Nabor Mieto'),
  ('Rua Antônio Braquin'), ('Estrada Bairro Quiterói'), ('Rua Sanhaco'), ('Rua Sabiá'),
  ('Rua Francisco Gonçalves da Silva'), ('Rua José Reinaldo da Silva Filho'), ('Rua Cardeal'), ('Rua Canário'),
  ('Rua Araponga'), ('Rua Miguel de Matos'), ('Rua Angelo Brait'), ('Rua José Bezerra Neto'),
  ('Rua Antonio Rodgrigues da Cunha'), ('Rua Alcides Braz'), ('Rua Armelino Luccin'), ('Rua Jacaranda'),
  ('Rua Itauba'), ('Rua Jequitiba'), ('Rua Antonio Pavanello'), ('Rua Antonio Ferreira da Costa'),
  ('Rua Basilio Baggio'), ('Rua José Paes de Lima'), ('Rua José Luiz Ferreira'), ('Rua Alfredo Picolo'),
  ('Rua Florentini Lucio da Silva'), ('Rua Eugenio Rino Filho'), ('Estrada Bairro Monte Alegre'), ('Estrada Sítio Nossa Senhora Aparecida'),
  ('Estrada Fazenda Eldorado'), ('Estrada Cascatinha'), ('Rua Viela H'), ('Rua Americo Poletti'),
  ('Estrada do Pesqueiro'), ('Estrada Bairro do Coqueiro'), ('Rua Cabreuva'), ('Rua Siriema'),
  ('Rua Uirapuru'), ('Rua Bem Te VI'), ('Rua D'), ('Paróquia Nossa Senhora Aparecida'),
  ('Escola Estadual Amália'), ('Escola Estadual Doutor Ginez Carmona Martinez'), ('Hospital São Paulo'), ('Escola Estadual Professora Seraphina Etelvina Pagliuso'),
  ('Escola Estadual Ary Fonseca'), ('Área rural')
on conflict (nome) do nothing;

-- placas antigas com rua ou "perto de" fora da lista ficam em branco
update public.reclamacoes r set rua = ''
 where coalesce(r.rua, '') <> '' and not exists (select 1 from public.lugares l where l.nome = r.rua);
update public.reclamacoes r set perto = ''
 where coalesce(r.perto, '') <> '' and not exists (select 1 from public.lugares l where l.nome = r.perto);

-- ============================================================
-- 3 e 4. Marcar placa
-- ============================================================
-- A placa entra na hora; a frase vai pra conferência. "p_tem_foto" é ignorado: quem liga a foto é o enviar_foto.
create or replace function public.criar_reclamacao(p_tipo text, p_lat double precision, p_lon double precision,
  p_rua text, p_perto text, p_texto text, p_tem_foto boolean, p_segredo text) returns uuid
language plpgsql security definer set search_path = public as $$
declare h text := public.codigo(p_segredo); novo uuid; t text := nullif(btrim(left(p_texto,160)),'');
  r text; p text;
begin
  perform public.checar_bloqueio(h);
  perform public.registrar_aparelho(h);
  perform public.limite_ip('criar_reclamacao', 10, interval '1 hour');
  -- uma marcação por vez na cidade toda, pra contagem não furar
  perform pg_advisory_xact_lock(hashtext('criar_reclamacao'));
  if (select count(*) from public.reclamacoes where criado > now() - interval '1 hour') >= 40 then
    raise exception 'muitas marcações na cidade agora; tente daqui a pouco';
  end if;
  if (select count(*) from public.reclamacoes where autor = h and criado > now() - interval '1 hour') >= 5 then
    raise exception 'limite de 5 marcações por hora';
  end if;
  -- só nomes do mapa; o que não estiver na lista fica em branco
  r := coalesce((select nome from public.lugares where nome = p_rua), '');
  p := coalesce((select nome from public.lugares where nome = p_perto), '');
  insert into public.reclamacoes (tipo, lat, lon, rua, perto, texto, tem_foto, autor)
  values (p_tipo, p_lat, p_lon, r, p, null, false, h)
  returning id into novo;
  if t is not null then
    insert into public.textos_pendentes (reclamacao, texto) values (novo, t);
  end if;
  return novo;
end $$;

-- ============================================================
-- 4. "Eu também vi" e "já consertaram"
-- ============================================================
create or replace function public.apoiar(p_id uuid, p_segredo text, p_tipo text) returns text
language plpgsql security definer set search_path = public as $$
declare h text := public.codigo(p_segredo); atual text; resultado text;
begin
  perform public.checar_bloqueio(h);
  if p_tipo is null or p_tipo not in ('ve','ok') then raise exception 'tipo inválido'; end if;
  if not exists (select 1 from public.reclamacoes where id = p_id) then raise exception 'placa não existe'; end if;
  if exists (select 1 from public.reclamacoes where id = p_id and autor = h) and p_tipo = 've' then
    raise exception 'quem marcou não confirma a própria placa';
  end if;
  perform public.registrar_aparelho(h);
  perform public.limite_ip('apoiar', 60, interval '1 hour');
  select tipo into atual from public.apoios where reclamacao = p_id and autor = h;
  if atual = p_tipo then
    delete from public.apoios where reclamacao = p_id and autor = h;
    resultado := '';
  else
    insert into public.apoios (reclamacao, autor, tipo) values (p_id, h, p_tipo)
    on conflict (reclamacao, autor) do update set tipo = excluded.tipo, criado = now();
    resultado := p_tipo;
  end if;
  if resultado = 've' then
    update public.reclamacoes set visto = now() where id = p_id;
  end if;
  if resultado = 'ok' then
    perform public.fechar_se_confirmado(p_id);
  end if;
  return resultado;
end $$;

-- quem marcou fecha na hora; outra pessoa conta como "já consertaram" (fecha com 2 aparelhos com mais de 24h)
create or replace function public.confirmar_conserto(p_id uuid, p_segredo text) returns boolean
language plpgsql security definer set search_path = public as $$
declare h text := public.codigo(p_segredo); d text;
begin
  perform public.checar_bloqueio(h);
  if not exists (select 1 from public.reclamacoes where id = p_id) then raise exception 'placa não existe'; end if;
  perform public.registrar_aparelho(h);
  perform public.limite_ip('confirmar_conserto', 10, interval '1 hour');
  if exists (select 1 from public.reclamacoes where id = p_id and autor = h) then
    -- avisa o gatilho dos avisos que foi quem marcou (ele não recebe aviso do próprio conserto)
    perform set_config('app.fechou_autor', '1', true);
    update public.reclamacoes set resolvido = now() where id = p_id and resolvido is null
      returning tipo || ' · ' || coalesce(rua, '') into d;
    if found then
      insert into public.historico (quem, acao, detalhe) values ('morador', 'fechou placa', d || ' (quem marcou)');
    end if;
    perform set_config('app.fechou_autor', '', true);
    return true;
  end if;
  insert into public.apoios (reclamacao, autor, tipo) values (p_id, h, 'ok')
  on conflict (reclamacao, autor) do update set tipo = 'ok', criado = now();
  perform public.fechar_se_confirmado(p_id);
  return false;
end $$;

-- ============================================================
-- 4. Denunciar placa
-- ============================================================
create or replace function public.denunciar(p_id uuid, p_motivo text, p_detalhe text, p_segredo text) returns void
language plpgsql security definer set search_path = public as $$
declare h text := public.codigo(p_segredo); t text;
begin
  perform public.checar_bloqueio(h);
  if p_motivo is null or p_motivo not in ('falsa','ofensiva','repetida','outro') then raise exception 'motivo inválido'; end if;
  if not exists (select 1 from public.reclamacoes where id = p_id) then raise exception 'placa não existe'; end if;
  if exists (select 1 from public.reclamacoes where id = p_id and autor = h) then raise exception 'quem marcou não denuncia a própria placa'; end if;
  perform public.registrar_aparelho(h);
  perform public.limite_ip('denunciar', 10, interval '1 day');
  perform pg_advisory_xact_lock(hashtext('denunciar:' || h));
  if (select count(*) from public.denuncias where autor = h and criado > now() - interval '1 hour') >= 10 then
    raise exception 'limite de 10 denúncias por hora';
  end if;
  insert into public.denuncias (reclamacao, motivo, detalhe, autor) values (p_id, p_motivo, nullif(left(p_detalhe,200),''), h)
  on conflict (reclamacao, autor) do update set motivo = excluded.motivo, detalhe = excluded.detalhe, criado = now();
  -- 3 aparelhos com mais de 24h dizendo que é ofensiva: a frase sai do ar na hora (a placa continua)
  if (select count(*) from public.denuncias d
        join public.aparelhos ap on ap.autor = d.autor
       where d.reclamacao = p_id and d.motivo = 'ofensiva'
         and ap.primeiro < now() - interval '24 hours') >= 3 then
    select texto into t from public.reclamacoes where id = p_id;
    if t is not null then
      insert into public.textos_escondidos (reclamacao, texto) values (p_id, t) on conflict (reclamacao) do nothing;
      update public.reclamacoes set texto = null where id = p_id;
    end if;
  end if;
end $$;

-- ============================================================
-- 4. Falar com a equipe (pedido). Aparelho bloqueado também pode: pedir os próprios direitos não se bloqueia.
-- ============================================================
create or replace function public.enviar_pedido(p_tipo text, p_mensagem text, p_contato text, p_segredo text) returns bigint
language plpgsql security definer set search_path = public as $$
declare h text := public.codigo(p_segredo); novo bigint;
begin
  perform public.registrar_aparelho(h);
  perform public.limite_ip('enviar_pedido', 10, interval '1 day');
  perform pg_advisory_xact_lock(hashtext('pedido:' || h));
  if (select count(*) from public.pedidos where autor = h and criado > now() - interval '1 day') >= 5 then
    raise exception 'limite de 5 pedidos por dia';
  end if;
  insert into public.pedidos (tipo, mensagem, contato, autor)
  values (p_tipo, left(trim(p_mensagem), 1000), nullif(left(trim(p_contato), 120), ''), h)
  returning id into novo;
  return novo;
end $$;

-- ============================================================
-- 5. "Ainda está aqui": com código do aparelho, uma vez por dia por placa, não vale pra quem marcou
-- ============================================================
drop function if exists public.ainda_esta(uuid);
create or replace function public.ainda_esta(p_id uuid, p_segredo text) returns void
language plpgsql security definer set search_path = public as $$
declare h text := public.codigo(p_segredo);
begin
  perform public.checar_bloqueio(h);
  if not exists (select 1 from public.reclamacoes where id = p_id) then raise exception 'placa não existe'; end if;
  if exists (select 1 from public.reclamacoes where id = p_id and autor = h) then
    raise exception 'quem marcou não confirma a própria placa';
  end if;
  perform public.registrar_aparelho(h);
  perform public.limite_ip('ainda_esta', 60, interval '1 hour');
  perform pg_advisory_xact_lock(hashtext('ainda:' || h));
  -- já disse hoje: não faz nada (o registro fica na tabela limites e sai sozinho em 2 dias)
  if exists (select 1 from public.limites
              where chave = h and acao = 'ainda:' || p_id::text and quando > now() - interval '1 day') then
    return;
  end if;
  insert into public.limites (chave, acao) values (h, 'ainda:' || p_id::text);
  update public.reclamacoes set visto = now() where id = p_id and resolvido is null;
end $$;

-- ============================================================
-- 6. O código do aparelho (autor) deixa de ser público
-- ============================================================
-- o público lê todas as colunas das placas, MENOS "autor". A equipe (logada) continua lendo tudo.
-- Atenção: pelo site, quem não está logado precisa pedir as colunas pelo nome (select('*') dá erro).
do $$
declare cols text;
begin
  select string_agg(quote_ident(column_name::text), ', ' order by ordinal_position) into cols
    from information_schema.columns
   where table_schema = 'public' and table_name = 'reclamacoes' and column_name <> 'autor';
  execute 'revoke select on public.reclamacoes from public, anon';
  execute format('grant select (%s) on public.reclamacoes to anon', cols);
end $$;
revoke insert, update, delete, truncate, references, trigger on public.reclamacoes from public, anon;
grant select on public.reclamacoes to authenticated;

-- quais placas são deste aparelho (no lugar de ler "autor")
create or replace function public.minhas_placas(p_segredo text) returns setof uuid
language sql stable security definer set search_path = public as $$
  select id from public.reclamacoes where autor = public.codigo(p_segredo);
$$;

-- a contagem de confirmações continua aberta (não mostra quem confirmou)
grant execute on function public.contagem_apoios() to anon, authenticated;
grant select on public.contagem to anon, authenticated;

-- ============================================================
-- 7. Limpeza automática (prazos de guarda em .lgpd/retention.md)
-- ============================================================

-- histórico das fotos: não anota "recusou foto" quando quem apaga é a limpeza
create or replace function public.h_fotos() returns trigger
language plpgsql security definer set search_path = public as $$
declare d text;
begin
  if coalesce(current_setting('app.limpeza', true), '') = '1' then return null; end if;
  if not public.is_admin() then return null; end if;
  if tg_table_name = 'fotos_publicas' and tg_op = 'INSERT' then
    select r.tipo || ' · ' || coalesce(r.rua,'') into d from public.reclamacoes r where r.id = new.reclamacao;
    perform public.anotar('aprovou foto', d);
  elsif tg_table_name = 'fotos_pendentes' and tg_op = 'DELETE'
        and not exists (select 1 from public.fotos_publicas where chave = old.chave) then
    select r.tipo || ' · ' || coalesce(r.rua,'') into d from public.reclamacoes r where r.id = old.reclamacao;
    perform public.anotar('recusou foto', d);
  end if;
  return null;
end $$;

-- Limpa tudo que passou do prazo. Devolve um resumo do que apagou.
-- Só roda pelo agendamento (pg_cron, sem login) ou por alguém da equipe.
create or replace function public.limpar_antigos() returns text
language plpgsql security definer set search_path = public as $$
declare
  n_fotos int; n_textos int; n_denuncias int; n_avisos int; n_hist int;
  n_contatos int; n_pedidos int; n_limites int; n_aparelhos int;
  resumo text;
begin
  if not (public.is_admin()
          or (auth.uid() is null and coalesce(auth.jwt() ->> 'role', '') not in ('anon', 'authenticated'))) then
    raise exception 'só a equipe';
  end if;

  -- fotos esperando moderação há mais de 90 dias (sem anotar "recusou foto")
  perform set_config('app.limpeza', '1', true);
  delete from public.fotos_pendentes where criado < now() - interval '90 days';
  get diagnostics n_fotos = row_count;
  perform set_config('app.limpeza', '', true);

  -- placa que ficou sem foto guardada volta a "sem foto"
  update public.reclamacoes r set tem_foto = false
   where r.tem_foto
     and not exists (select 1 from public.fotos_pendentes f where f.chave = r.id::text)
     and not exists (select 1 from public.fotos_publicas p where p.chave = r.id::text);
  update public.reclamacoes r set tem_foto_depois = false
   where r.tem_foto_depois
     and not exists (select 1 from public.fotos_pendentes f where f.chave = r.id::text || '_d')
     and not exists (select 1 from public.fotos_publicas p where p.chave = r.id::text || '_d');

  -- frases esperando moderação há mais de 90 dias
  delete from public.textos_pendentes where criado < now() - interval '90 days';
  get diagnostics n_textos = row_count;

  -- denúncias com mais de 1 ano
  delete from public.denuncias where criado < now() - interval '1 year';
  get diagnostics n_denuncias = row_count;

  -- avisos de placa já resolvida há mais de 30 dias, ou avisos com mais de 1 ano
  delete from public.avisos a
   where a.criado < now() - interval '1 year'
      or exists (
        select 1 from public.reclamacoes r
         where r.id = a.reclamacao
           and r.resolvido is not null
           and r.resolvido < now() - interval '30 days'
      );
  get diagnostics n_avisos = row_count;

  -- pedidos: o contato some 90 dias depois da resposta; o pedido inteiro sai com 2 anos
  update public.pedidos set contato = null
   where contato is not null and respondido is not null and respondido < now() - interval '90 days';
  get diagnostics n_contatos = row_count;
  delete from public.pedidos where criado < now() - interval '2 years';
  get diagnostics n_pedidos = row_count;

  -- contadores de limite com mais de 2 dias
  delete from public.limites where quando < now() - interval '2 days';
  get diagnostics n_limites = row_count;

  -- aparelho visto há mais de 1 ano e que não tem mais nada guardado no banco
  delete from public.aparelhos ap
   where ap.primeiro < now() - interval '1 year'
     and not exists (select 1 from public.reclamacoes x where x.autor = ap.autor)
     and not exists (select 1 from public.apoios x where x.autor = ap.autor)
     and not exists (select 1 from public.denuncias x where x.autor = ap.autor)
     and not exists (select 1 from public.pedidos x where x.autor = ap.autor)
     and not exists (select 1 from public.avisos x where x.autor = ap.autor)
     and not exists (select 1 from public.fotos_pendentes x where x.autor = ap.autor)
     and not exists (select 1 from public.bloqueios x where x.autor = ap.autor)
     and not exists (select 1 from public.limites x where x.chave = ap.autor);
  get diagnostics n_aparelhos = row_count;

  -- histórico da equipe com mais de 5 anos
  delete from public.historico where quando < now() - interval '5 years';
  get diagnostics n_hist = row_count;

  resumo := format(
    'fotos %s, frases %s, denuncias %s, avisos %s, contatos de pedidos %s, pedidos %s, limites %s, aparelhos %s, historico %s',
    n_fotos, n_textos, n_denuncias, n_avisos, n_contatos, n_pedidos, n_limites, n_aparelhos, n_hist
  );

  -- registra a limpeza no próprio histórico
  insert into public.historico (quem, acao, detalhe)
  values ('sistema', 'limpeza automatica', resumo);

  return resumo;
end $$;

-- ============================================================
-- 8. Avisos no celular
-- ============================================================

-- o celular passa a receber aviso destas placas (já começa sabendo o estado de agora).
-- Limites: até 3 celulares e 300 placas acompanhadas por aparelho; 200 placas por celular; 100 por pedido.
create or replace function public.quero_aviso(p_endpoint text, p_p256dh text, p_auth text, p_ids uuid[], p_segredo text) returns void
language plpgsql security definer set search_path = public as $$
declare h text := public.codigo(p_segredo); novos int;
begin
  perform public.checar_bloqueio(h);
  if p_endpoint is null or char_length(p_endpoint) > 800
     or p_endpoint !~ '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9.-]+\.notify\.windows\.com)/[^[:space:]]+$' then
    raise exception 'endereço de aviso inválido';
  end if;
  -- chaves do navegador: base64url (p256dh tem 87 letras; auth tem 22)
  if p_p256dh is null or p_p256dh !~ '^[A-Za-z0-9_-]+=*$' or char_length(p_p256dh) not between 80 and 100 then
    raise exception 'chave de aviso inválida';
  end if;
  if p_auth is null or p_auth !~ '^[A-Za-z0-9_-]+=*$' or char_length(p_auth) not between 16 and 30 then
    raise exception 'chave de aviso inválida';
  end if;
  if coalesce(array_length(p_ids, 1), 0) > 100 then
    raise exception 'placas demais';
  end if;
  perform public.registrar_aparelho(h);
  perform pg_advisory_xact_lock(hashtext('aviso:' || h));
  -- no máximo 3 celulares por aparelho
  if not exists (select 1 from public.avisos where autor = h and endpoint = p_endpoint)
     and (select count(distinct endpoint) from public.avisos where autor = h) >= 3 then
    raise exception 'celulares demais';
  end if;
  select count(*) into novos from public.reclamacoes r
   where r.id = any(p_ids)
     and not exists (select 1 from public.avisos a where a.endpoint = p_endpoint and a.reclamacao = r.id);
  if (select count(*) from public.avisos where endpoint = p_endpoint) + novos > 200
     or (select count(*) from public.avisos where autor = h) + novos > 300 then
    raise exception 'placas demais';
  end if;
  insert into public.avisos (endpoint, p256dh, auth, reclamacao, autor, avisado)
    select p_endpoint, p_p256dh, p_auth, r.id, h, public.estado_aviso(r) from public.reclamacoes r where r.id = any(p_ids)
  on conflict (endpoint, reclamacao) do update set p256dh = excluded.p256dh, auth = excluded.auth, autor = excluded.autor;
end $$;

-- para de avisar de uma placa (ou de todas, sem p_id). Só apaga o que é deste aparelho.
-- p_segredo é obrigatório (sem ele dá "código do aparelho inválido"); o "default null" é só porque vem depois de p_id.
drop function if exists public.nao_quero_aviso(text, uuid);
create or replace function public.nao_quero_aviso(p_endpoint text, p_id uuid default null, p_segredo text default null) returns void
language plpgsql security definer set search_path = public as $$
declare h text := public.codigo(p_segredo);
begin
  delete from public.avisos
   where endpoint = p_endpoint and autor = h and (p_id is null or reclamacao = p_id);
end $$;

-- ============================================================
-- 9 e 10. Gatilho que chama a função "avisar"
-- ============================================================
-- manda junto a senha "aviso_segredo" do Vault; a função "avisar" recusa chamada sem ela.
-- Placa reaberta: os celulares voltam a "não avisados", pra receber o próximo conserto.
create or replace function public.disparar_aviso() returns trigger
language plpgsql security definer set search_path = public as $$
declare antes text := public.estado_aviso(old); agora text := public.estado_aviso(new); seg text;
begin
  if old.resolvido is not null and new.resolvido is null then
    update public.avisos set avisado = '' where reclamacao = new.id;
    return null;
  end if;
  if agora = '' or agora = antes or antes = 'feito' then return null; end if;
  -- quem disse "já consertaram", ou quem fechou a própria placa, já sabe: não recebe o aviso
  if agora = 'feito' then
    update public.avisos a set avisado = 'feito' where a.reclamacao = new.id and (
      exists (select 1 from public.apoios p where p.reclamacao = new.id and p.autor = a.autor and p.tipo = 'ok')
      or (a.autor = new.autor and coalesce(current_setting('app.fechou_autor', true), '') = '1'));
  end if;
  -- se o Vault ou a chamada falhar, a placa muda do mesmo jeito; só o aviso não sai
  begin
    select decrypted_secret into seg from vault.decrypted_secrets where name = 'aviso_segredo' limit 1;
  exception when others then
    seg := null;
  end;
  if seg is null or seg = '' then
    raise warning 'aviso_segredo não está no Vault: aviso não enviado';
    return null;
  end if;
  begin
    perform net.http_post(
      url := 'https://ajrxqmnctrmdfvtrkejz.supabase.co/functions/v1/avisar',
      body := jsonb_build_object('id', new.id),
      headers := jsonb_build_object('Content-Type', 'application/json', 'x-aviso-segredo', seg));
  exception when others then
    raise warning 'não deu pra chamar a função avisar: %', sqlerrm;
  end;
  return null;
end $$;
drop trigger if exists disparar_aviso on public.reclamacoes;
create trigger disparar_aviso after update of resolvido, resposta on public.reclamacoes
  for each row execute function public.disparar_aviso();

-- ============================================================
-- 11. Quem pode chamar o quê
-- ============================================================

-- funções internas: só o próprio banco chama
revoke execute on function
  public.anotar(text, text), public.checar_bloqueio(text),
  public.h_reclamacoes(), public.h_fotos(), public.h_equipe(), public.h_pedidos(),
  public.disparar_aviso(), public.estado_aviso(public.reclamacoes),
  public.ip_chave(), public.limite_ip(text, int, interval), public.registrar_aparelho(text),
  public.fechar_se_confirmado(uuid)
  from public, anon, authenticated;

-- limpeza: pelo agendamento ou pela equipe (a função confere)
revoke all on function public.limpar_antigos() from public, anon;
grant execute on function public.limpar_antigos() to authenticated;

-- funções dos moradores (cada uma confere o pedido antes de gravar)
grant execute on function
  public.criar_reclamacao(text, double precision, double precision, text, text, text, boolean, text),
  public.apoiar(uuid, text, text),
  public.confirmar_conserto(uuid, text),
  public.enviar_foto(uuid, text, text, text),
  public.denunciar(uuid, text, text, text),
  public.enviar_pedido(text, text, text, text),
  public.ainda_esta(uuid, text),
  public.minhas_placas(text),
  public.quero_aviso(text, text, text, uuid[], text),
  public.nao_quero_aviso(text, uuid, text)
  to anon, authenticated;

-- ============================================================
-- Conferência (rode depois, uma linha por vez, se quiser ver se deu tudo certo)
-- ============================================================
-- 1) anon NÃO pode ler "autor", mas lê o resto (esperado: false, true):
--    select has_column_privilege('anon', 'public.reclamacoes', 'autor', 'select'),
--           has_column_privilege('anon', 'public.reclamacoes', 'rua', 'select');
-- 2) equipe lê tudo (esperado: true):
--    select has_table_privilege('authenticated', 'public.reclamacoes', 'select');
-- 3) funções internas fechadas (esperado: tudo false):
--    select p, has_function_privilege('anon', p, 'execute') from unnest(array[
--      'public.anotar(text,text)', 'public.checar_bloqueio(text)', 'public.ip_chave()',
--      'public.limite_ip(text,integer,interval)', 'public.registrar_aparelho(text)',
--      'public.fechar_se_confirmado(uuid)', 'public.limpar_antigos()', 'public.disparar_aviso()']) p;
-- 4) funções dos moradores abertas (esperado: tudo true):
--    select p, has_function_privilege('anon', p, 'execute') from unnest(array[
--      'public.criar_reclamacao(text,double precision,double precision,text,text,text,boolean,text)',
--      'public.ainda_esta(uuid,text)', 'public.minhas_placas(text)', 'public.nao_quero_aviso(text,uuid,text)',
--      'public.quero_aviso(text,text,text,uuid[],text)', 'public.enviar_foto(uuid,text,text,text)']) p;
-- 5) só as versões novas existem (esperado: 2 linhas, ainda_esta(uuid,text) e nao_quero_aviso(text,uuid,text)):
--    select oid::regprocedure from pg_proc where proname in ('ainda_esta', 'nao_quero_aviso');
-- 6) regra nova das fotos (esperado: 2 linhas com o texto ~ 'data:image/jpeg...'):
--    select conrelid::regclass, pg_get_constraintdef(oid) from pg_constraint where conname like 'fotos_%_foto_jpeg';
-- 7) lista de lugares carregada (esperado: 150):
--    select count(*) from public.lugares;
-- 8) senha dos avisos no Vault (esperado: 1):
--    select count(*) from vault.decrypted_secrets where name = 'aviso_segredo';
-- 9) contagem continua aberta ao público (esperado: true, true):
--    select has_table_privilege('anon', 'public.contagem', 'select'),
--           has_function_privilege('anon', 'public.contagem_apoios()', 'execute');
-- 10) limpeza roda pelo SQL Editor (esperado: um resumo "fotos 0, frases 0, ..."):
--    select public.limpar_antigos();
