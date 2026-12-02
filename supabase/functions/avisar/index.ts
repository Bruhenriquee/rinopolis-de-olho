// Rinópolis de Olho: manda o aviso no celular de quem acompanha uma placa.
// O próprio banco chama esta função (supabase-avisos.sql) quando uma placa é consertada ou a prefeitura responde.
// Não confia no pedido: relê a placa e só avisa quem ainda não recebeu aquele estado.
// Segredos (Edge Functions → Secrets): VAPID_PUBLICA, VAPID_PRIVADA e AVISO_SEGREDO. SUPABASE_URL e a chave de serviço o Supabase já põe sozinho.
// AVISO_SEGREDO é a mesma senha guardada no Vault do banco com o nome aviso_segredo: sem ela no cabeçalho
// x-aviso-segredo, a função recusa o pedido (ela fica aberta na internet, com Verify JWT desligado).
import webpush from 'npm:web-push@3.6.7';
import { createClient } from 'npm:@supabase/supabase-js@2.45.4';

const SITE = Deno.env.get('SITE_LINK') ?? 'https://bruhenriquee.github.io/rinopolis-de-olho/';
const TIPOS: Record<string, string> = { buraco: 'Buraco', luz: 'Luz apagada', lixo: 'Lixo ou entulho', agua: 'Esgoto', mato: 'Mato alto', outro: 'Problema' };
const RESPOSTAS: Record<string, string> = { vimos: 'a prefeitura viu', agendado: 'o conserto foi agendado', obra: 'está em obra' };

webpush.setVapidDetails('mailto:contato@rinopolisdeolho.com.br', Deno.env.get('VAPID_PUBLICA')!, Deno.env.get('VAPID_PRIVADA')!);
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const SEGREDO = Deno.env.get('AVISO_SEGREDO') ?? '';

// compara sem dar pista pelo tempo de resposta
function igual(a: string, b: string): boolean {
  const x = new TextEncoder().encode(a), y = new TextEncoder().encode(b);
  if (x.length !== y.length) return false;
  let d = 0;
  for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i];
  return d === 0;
}

Deno.serve(async (req) => {
  // só o próprio banco chama, com a senha
  if (!SEGREDO || !igual(req.headers.get('x-aviso-segredo') ?? '', SEGREDO)) {
    return new Response('não autorizado', { status: 401 });
  }
  const { id } = await req.json().catch(() => ({}));
  if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/i.test(id)) return new Response('pedido inválido', { status: 400 });
  const { data: r, error: erroPlaca } = await db.from('reclamacoes').select('id,tipo,rua,criado,resolvido,resposta').eq('id', id).maybeSingle();
  if (erroPlaca) { console.error(erroPlaca); return new Response('erro', { status: 500 }); }
  if (!r) return new Response('não encontrado', { status: 404 });
  const estado = r.resolvido ? 'feito' : (r.resposta?.status ?? '');
  if (!estado) return new Response('nada a avisar');

  // marca antes de mandar: se a função for chamada duas vezes, ninguém recebe o aviso repetido
  const { data: lista, error } = await db.from('avisos').update({ avisado: estado })
    .eq('reclamacao', id).neq('avisado', estado).select('endpoint,p256dh,auth');
  if (error) { console.error(error); return new Response('erro', { status: 500 }); }

  const oque = `${TIPOS[r.tipo] ?? 'Problema'} na ${r.rua || 'cidade'}`;
  const dias = Math.max(1, Math.round((Date.parse(r.resolvido ?? '') - Date.parse(r.criado)) / 864e5));
  const aviso = estado === 'feito'
    ? { titulo: 'Consertaram!', texto: `${oque}: consertado em ${dias} ${dias === 1 ? 'dia' : 'dias'}.` }
    : { titulo: 'A prefeitura respondeu', texto: `${oque}: ${RESPOSTAS[estado] ?? 'tem novidade'}.` };
  const corpo = JSON.stringify({ ...aviso, url: SITE + '#p-' + id, tag: 'placa-' + id });

  let enviados = 0;
  for (const a of lista ?? []) {
    try {
      await webpush.sendNotification({ endpoint: a.endpoint, keys: { p256dh: a.p256dh, auth: a.auth } }, corpo, { TTL: 7 * 86400 });
      enviados++;
    } catch (e) {
      const s = (e as { statusCode?: number }).statusCode;
      // o celular desligou os avisos ou apagou o site: esquece esse endereço
      if (s === 404 || s === 410) await db.from('avisos').delete().eq('endpoint', a.endpoint);
      else console.error(s, e);
    }
  }
  return new Response(`avisos enviados: ${enviados}`);
});
