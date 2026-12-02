/* Rinópolis de Olho: o programa do site (era o <script> do index.html) */
(function(){
'use strict';

const CFG = window.CONFIG || {};
/* link usado no WhatsApp: o endereço do site (config.js); sem ele, o endereço da própria página */
const LINK = CFG.link || location.origin + location.pathname;
const DIA = 864e5;
const SEM_NOTICIA = 90*DIA, PERGUNTAR = 14*DIA;

const ICONE = {
  buraco:'<ellipse cx="12" cy="14.5" rx="8.5" ry="4.5"/><path d="M7.5 13.5l2.5 1.6 2-2.2 2.2 2.1 2.3-1.4"/>',
  luz:'<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.8 10.6c.6.6.8 1.4.8 2.4h6c0-1 .2-1.8.8-2.4A6 6 0 0 0 12 3z"/><path d="M3 3l18 18"/>',
  lixo:'<path d="M4 7h16M10 7V4h4v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
  agua:'<path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z"/><path d="M9.5 14.5a2.5 2.5 0 0 0 2.5 2.5"/>',
  mato:'<path d="M3 20h18M7 20c0-5-2-8-3.5-9.5M12 20V5M17 20c0-5 2-8 3.5-9.5M9.5 20c0-4-.8-6-2.2-7.5M14.5 20c0-4 .8-6 2.2-7.5"/>',
  outro:'<path d="M12 7v7M12 17.2v.3"/><circle cx="12" cy="12" r="9.5"/>'
};
const svg = (k, w) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(w||2.2)+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+ICONE[k]+'</svg>';

const TIPOS = {
  buraco:{nome:'Buraco', frase:'buraco'},
  luz:{nome:'Luz apagada', frase:'poste com a luz apagada'},
  lixo:{nome:'Lixo ou entulho', frase:'lixo ou entulho acumulado'},
  agua:{nome:'Esgoto ou vazamento', frase:'esgoto ou vazamento de água'},
  mato:{nome:'Mato alto', frase:'mato alto'},
  outro:{nome:'Outro', frase:'problema'}
};
const RESPOSTAS = {vimos:'Prefeitura viu', agendado:'Conserto agendado', obra:'Em obra'};

/* ---------- Gente e dinheiro (fontes oficiais, pesquisadas em 30/10/2026) ---------- */
const CHEFES = [
  {cargo:'Prefeita', nome:'Graziela Tomé', det:'Graziela de Lima Tomé Trevisan · NOVO (eleita em 2024)'},
  {cargo:'Vice-prefeito', nome:'Tonho Perbeline', det:'Antônio Sérgio Perbeline · Republicanos'}
];
/* nome de urna, partido, votos em 2024 e, se tiver, um cargo com o último ano dele (some sozinho depois, pra não ficar errado) */
const VEREADORES = [
  ['Patrícia','PODE',405],['Rafael T. Picolo','PSD',397],['Nenê','NOVO',384],
  ['Magal','REPUBLICANOS',278],['Daniel','UNIÃO',255,'Presidente da Câmara (2025–2026)',2026],['Evandro Dias','PSD',228],
  ['Leninha da Saúde','PSD',214],['Fubá','NOVO',212],['Lucas Santiago','UNIÃO',208]
];
const QUEM = [
  ['buraco','<b>Buraco e lixo na rua:</b> Prefeitura. <b>Entulho de obra:</b> quem fez a obra recolhe; a Prefeitura fiscaliza.'],
  ['luz','<b>Luz apagada:</b> Prefeitura, que recebe a contribuição de iluminação (CIP) pra isso.'],
  ['mato','<b>Mato alto em terreno:</b> o dono limpa; a Prefeitura fiscaliza.'],
  ['agua','<b>Esgoto ou vazamento:</b> Prefeitura (Rinópolis não é atendida pela SABESP).']
];
const CONTATOS = [
  {rotulo:'Prefeitura', valor:'(18) 3583-1321 · prefeitura@rinopolis.sp.gov.br', det:'Rua São Luís, 242 · seg a sex, 8h às 16h15'},
  {rotulo:'Câmara Municipal', valor:'(18) 3583-1196 · ouvidoria@camararinopolis.sp.gov.br', det:'Avenida Rinópolis, 403, Centro · seg a sex, 7h30 às 16h30'},
  {rotulo:'Ouvidoria da Prefeitura', link:'https://www.rinopolis.sp.gov.br/ouvidoria/', det:'Reclamação oficial, com número de protocolo'},
  {rotulo:'e-SIC (Lei de Acesso)', link:'https://www.rinopolis.sp.gov.br/esic/', det:'Pergunte onde o dinheiro foi gasto. Resposta em até 20 dias, prorrogáveis por mais 10'}
];
const CT = DADOS.contas, MES_INI = 'janeiro';
const milhoes = v => 'R$ '+(v/1e6).toLocaleString('pt-BR',{maximumFractionDigits:1})+(v>=1e6 ? ' mi' : '');
const valorCurto = v => v>=1e6 ? milhoes(v) : 'R$ '+Math.round(v/1e3).toLocaleString('pt-BR')+' mil';
const RREO_URL = 'https://apidatalake.tesouro.gov.br/ords/siconfi/tt/rreo?an_exercicio='+CT.ano+'&nr_periodo='+CT.periodo+'&co_tipo_demonstrativo=RREO%20Simplificado&no_anexo=RREO-Anexo%2001&id_ente=3543808';
const dataBr = iso => iso.split('-').reverse().join('/');
const EMENDAS = 'https://api.transferegov.gestao.gov.br/transferenciasespeciais/plano_acao_especial?cnpj_beneficiario_plano_acao=eq.46478053000113';
const PEDIDO_ESIC = 'Pedido de informação (Lei 12.527/2011, Lei de Acesso à Informação)\n\nSolicito, sobre as emendas impositivas dos vereadores de Rinópolis (art. 309-A da Lei Orgânica):\n1. O valor total das emendas individuais e das emendas de bancada, e o valor por vereador e por bancada, na LOA de 2025 e na LOA de 2026.\n2. A lista de cada emenda: autor, o que vai ser feito, quem recebe, valor e se é da saúde.\n3. Quanto de cada emenda já foi empenhado, liquidado e pago, e se alguma teve impedimento.\n4. O endereço da página de emendas no portal da transparência (Resolução TCE-SP nº 17/2025).\n\nPeço resposta em formato digital.';
const VERBAS = [
  {valor:milhoes(CT.orcAtual), titulo:'Orçamento da prefeitura em '+CT.ano, txt:'Começou o ano em '+milhoes(CT.orcInicial).replace(' mi',' milhões')+(CT.orcAtual!==CT.orcInicial ? ' e, com os ajustes, chegou a '+milhoes(CT.orcAtual).replace(' mi',' milhões')+' até '+CT.mesFim+'.' : '.'), pergunta:'Quanto vai pra conserto de rua?', fonte:'contas26'},
  {valor:'R$ 808,5 mil', titulo:'Contribuição de iluminação (CIP), 2025', txt:'Pela Constituição (art. 149-A), só pode ir pra iluminação pública e câmeras de monitoramento das ruas.', pergunta:'Por que esse poste está apagado?', fonte:'contas25'},
  ...DADOS.emendas.map(e => ({valor:valorCurto(e.valor), titulo:e.titulo+' ('+e.ano+')',
    txt:'Emenda federal de '+e.parlamentar+', mandada direto pra prefeitura. '+(e.relatorio ? 'A prefeitura já mandou o relatório de execução.' : 'O relatório de execução ainda não aparece no sistema do governo federal.'),
    pergunta:e.pergunta, fonte:'emendas'})),
  {largo:true, valor:'Impositivas', titulo:'A verba que cada vereador indica', txt:'Estão na Lei Orgânica de Rinópolis (art. 309-A): as emendas individuais podem chegar a 2% da receita corrente líquida do ano anterior, com pelo menos metade pra saúde, e há mais 1% para as bancadas, dividido conforme o número de vereadores de cada uma. O portal da transparência da prefeitura tem uma seção de emendas impositivas: vale conferir se está preenchida.', pergunta:'Quanto cada um tem e pra onde mandou?', fonte:'https://www.camararinopolis.sp.gov.br/?pag=T0dRPU9EZz1PR009T1RnPQ==&idtipolei=24&ano=2023', copiar:PEDIDO_ESIC},
  {largo:true, valor:'Associação', titulo:'Como o bairro pode receber verba', txt:'Pessoa sozinha não recebe. Uma associação de moradores pode receber emenda por termo de fomento (Lei 13.019/2014), se tiver experiência, estrutura e CNPJ com tempo mínimo: 1 ano pra parceria com a prefeitura, 3 anos com o Estado ou a União.', pergunta:'O bairro tem associação?', fonte:'https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2014/lei/l13019.htm'}
];

/* ---------- Mapa ---------- */
const M = window.MAPA;
const ll = (a,b) => [M.lat0 + a/1e5, M.lon0 + b/1e5];
const pts = f => { const r=[]; for(let i=0;i<f.length;i+=2) r.push(ll(f[i],f[i+1])); return r; };
const KX = 111320*Math.cos(M.lat0*Math.PI/180), KY = 110574;
const LIMITE = [[-21.80,-50.80],[-21.66,-50.64]];

const map = L.map('mapa',{zoomControl:false,preferCanvas:true,minZoom:13,maxZoom:19,maxBounds:LIMITE,attributionControl:true}).setView([-21.7275,-50.7235], innerWidth<820 ? 15 : 16);
map.attributionControl.setPrefix(false).addAttribution('© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>');
L.control.zoom({position:'bottomright'}).addTo(map);
const tela = L.canvas({padding:.5,tolerance:7});
const estilos = getComputedStyle(document.documentElement);
const cor = n => estilos.getPropertyValue(n).trim();

const AREA = {verde:cor('--verde'), cemiterio:cor('--asfalto-3'), equip:cor('--asfalto-3'), bairro:cor('--quadra')};
for (const [k,f] of M.areas) L.polygon(pts(f),{renderer:tela,stroke:false,fillColor:AREA[k],fillOpacity:1,interactive:false}).addTo(map);
const ESTILO = [{c:cor('--rua-forte'),w:5.5},{c:cor('--rua-forte'),w:4.5},{c:cor('--rua'),w:3.2},{c:cor('--rua-fraca'),w:2},{c:cor('--rua-fraca'),w:1.4,d:'4 5'}];
const linhas = [];
for (const [ni,k,f] of M.ruas) {
  const e = ESTILO[k];
  const l = L.polyline(pts(f),{renderer:tela,color:e.c,weight:e.w,dashArray:e.d,lineCap:'round',lineJoin:'round'});
  l._k = k; l._nome = M.nomes[ni];
  l.on('click', ev => { if (!marcando && l._nome) { L.DomEvent.stop(ev); avisar(l._nome); } });
  l.addTo(map); linhas.push(l);
}
/* faixa amarela no meio das avenidas e rodovias, como pintura de rua */
const faixas = L.layerGroup();
for (const [ni,k,f] of M.ruas) if (k<=1) L.polyline(pts(f),{renderer:tela,color:cor('--placa'),weight:1.2,opacity:.85,dashArray:'7 9',interactive:false}).addTo(faixas);
function engrossar(){
  const z = map.getZoom(), f = Math.max(.45, Math.min(3.2, Math.pow(1.6, z-16)));
  for (const l of linhas) l.setStyle({weight:ESTILO[l._k].w*f});
  if (z>=16) { faixas.addTo(map); faixas.eachLayer(l => l.setStyle({weight:Math.max(1,.9*f)})); } else faixas.remove();
}

/* nome das ruas, deitado ao longo da rua */
const rotulos = L.layerGroup();
(function(){
  const melhor = new Map();
  for (const [ni,k,f] of M.ruas) {
    const n = M.nomes[ni]; if (!n || k>2) continue;
    let comp = 0; for (let i=0;i+3<f.length;i+=2) comp += Math.hypot((f[i+2]-f[i])*KY/1e5,(f[i+3]-f[i+1])*KX/1e5);
    if (!melhor.has(n) || melhor.get(n).comp < comp) melhor.set(n,{f,comp});
  }
  for (const [n,{f,comp}] of melhor) {
    if (comp < 90) continue;
    let alvo = comp/2, acc = 0;
    for (let i=0;i+3<f.length;i+=2) {
      const dy=(f[i+2]-f[i])*KY/1e5, dx=(f[i+3]-f[i+1])*KX/1e5, s=Math.hypot(dx,dy);
      if (acc+s >= alvo) {
        const t=(alvo-acc)/(s||1);
        let ang = Math.atan2(-dy,dx)*180/Math.PI; if (ang>90) ang-=180; if (ang<-90) ang+=180;
        const p = ll(f[i]+(f[i+2]-f[i])*t, f[i+1]+(f[i+3]-f[i+1])*t);
        const curto = n.replace(/^Rua /,'').replace(/^Avenida /,'Av. ');
        L.marker(p,{interactive:false,keyboard:false,icon:L.divIcon({className:'rotulo',iconSize:[0,0],
          html:'<span style="transform:rotate('+ang.toFixed(1)+'deg) translate(-50%,-50%)">'+esc(curto)+'</span>'})}).addTo(rotulos);
        break;
      }
      acc += s;
    }
  }
  for (const [tipo,nome,lat,lon] of M.pois)
    L.marker([lat,lon],{interactive:false,keyboard:false,icon:L.divIcon({className:'poi',iconSize:[0,0],html:'<span>'+esc(nome.replace('Escola Estadual','E. E.'))+'</span>'})}).addTo(rotulos);
})();
function verRotulos(){ if (map.getZoom()>=17) rotulos.addTo(map); else rotulos.remove(); }
map.on('zoomend', () => { engrossar(); verRotulos(); });
engrossar(); verRotulos();

function ruaPerto(lat,lon){
  const py=(lat-M.lat0)*KY, px=(lon-M.lon0)*KX;
  let nome='', d=1e9;
  for (const [ni,k,f] of M.ruas) {
    const n = M.nomes[ni]; if (!n) continue;
    for (let i=0;i+3<f.length;i+=2) {
      const ay=f[i]*KY/1e5, ax=f[i+1]*KX/1e5, by=f[i+2]*KY/1e5, bx=f[i+3]*KX/1e5;
      const vx=bx-ax, vy=by-ay, L2=vx*vx+vy*vy||1;
      const t=Math.max(0,Math.min(1,((px-ax)*vx+(py-ay)*vy)/L2));
      const dd=Math.hypot(px-(ax+t*vx), py-(ay+t*vy));
      if (dd<d) { d=dd; nome=n; }
    }
  }
  let perto='', dp=220;
  for (const [tipo,n,la,lo] of M.pois) { const dd=Math.hypot((la-lat)*KY,(lo-lon)*KX); if (dd<dp) { dp=dd; perto=n; } }
  return {rua: d<120 ? nome : 'Área rural', perto};
}
function meioDaRua(nome){
  let melhor=null;
  for (const [ni,k,f] of M.ruas) if (M.nomes[ni]===nome && (!melhor || f.length>melhor.length)) melhor=f;
  if (!melhor) return null;
  const i = Math.floor(melhor.length/4)*2;
  return ll(melhor[i],melhor[i+1]);
}

/* ---------- Guarda ----------
   'db': versão de testes da equipe. 'local': teste, só neste aparelho.
   Fotos ficam separadas das placas: quem marcou e o dono do mapa veem; o público só depois da aprovação. */
const Loja = {modo:'local', db:null, uid:null, podeEscrever:true, dono:false, editor:false, carregou:false,
  recs:new Map(), apoios:new Map(), estado:{fotos:{}}, estadoExiste:false};
const guardado = (k, padrao) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : padrao; } catch(e) { return padrao; } };
const guardar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch(e) {} };
let fila = Promise.resolve();
const enfileirar = fn => (fila = fila.then(fn).catch(e => { console.error(e); avisar(e && e.code==='quota_exceeded' ? 'O mapa está cheio. Avise quem cuida dele.' : 'Não deu pra salvar. Tente de novo.'); }));

function lerLocal(){
  Loja.recs = new Map(guardado('rdo-recs', []).map(x => [x.id,x]));
  Loja.apoios = new Map([['eu', guardado('rdo-apoios', {r:{}})]]);
  Loja.estado = guardado('rdo-estado', {fotos:{}});
  Loja.uid='eu'; Loja.dono=true; Loja.editor=true; Loja.carregou=true;
}
function gravarLocal(){
  guardar('rdo-recs', [...Loja.recs.values()]); guardar('rdo-apoios', Loja.apoios.get('eu')||{r:{}}); guardar('rdo-estado', Loja.estado);
}

async function conectar(){
  const cl = window.claude;
  if (!cl || !cl.use) return;
  const [db,user] = await Promise.all([cl.use('db'),cl.use('user')]);
  if (!db) { mostrarAviso('Você está vendo o mapa. Para marcar problemas, entre com sua conta pelo link que te mandaram.'); Loja.podeEscrever=false; render(); return; }
  Loja.modo='db'; Loja.db=db; Loja.recs=new Map(); Loja.apoios=new Map(); Loja.estado={fotos:{}}; Loja.carregou=false; Fotos.cache.clear();
  perguntaCard.hidden = true;
  if (user) {
    const [id,dono,editor,pode] = await Promise.all([user.id(),user.isOwner(),user.canEdit(),user.can('data.write')]);
    Loja.uid=id; Loja.dono=dono; Loja.editor=dono||editor; Loja.podeEscrever = pode!==false && !!id;
  } else { Loja.podeEscrever=false; Loja.dono=false; Loja.editor=false; }
  esconderAviso();
  if (!Loja.podeEscrever) mostrarAviso('Você pode ver e copiar tudo. Para marcar problemas, peça acesso de participante a quem te mandou o link.');
  document.getElementById('abaPainel').hidden = !Loja.dono;
  db.collection('reclamacoes').limit(1000).onSnapshot(s => {
    Loja.recs = new Map(s.docs.map(d => [d.id, Object.assign({id:d.id}, d.data())]));
    const primeira = !Loja.carregou; Loja.carregou = true; render(); if (primeira && !abrirDoLink() && !novidades()) perguntarAutor();
  }, e => console.error(e));
  db.collection('apoios').limit(1000).onSnapshot(s => { Loja.apoios = new Map(s.docs.map(d => [d.id, d.data()])); render(); }, e => console.error(e));
  db.doc('moderacao/estado').onSnapshot(s => { Loja.estadoExiste = s.exists; Loja.estado = Object.assign({fotos:{}}, s.exists ? s.data() : {}); render(); }, e => console.error(e));
  render();
}

function criar(r){
  r.criado = Date.now(); r.autor = Loja.uid;
  if (Loja.modo==='nuvem') return Nuvem.criar(r);
  if (Loja.modo==='db') return enfileirar(async () => { const ref = await Loja.db.collection('reclamacoes').add(r); r.id = ref.id; }).then(() => r.id);
  r.id = 'r'+Date.now().toString(36);
  if (r.texto) { const pend = guardado('rdo-textos-pendentes', {}); pend[r.id] = r.texto; guardar('rdo-textos-pendentes', pend); r.texto = ''; }
  Loja.recs.set(r.id,r); gravarLocal(); render(); return Promise.resolve(r.id);
}
function atualizar(id, campos){
  const r = Loja.recs.get(id); if (!r) return Promise.resolve();
  if (Loja.modo==='nuvem') return Nuvem.atualizar(id, campos);
  if (Loja.modo==='db') return enfileirar(() => Loja.db.doc('reclamacoes/'+id).update(campos));
  Object.assign(r, campos); gravarLocal(); render(); return Promise.resolve();
}
function apagar(id){
  if (Loja.modo==='nuvem') return Nuvem.apagar(id);
  if (Loja.modo==='db') return enfileirar(() => Loja.db.doc('reclamacoes/'+id).delete());
  Loja.recs.delete(id); gravarLocal(); render(); return Promise.resolve();
}
const meuApoio = () => Object.assign({r:{}}, Loja.apoios.get(Loja.uid)||{});
const meuVoto = id => Loja.modo==='nuvem' ? (Nuvem.meus[id] || '') : ((meuApoio().r||{})[id] || '');
function apoiar(id, tipo){
  if (Loja.modo==='nuvem') return Nuvem.apoiar(id, tipo);
  const r = Object.assign({}, meuApoio().r);
  if (r[id]===tipo) delete r[id]; else r[id]=tipo;
  const novo = {r};
  Loja.apoios.set(Loja.uid, novo);
  const rec = Loja.recs.get(id);
  if (rec && r[id]==='ve') atualizar(id, {visto:Date.now()});
  if (rec && r[id]==='ok' && !rec.resolvido && situacao(rec).ok>=2) atualizar(id, {resolvido:Date.now()});
  render();
  if (Loja.modo==='db') return enfileirar(() => Loja.db.doc('apoios/'+Loja.uid).set(novo));
  gravarLocal(); return Promise.resolve();
}

/* foto só entra na página se for JPEG em base64 puro: nada de aspas ou código escondido no texto (protege o Painel da equipe) */
const fotoOk = f => typeof f==='string' && f.length <= 200000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(f);
const Fotos = {
  cache: new Map(),
  async enviar(chave, reclamacao, tipo, foto){
    if (Loja.modo==='nuvem') await Nuvem.enviarFoto(chave, reclamacao, tipo, foto);
    else if (Loja.modo==='db') {
      const uid = Loja.uid;
      await Loja.db.doc('fotos/'+uid).set({em:Date.now()});
      await Loja.db.doc('fotos/'+uid+'/itens/'+chave).set({foto, reclamacao, tipo, criado:Date.now()});
    } else {
      const f = guardado('rdo-fotos', {}); f[chave] = {foto, reclamacao, tipo, autor:'eu', criado:Date.now()}; guardar('rdo-fotos', f);
    }
    this.cache.set(chave, foto);
  },
  async ler(chave, autor){
    if (this.cache.has(chave)) return this.cache.get(chave);
    let foto = null;
    try {
      if (Loja.modo==='nuvem') foto = await Nuvem.lerFoto(chave, autor);
      else if (Loja.modo!=='db') { const x = guardado('rdo-fotos', {})[chave]; foto = x ? x.foto : null; }
      else if (Loja.estado.fotos[chave]==='ok') { const s = await Loja.db.doc('fotosPublicas/'+chave).get(); foto = s.exists ? s.data().foto : null; }
      else if (autor===Loja.uid || Loja.dono) { const s = await Loja.db.doc('fotos/'+autor+'/itens/'+chave).get(); foto = s.exists ? s.data().foto : null; }
    } catch(e) {   /* falhou a rede: fica sem foto só por 30 s, depois tenta de novo (antes ficava sem foto até recarregar a página) */
      console.error(e); this.cache.set(chave, null); setTimeout(() => { if (this.cache.get(chave)===null) this.cache.delete(chave); }, 30000); return null;
    }
    if (!fotoOk(foto)) foto = null;
    this.cache.set(chave, foto); return foto;
  },
  async pendentes(){
    if (Loja.modo==='nuvem') return Nuvem.pendentes();
    const out = [];
    if (Loja.modo!=='db') {
      for (const [chave,x] of Object.entries(guardado('rdo-fotos', {}))) if (!Loja.estado.fotos[chave]) out.push(Object.assign({chave}, x));
      return out;
    }
    const donos = await Loja.db.collection('fotos').limit(1000).get();
    for (const d of donos.docs) {
      const itens = await Loja.db.collection('fotos/'+d.id+'/itens').limit(200).get();
      for (const i of itens.docs) if (!Loja.estado.fotos[i.id]) out.push(Object.assign({chave:i.id, autor:d.id}, i.data()));
    }
    return out;
  },
  async decidir(item, aprovar){
    const valor = aprovar ? 'ok' : 'nao';
    if (Loja.modo==='nuvem') { await Nuvem.decidir(item, aprovar); this.cache.delete(item.chave); return; }
    if (Loja.modo!=='db') {
      Loja.estado.fotos[item.chave] = valor;
      if (!aprovar) { const f = guardado('rdo-fotos', {}); delete f[item.chave]; guardar('rdo-fotos', f); }
      gravarLocal(); this.cache.delete(item.chave); render(); return;
    }
    const db = Loja.db;
    if (aprovar) await db.doc('fotosPublicas/'+item.chave).set({foto:item.foto, reclamacao:item.reclamacao});
    await db.doc('fotos/'+item.autor+'/itens/'+item.chave).delete();
    const ref = db.doc('moderacao/estado');
    if (Loja.estadoExiste) await ref.update({fotos:{[item.chave]:valor}}); else { await ref.set({fotos:Object.assign({}, Loja.estado.fotos, {[item.chave]:valor})}); Loja.estadoExiste = true; }
    this.cache.delete(item.chave);
  }
};

/* frases das placas: só aparecem depois de aprovadas (no modo de teste, a fila fica neste aparelho) */
const Frases = {
  async pendentes(){
    if (Loja.modo==='nuvem') return Nuvem.frasesPendentes();
    if (Loja.modo==='db') return [];
    return Object.entries(guardado('rdo-textos-pendentes', {})).map(([reclamacao,texto]) => ({reclamacao, texto}));
  },
  async decidir(item, aprovar){
    if (Loja.modo==='nuvem') return Nuvem.decidirFrase(item.reclamacao, aprovar);
    const pend = guardado('rdo-textos-pendentes', {}); delete pend[item.reclamacao]; guardar('rdo-textos-pendentes', pend);
    if (aprovar) await atualizar(item.reclamacao, {texto:item.texto});
  }
};

/* denúncias de placas: no site público vão pro banco; no modo de teste ficam neste aparelho */
const MOTIVOS = {falsa:'Informação falsa', ofensiva:'Ofensiva', repetida:'Repetida', outro:'Outro motivo'};
const Denuncias = {
  pode: () => Loja.modo==='nuvem' || Loja.modo==='local',
  async enviar(id, motivo, detalhe){
    if (Loja.modo==='nuvem') return Nuvem.denunciar(id, motivo, detalhe);
    const l = guardado('rdo-denuncias', []); l.push({reclamacao:id, motivo, detalhe, criado:Date.now()}); guardar('rdo-denuncias', l);
  },
  async ler(){
    if (Loja.modo==='nuvem') return Nuvem.denuncias();
    return {lista:guardado('rdo-denuncias', []), escondidos:{}};
  },
  async manter(id){
    if (Loja.modo==='nuvem') return Nuvem.manter(id);
    guardar('rdo-denuncias', guardado('rdo-denuncias', []).filter(x => x.reclamacao!==id));
  }
};

/* ---------- Banco público (Supabase) ----------
   Usado no site público quando o config.js tem as chaves. Os moradores só escrevem
   pelas funções do banco (criar_reclamacao, apoiar...), que conferem tudo; quem cuida do mapa entra com e-mail e senha.
   Cada aparelho tem um código secreto guardado no navegador; o banco guarda só a versão embaralhada (sha-256). */
const NUVEM = !!(CFG.supabaseUrl && CFG.supabaseChave && window.supabase);
async function sha256hex(t){
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2,'0')).join('');
}
const Nuvem = {
  sb: null, segredo: '', contagem: new Map(), meus: {},
  async iniciar(){
    this.sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseChave);
    let seg = guardado('rdo-segredo', '');
    if (!seg || seg.length < 20) { seg = [...crypto.getRandomValues(new Uint8Array(24))].map(x => x.toString(16).padStart(2,'0')).join(''); guardar('rdo-segredo', seg); }
    this.segredo = seg;
    Loja.modo = 'nuvem'; Loja.uid = await sha256hex(seg); Loja.podeEscrever = true; Loja.dono = false; Loja.editor = false;
    document.getElementById('abaPainel').hidden = true;
    Loja.recs = new Map(); Loja.apoios = new Map(); Loja.estado = {fotos:{}}; Loja.carregou = false; Fotos.cache.clear();
    const {data} = await this.sb.auth.getSession();
    if (data && data.session) await this.checarAdmin();
    /* site aberto com #painel no fim: agora que o banco respondeu, mostra o login (ou o painel, se já entrou) */
    if (location.hash==='#painel') irAba('painel');
    /* recarrega a cada minuto (só com o site na frente) e quando a pessoa volta pro site; registrado antes da 1ª carga, pra recuperar se ela falhar */
    setInterval(() => { if (!document.hidden) this.carregar().catch(e => console.error(e)); }, 60000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.carregar().catch(e => console.error(e)); });
    await this.primeiraCarga();
    Avisos.conferir().catch(e => console.error(e));
  },
  /* 1ª carga com nova tentativa (3G cai muito): espera 3 s, 6 s, 12 s... até 60 s */
  async primeiraCarga(){
    for (let espera = 3000; !Loja.carregou; espera = Math.min(espera*2, 60000)) {
      try { await this.carregar(); return; }
      catch (e) { console.error(e); Loja.falhou = true; render(); await new Promise(r => setTimeout(r, espera)); }
    }
  },
  rec(x){
    return {id:x.id, tipo:x.tipo, lat:x.lat, lon:x.lon, rua:x.rua||'', perto:x.perto||'', texto:x.texto||'',
      temFoto:!!x.tem_foto, temFotoDepois:!!x.tem_foto_depois, autor:x.autor || (this.minhas.has(x.id) ? Loja.uid : ''), criado:Date.parse(x.criado),
      visto:x.visto ? Date.parse(x.visto) : 0, resolvido:x.resolvido ? Date.parse(x.resolvido) : 0, resposta:x.resposta||null};
  },
  minhas: new Set(), seq: 0,
  /* colunas públicas da placa: o código do aparelho (autor) só vem pra equipe; o morador descobre as próprias por minhas_placas */
  COLUNAS: 'id,tipo,lat,lon,rua,perto,texto,tem_foto,tem_foto_depois,criado,visto,resolvido,resposta',
  async todasPlacas(){
    const cols = this.COLUNAS + (Loja.dono ? ',autor' : ''), out = [];
    for (let de = 0; ; de += 1000) {
      const {data,error} = await this.sb.from('reclamacoes').select(cols).order('criado',{ascending:false}).range(de, de+999);
      if (error) throw error;
      out.push(...data);
      if (data.length < 1000 || out.length >= 10000) return out;
    }
  },
  async carregar(){
    const sb = this.sb, seq = ++this.seq;
    const [r,c,f,v,m] = await Promise.all([
      this.todasPlacas().then(data => ({data}), error => ({error})),
      sb.from('contagem').select('*'),
      sb.from('fotos_publicas').select('chave'),
      sb.rpc('meus_votos', {p_segredo:this.segredo}),
      sb.rpc('minhas_placas', {p_segredo:this.segredo})
    ]);
    if (r.error) throw r.error;
    if (seq !== this.seq) return;  /* uma recarga mais nova já começou: esta resposta é velha */
    /* minhas_placas ainda não existe no banco (antes do supabase-correcoes.sql): o autor ainda vem na própria placa */
    if (!m.error) this.minhas = new Set((m.data||[]).map(x => typeof x==='object' ? (x.minhas_placas||x.id) : x));
    Loja.falhou = false;
    Loja.recs = new Map(r.data.map(x => [x.id, this.rec(x)]));
    this.contagem = new Map((c.data||[]).map(x => [x.reclamacao, {ve:+x.ve||0, ok:+x.ok||0}]));
    Loja.estado = {fotos:Object.fromEntries((f.data||[]).map(x => [x.chave,'ok']))};
    this.meus = Object.fromEntries((v.data||[]).map(x => [x.reclamacao, x.tipo]));
    const primeira = !Loja.carregou; Loja.carregou = true;
    render(); if (primeira && !abrirDoLink() && !novidades()) perguntarAutor();
  },
  erro(e){
    console.error(e);
    if (e && typeof e==='object') e.mostrado = true;   /* quem chamou não repete outro aviso por cima */
    const m = String(e && e.message || '');
    if (m.includes('bloqueado')) return avisar('Este aparelho foi bloqueado por quem cuida do mapa.');
    /* mensagens do banco (supabase-correcoes.sql) traduzidas pro morador */
    const tabela = [
      ['desta conexão', 'Muitos pedidos saindo desta internet agora. Tente daqui a pouco.'],
      ['na cidade agora', 'Muita gente marcando ao mesmo tempo. Tente daqui a pouco.'],
      ['6 fotos', 'Você mandou muitas fotos nesta hora. Tente mais tarde.'],
      ['foto em conferencia', 'Já tem uma foto do conserto esperando a equipe conferir.'],
      ['foto inválida', 'Essa foto não deu certo. Tente outra.'],
      ['própria placa', 'Quem marcou não confirma a própria placa: peça pra um vizinho.'],
      ['celulares demais', 'Este aparelho já recebe avisos em muitos celulares.'],
      ['aviso inválid', 'Não deu pra ligar os avisos neste celular.'],
      ['limite', 'Você já marcou 5 problemas nesta hora. Tente mais tarde.']
    ];
    const achou = tabela.find(([k]) => m.includes(k));
    avisar(achou ? achou[1] : 'Não deu pra salvar. Confira a internet e tente de novo.');
  },
  /* o banco marca tem_foto sozinho quando a foto chega (enviar_foto); aqui vai sempre false, pra placa não ficar "foto em conferência" sem foto */
  async criar(r){
    const {data,error} = await this.sb.rpc('criar_reclamacao', {p_tipo:r.tipo, p_lat:r.lat, p_lon:r.lon, p_rua:r.rua, p_perto:r.perto, p_texto:r.texto, p_tem_foto:false, p_segredo:this.segredo});
    if (error) { this.erro(error); return null; }
    this.minhas.add(data);
    return data;
  },
  async atualizar(id, campos){
    let res;
    if (Loja.dono) {
      const m = {};
      if ('resolvido' in campos) m.resolvido = campos.resolvido ? new Date(campos.resolvido).toISOString() : null;
      if ('visto' in campos) m.visto = new Date(campos.visto).toISOString();
      if ('resposta' in campos) m.resposta = campos.resposta;
      if (!Object.keys(m).length) return;
      res = await this.sb.from('reclamacoes').update(m).eq('id', id);
    }
    else if ('resolvido' in campos) res = await this.sb.rpc('confirmar_conserto', {p_id:id, p_segredo:this.segredo});
    else if ('visto' in campos) res = await this.sb.rpc('ainda_esta', {p_id:id, p_segredo:this.segredo});
    else return; /* foto do conserto: o banco já marca quando a foto chega */
    if (res.error) { this.erro(res.error); throw res.error; }   /* quem chamou não mostra "deu certo" */
    await this.carregar().catch(e => console.error(e));
  },
  /* quem marcou apaga a própria placa; o banco confere pelo código do aparelho */
  async apagarMinha(id){ const {data,error} = await this.sb.rpc('apagar_minha_placa', {p_id:id, p_segredo:this.segredo}); if (error) throw error; await this.carregar().catch(e => console.error(e)); return !!data; },
  async apagar(id){
    const {error} = await this.sb.from('reclamacoes').delete().eq('id', id);
    if (error) { this.erro(error); throw error; }
    await this.carregar().catch(e => console.error(e));
  },
  async apoiar(id, tipo){
    const {error} = await this.sb.rpc('apoiar', {p_id:id, p_segredo:this.segredo, p_tipo:tipo});
    if (error) { this.erro(error); throw error; }
    await this.carregar().catch(e => console.error(e));
  },
  async enviarFoto(chave, reclamacao, tipo, foto){
    const {error} = await this.sb.rpc('enviar_foto', {p_id:reclamacao, p_tipo:tipo, p_foto:foto, p_segredo:this.segredo});
    if (error) throw error;
    const minhas = guardado('rdo-minhas-fotos', {}); minhas[chave] = foto;
    const chaves = Object.keys(minhas); if (chaves.length > 6) delete minhas[chaves[0]];
    guardar('rdo-minhas-fotos', minhas);
  },
  async lerFoto(chave, autor){
    /* erro de rede: lança, pra foto não ficar guardada como "não tem" */
    if (Loja.estado.fotos[chave]==='ok') { const {data,error} = await this.sb.from('fotos_publicas').select('foto').eq('chave', chave).maybeSingle(); if (error) throw error; return data ? data.foto : null; }
    if (Loja.dono) { const {data,error} = await this.sb.from('fotos_pendentes').select('foto').eq('chave', chave).maybeSingle(); if (error) throw error; return data ? data.foto : null; }
    if (autor===Loja.uid) return guardado('rdo-minhas-fotos', {})[chave] || null;
    return null;
  },
  async pendentes(){
    const {data,error} = await this.sb.from('fotos_pendentes').select('chave,reclamacao,tipo,foto,autor').order('criado');
    if (error) throw error;
    return data || [];
  },
  async decidir(item, aprovar){
    if (aprovar) { const {error} = await this.sb.from('fotos_publicas').upsert({chave:item.chave, reclamacao:item.reclamacao, foto:item.foto}); if (error) throw error; }
    else { const campo = item.tipo==='depois' ? 'tem_foto_depois' : 'tem_foto'; await this.sb.from('reclamacoes').update({[campo]:false}).eq('id', item.reclamacao); }
    const {error} = await this.sb.from('fotos_pendentes').delete().eq('chave', item.chave);
    if (error) throw error;
    await this.carregar().catch(e => console.error(e));
  },
  async checarAdmin(){
    let {data, error} = await this.sb.rpc('meu_papel');
    if (error) { const r = await this.sb.rpc('sou_admin'); data = r.data ? 'dono' : null; }  /* antes de rodar o supabase-painel.sql */
    Loja.papel = data || '';
    Loja.dono = Loja.editor = !!data;
    const s = await this.sb.auth.getUser(); Loja.email = (s.data && s.data.user && s.data.user.email) || '';
    document.getElementById('abaPainel').hidden = !Loja.dono;
    return Loja.dono;
  },
  async equipe(){ const {data,error} = await this.sb.from('admins').select('email,papel,criado').order('criado'); if (error) throw error; return data||[]; },
  async adicionarModerador(email){ const {error} = await this.sb.from('admins').insert({email:email.toLowerCase(), papel:'moderador'}); if (error) throw error; },
  async removerModerador(email){ const {error} = await this.sb.from('admins').delete().eq('email', email); if (error) throw error; },
  async bloquear(autor, motivo){ const {error} = await this.sb.from('bloqueios').upsert({autor, motivo:(motivo||'').slice(0,200)}); if (error) throw error; },
  async desbloquear(autor){ const {error} = await this.sb.from('bloqueios').delete().eq('autor', autor); if (error) throw error; },
  async frasesPendentes(){ const {data,error} = await this.sb.from('textos_pendentes').select('reclamacao,texto').order('criado'); if (error) throw error; return data||[]; },
  async decidirFrase(id, aprovar){ const {error} = await this.sb.rpc(aprovar ? 'aprovar_frase' : 'recusar_frase', {p_id:id}); if (error) throw error; await this.carregar(); },
  async enviarPedido(tipo, mensagem, contato){ const {error} = await this.sb.rpc('enviar_pedido', {p_tipo:tipo, p_mensagem:mensagem, p_contato:contato||'', p_segredo:this.segredo}); if (error) throw error; },
  async meusPedidos(){ const {data,error} = await this.sb.rpc('meus_pedidos', {p_segredo:this.segredo}); if (error) throw error; return data||[]; },
  async pedidos(){ const {data,error} = await this.sb.from('pedidos').select('id,criado,tipo,mensagem,contato,autor,resposta,respondido').order('criado',{ascending:false}).limit(100); if (error) throw error; return data||[]; },
  async responderPedido(id, resposta){ const {error} = await this.sb.from('pedidos').update({resposta, respondido:new Date().toISOString()}).eq('id', id); if (error) throw error; },
  async denunciar(id, motivo, detalhe){ const {error} = await this.sb.rpc('denunciar', {p_id:id, p_motivo:motivo, p_detalhe:detalhe||'', p_segredo:this.segredo}); if (error) throw error; },
  async denuncias(){
    const [d,t] = await Promise.all([this.sb.from('denuncias').select('reclamacao,motivo,detalhe,criado').order('criado',{ascending:false}), this.sb.from('textos_escondidos').select('reclamacao,texto')]);
    if (d.error) throw d.error;
    return {lista:(d.data||[]).map(x => Object.assign({}, x, {criado:Date.parse(x.criado)})), escondidos:Object.fromEntries((t.data||[]).map(x => [x.reclamacao, x.texto]))};
  },
  async manter(id){ const {error} = await this.sb.rpc('manter_placa', {p_id:id}); if (error) throw error; await this.carregar(); },
  async bloqueados(){ const {data,error} = await this.sb.from('bloqueios').select('autor,motivo,criado').order('criado',{ascending:false}); if (error) throw error; return data||[]; },
  async historico(){ const {data,error} = await this.sb.from('historico').select('quando,quem,acao,detalhe').order('quando',{ascending:false}).limit(400); if (error) throw error; return data||[]; },
  async entrar(email, senha){
    const {error} = await this.sb.auth.signInWithPassword({email, password:senha});
    if (error) { avisar('E-mail ou senha errados.'); return false; }
    if (!(await this.checarAdmin())) { await this.sb.auth.signOut(); avisar('Esse e-mail não está na lista de quem cuida do mapa.'); return false; }
    await this.carregar().catch(e => console.error(e));
    return true;
  },
  async sair(){ await this.sb.auth.signOut(); Loja.dono = Loja.editor = false; document.getElementById('abaPainel').hidden = true; render(); }
};

/* ---------- Contas ---------- */
function situacao(r){
  let ve=1, ok=0;
  if (r.exemplo) ve=r.ve;
  else if (Loja.modo==='nuvem') { const c = Nuvem.contagem.get(r.id) || {ve:0,ok:0}; ve = 1+c.ve; ok = c.ok; }
  else for (const [uid,a] of Loja.apoios) { if (uid===r.autor) continue; const v=a && a.r && a.r[r.id]; if (v==='ve') ve++; else if (v==='ok') ok++; }
  const feito = !!r.resolvido || ok>=2;
  const agora = Date.now();
  const dias = Math.max(0, Math.floor(((r.resolvido || agora) - r.criado)/DIA));
  const vida = Math.max(r.criado, r.visto||0, (r.resposta && r.resposta.em)||0);
  const sem = !feito && !r.exemplo && agora - vida > SEM_NOTICIA;
  return {ve, ok, feito, dias, sem, velho: !feito && !sem && dias>=30};
}
function exemplos(){
  const base = [['buraco','Avenida Rinópolis',41,6,'Buraco fundo perto da faixa de pedestre','agendado'],['luz','Rua Bahia',12,3,'Dois postes seguidos apagados',''],['lixo','Rua São Paulo',5,2,'Entulho de obra na calçada','']];
  const out=[];
  base.forEach(([tipo,rua,dias,ve,texto,resp],i) => { const p=meioDaRua(rua); if (p) out.push({id:'ex'+i,exemplo:true,tipo,rua,perto:'',texto,lat:p[0],lon:p[1],criado:Date.now()-dias*DIA,ve,resposta:resp?{status:resp,texto:'',em:Date.now()-2*DIA}:null}); });
  return out;
}
function todos(){
  const reais = [...Loja.recs.values()].filter(r => r && TIPOS[r.tipo] && isFinite(r.lat) && isFinite(r.lon) && isFinite(r.criado));
  /* enquanto o banco não respondeu, não mostra os exemplos (pareceria que a cidade está vazia) */
  const esperando = Loja.modo==='nuvem' && !Loja.carregou;
  return {reais, esperando, mostrados: reais.length ? reais : esperando ? [] : exemplos()};
}

/* ---------- Desenho ---------- */
const camada = L.layerGroup().addTo(map);
let filtro = 'abertos';
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
const diasTxt = d => d===0 ? 'hoje' : d===1 ? '1 dia' : d+' dias';
const mediaTxt = d => d===0 ? 'menos de 1 dia' : diasTxt(d);
const estadoClasse = s => s.feito ? 'feito' : s.sem ? 'sem' : s.velho ? 'velho' : '';
function pinoHtml(r,s,comDias){
  const rotulo = s.feito ? 'OK' : s.sem ? '?' : s.dias ? s.dias+'d' : 'hoje';
  return '<div class="pino '+estadoClasse(s)+(r.exemplo?' exemplo':'')+(r.resposta&&!s.feito?' oficial':'')+'">'+svg(r.tipo,2.4)+(comDias?'<span class="dias">'+rotulo+'</span>':'')+'</div>';
}
let animou = false;
function contar(el, valor){
  el.textContent = valor.toLocaleString('pt-BR');
  if (animou || matchMedia('(prefers-reduced-motion: reduce)').matches || !valor || document.hidden) return;
  const t0 = performance.now();
  const passo = t => { const k = Math.min(1,(t-t0)/700), v = Math.round(valor*(1-Math.pow(1-k,3))); el.textContent = v.toLocaleString('pt-BR'); if (k<1) requestAnimationFrame(passo); };
  requestAnimationFrame(passo);
}
function numeros(){
  const {reais} = todos();
  const sit = new Map(reais.map(r => [r.id, situacao(r)]));
  const abertos = reais.filter(r => { const s=sit.get(r.id); return !s.feito && !s.sem; });
  return {reais, sit, abertos,
    dias: abertos.reduce((t,r) => t+sit.get(r.id).dias, 0),
    feitos: reais.filter(r => sit.get(r.id).feito),
    sem: reais.filter(r => sit.get(r.id).sem)};
}

function render(){
  const {reais, mostrados, esperando} = todos();
  const sit = new Map(mostrados.map(r => [r.id, situacao(r)]));
  const n = numeros();
  contar(document.getElementById('nAbertos'), n.abertos.length);
  contar(document.getElementById('nFeitos'), n.feitos.length);
  /* tempo médio de conserto e outros números da cidade (só marcações reais) */
  const comData = n.feitos.filter(r => r.resolvido);
  const media = comData.length ? Math.round(comData.reduce((t,r) => t+(r.resolvido-r.criado), 0)/comData.length/DIA) : null;
  document.getElementById('nMedia').textContent = media===null ? '–' : media;
  document.getElementById('nFeitos').parentElement.hidden = !n.feitos.length;
  document.getElementById('nMedia').parentElement.hidden = media===null;
  const total = n.reais.length, porTipo = {};
  n.reais.forEach(r => porTipo[r.tipo] = (porTipo[r.tipo]||0)+1);
  const topTipo = Object.entries(porTipo).sort((a,b) => b[1]-a[1])[0];
  const maisAntigo = n.abertos.reduce((m,r) => Math.max(m, n.sit.get(r.id).dias), 0);
  const confirmacoes = n.reais.reduce((t,r) => t + n.sit.get(r.id).ve - 1, 0);
  document.getElementById('numerosCidade').innerHTML = !total
    ? '<p class="vazio" style="grid-column:1/-1">Os números aparecem quando os moradores começarem a marcar.</p>'
    : [media!==null && [mediaTxt(media), 'tempo médio até o conserto ('+comData.length+(comData.length===1?' conserto)':' consertos)')],
       n.feitos.length && [Math.round(n.feitos.length/total*100)+'%', n.feitos.length+' de '+total+' problemas já consertados'],
       n.abertos.length && [diasTxt(maisAntigo), 'o problema aberto mais antigo'],
       [TIPOS[topTipo[0]].nome, 'o problema mais marcado ('+topTipo[1]+')'],
       confirmacoes && [confirmacoes, 'vezes que um vizinho confirmou um problema'],
       n.sem.length && [n.sem.length, 'placas sem notícia há mais de 90 dias']
      ].filter(Boolean).map(([v,t]) => '<div><b>'+v+'</b><span>'+t+'</span></div>').join('');
  if (reais.length) animou = true;

  camada.clearLayers();
  for (const r of mostrados) {
    const s = sit.get(r.id), tam = Math.round(40 + Math.min(s.ve,12)*2.4);
    L.marker([r.lat,r.lon],{title:TIPOS[r.tipo].nome+' · '+(r.rua||''),zIndexOffset:(s.feito||s.sem)?-100:s.ve*10,
      icon:L.divIcon({className:'pino-wrap',iconSize:[tam,tam],iconAnchor:[tam/2,tam/2],html:pinoHtml(r,s,true)})})
      .on('click', () => { if (marcando) map.panBy(map.latLngToContainerPoint([r.lat,r.lon]).subtract(map.latLngToContainerPoint(pontoDoAlfinete()))); else abrir(r.id); }).addTo(camada);
  }

  /* o problema aberto mais antigo, em destaque na lista e na tela de entrada */
  const antigo = n.abertos.slice().sort((a,b) => a.criado-b.criado)[0];
  const dAntigo = antigo ? n.sit.get(antigo.id).dias : 0;
  document.getElementById('campea').innerHTML = antigo && dAntigo>=1 ? '<button class="campea" type="button" data-id="'+esc(antigo.id)+'"><span class="medalha">'+dAntigo+'</span><div><span class="miudo">'+(dAntigo===1?'dia':'dias')+' esperando: o problema mais antigo sem conserto</span><b>'+esc(TIPOS[antigo.tipo].nome)+' · '+esc(antigo.rua||'')+'</b></div></button>' : '';
  const boasAntigo = document.getElementById('boasAntigo');
  boasAntigo.hidden = !(antigo && dAntigo>=1);
  if (!boasAntigo.hidden) { boasAntigo.dataset.id = antigo.id; boasAntigo.innerHTML = '<span class="ba-rot">O mais antigo</span><span><b>'+esc(TIPOS[antigo.tipo].nome)+'</b> na '+esc(antigo.rua||'cidade')+', há '+diasTxt(dAntigo)+'</span><span class="ba-ver">Ver no mapa →</span>'; }

  /* ranking de ruas (só marcações reais) */
  const ruas = new Map();
  for (const r of n.reais) {
    if (!r.rua || r.rua==='Área rural') continue;
    const x = ruas.get(r.rua) || {abertos:0, dias:0, feitos:0}, st = n.sit.get(r.id);
    if (st.feito) x.feitos++; else if (!st.sem) { x.abertos++; x.dias += st.dias; }
    ruas.set(r.rua, x);
  }
  const linhaRua = (nm,i,num,sub) => '<li><button type="button" data-rua="'+esc(nm)+'"><span class="pos">'+(i+1)+'</span><span class="nm">'+esc(nm)+'<small>'+sub+'</small></span><b>'+num+'</b></button></li>';
  const piores = [...ruas].filter(([,x]) => x.abertos).sort((a,b) => b[1].abertos-a[1].abertos || b[1].dias-a[1].dias).slice(0,5);
  const melhores = [...ruas].filter(([,x]) => x.feitos).sort((a,b) => b[1].feitos-a[1].feitos).slice(0,3);
  document.getElementById('rankingRuas').innerHTML =
    (piores.length ? '<h3>Ruas com mais problemas abertos</h3><ol class="ranking">'+piores.map(([nm,x],i) => linhaRua(nm,i,x.abertos,(x.abertos===1?'1 problema':x.abertos+' problemas')+' · '+x.dias+' dias de espera somados')).join('')+'</ol>' : '')+
    (melhores.length ? '<h3>Ruas com mais consertos</h3><ol class="ranking verde">'+melhores.map(([nm,x],i) => linhaRua(nm,i,x.feitos,x.feitos===1?'1 conserto':x.feitos+' consertos')).join('')+'</ol>' : '');

  const conta = {abertos:0, feitos:0, sem:0, sigo:0};
  const base = reais.length ? reais : mostrados;
  const grupo = r => { const s=sit.get(r.id); return s.feito ? 'feitos' : s.sem ? 'sem' : 'abertos'; };
  base.forEach(r => { conta[grupo(r)]++; if (sigo(r.id)) conta.sigo++; });
  if (filtro!=='abertos' && !conta[filtro]) filtro='abertos';
  /* só aparecem as opções que têm alguma placa; com uma opção só, o filtro nem aparece */
  const opcoes = [['abertos','Abertos'],['feitos','Consertados'],['sem','Sem notícia'],['sigo','Acompanho']].filter(([k]) => k==='abertos' || conta[k]);
  document.getElementById('filtro').innerHTML = opcoes.length < 2 ? '' : opcoes
    .map(([k,t]) => '<button class="chip" type="button" data-filtro="'+k+'" aria-pressed="'+(filtro===k)+'">'+t+' '+conta[k]+'</button>').join('');
  const vis = base.filter(r => filtro==='sigo' ? sigo(r.id) : grupo(r)===filtro).sort((a,b) => { const x=sit.get(a.id), y=sit.get(b.id); return (y.ve*4+y.dias) - (x.ve*4+x.dias); });
  document.getElementById('tituloLista').textContent = reais.length || esperando ? 'Esperando conserto agora' : 'Assim vai ficar o mapa';
  document.getElementById('nVitoria').textContent = n.feitos.length;
  document.getElementById('btnVitrine').hidden = !n.feitos.length;
  resumoGaveta = esperando ? (Loja.falhou ? 'Sem conexão. Tentando de novo…' : 'Carregando as placas…') : reais.length ? (n.abertos.length===1 ? '1 problema esperando conserto' : n.abertos.length+' problemas esperando conserto') : 'Ver a lista (3 exemplos)';
  if (!app.classList.contains('expandido')) gaveta(false);
  document.getElementById('boasNum').hidden = !n.dias;
  document.getElementById('boasDias').textContent = n.dias.toLocaleString('pt-BR');
  if (!fundoVitrine.hidden) desenharVitrine();
  const lista = document.getElementById('lista');
  if (esperando) lista.innerHTML = '<p class="vazio">'+(Loja.falhou ? 'Não deu pra falar com o mapa agora. Tentando de novo sozinho…' : 'Carregando as placas…')+'</p>';
  else if (!reais.length && filtro==='abertos') lista.innerHTML = '<p class="vazio" style="margin-bottom:10px">Ninguém marcou nada ainda. As 3 placas tracejadas são <b>exemplos</b>. Toque em <b>Marcar problema</b> e seja o primeiro.</p>' + listaHtml(vis, sit);
  else if (!vis.length) lista.innerHTML = '<p class="vazio">'+(filtro==='feitos' ? 'Nenhum conserto confirmado ainda.' : 'Nenhum problema aberto. Que bom!')+'</p>';
  else lista.innerHTML = listaHtml(vis, sit);

  montarOficio(n);
  document.getElementById('btnMarcar').disabled = !Loja.podeEscrever;
  if (Loja.dono) atualizarPainelResumo(n);
  if (abertoId && !consertoAberto && !folhaVer.contains(document.activeElement)) desenharDetalhe(abertoId);
}
function listaHtml(v, sit){
  return '<div class="lista">' + v.map(r => { const s=sit.get(r.id);
    const selos = (r.exemplo?'<span class="selo exemplo">exemplo</span>':'')+(sigo(r.id)?'<span class="selo exemplo">acompanho</span>':'')+(r.resposta&&!s.feito?'<span class="selo oficial">'+esc(RESPOSTAS[r.resposta.status]||'')+'</span>':'');
    const numero = s.feito ? '<b>OK</b><small>consertado</small>' : s.sem ? '<b>?</b><small>sem notícia</small>' : (s.dias ? '<b>'+s.dias+'</b><small>'+(s.dias===1?'dia':'dias')+'</small>' : '<b>hoje</b><small>marcado</small>');
    return '<button class="item '+estadoClasse(s)+(r.exemplo?' ex':'')+'" type="button" data-id="'+esc(r.id)+'">'+pinoHtml(r,s,false)+
      '<span class="info"><b>'+esc(TIPOS[r.tipo].nome)+'</b><span class="onde">'+esc(r.rua||'')+(r.perto?' · perto de '+esc(r.perto):'')+'</span>'+
      '<span class="gente">'+(selos ? selos+' ' : '')+s.ve+(s.ve===1?' pessoa viu':' pessoas viram')+'</span></span>'+
      '<span class="quanto">'+numero+'</span></button>';
  }).join('') + '</div>';
}
document.getElementById('filtro').addEventListener('click', e => { const b=e.target.closest('[data-filtro]'); if (b) { filtro=b.dataset.filtro; render(); } });
function irPlaca(id){
  const r = todos().mostrados.find(x => x.id===id); if (!r) return;
  if (innerWidth < 820) gaveta(false);
  map.flyTo([r.lat,r.lon], Math.max(map.getZoom(),17), {duration:.6});
  abrir(r.id);
}
for (const id of ['lista','campea']) document.getElementById(id).addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) irPlaca(b.dataset.id); });
document.getElementById('rankingRuas').addEventListener('click', e => {
  const b = e.target.closest('[data-rua]'); if (!b) return;
  if (innerWidth < 820) gaveta(false);
  irParaRua(b.dataset.rua);
});

/* ---------- Detalhe ---------- */
let abertoId = null, armadoApagar = false, consertoAberto = null, consertoFoto = '', respostaRascunho = null;
let denunciaAberta = null, denunciaMotivo = '', denunciaTexto = '';
const fundoVer = document.getElementById('fundoVer'), folhaVer = document.getElementById('folhaVer');
function abrir(id){ abertoId=id; armadoApagar=false; redesAbertas=null; denunciaAberta=null; historicoAberto=false; consertoAberto=null; consertoFoto=''; respostaRascunho=null; desenharDetalhe(id); fundoVer.hidden=false; }
function fecharVer(){ fundoVer.hidden=true; abertoId=null; consertoAberto=null; }
fundoVer.addEventListener('click', e => { if (e.target===fundoVer) fecharVer(); });
const linkPlaca = r => r.exemplo ? LINK : LINK+'#p-'+r.id;
function textoZap(r,s){
  const t = TIPOS[r.tipo], onde = (r.rua||'cidade')+(r.perto?', perto de '+r.perto:'');
  if (s.feito) return 'CONSERTADO: '+t.nome.toLowerCase()+' na '+onde+'. Levou '+diasTxt(s.dias)+' depois que os moradores marcaram no mapa. Reclamar funciona. Veja: '+linkPlaca(r);
  return diasTxt(s.dias).toUpperCase()+' SEM CONSERTO: '+t.nome.toLowerCase()+' na '+onde+'. '+s.ve+(s.ve===1?' morador já confirmou.':' moradores já confirmaram.')+
    (r.texto ? ' "'+r.texto+'"' : '')+' Quem resolve: Prefeitura de Rinópolis, (18) 3583-1321.'+(s.dias>=30?' Até quando?':'')+' Veja no mapa: '+linkPlaca(r);
}
/* compartilhar: no celular abre a lista do próprio aparelho (Instagram, Facebook...); no computador, os links */
const textoSemLink = t => t.replace(/ Veja( no mapa| o antes e depois)?: \S+$/, '');
function compartilhar(texto, link){
  if (!navigator.share) return false;
  navigator.share({title:'Rinópolis de Olho', text:texto, url:link}).catch(() => {});
  return true;
}
const redesHtml = (texto, link) => '<div class="redes">'+[
  ['Facebook','https://www.facebook.com/sharer/sharer.php?u='+encodeURIComponent(link)],
  ['X (Twitter)','https://twitter.com/intent/tweet?text='+encodeURIComponent(texto)+'&url='+encodeURIComponent(link)],
  ['Telegram','https://t.me/share/url?url='+encodeURIComponent(link)+'&text='+encodeURIComponent(texto)]
].map(([nm,u]) => '<a class="chip" href="'+u+'" target="_blank" rel="noopener">'+nm+'</a>').join('')+'<button class="chip" type="button" data-acao="copiar">Copiar texto</button></div>';
let redesAbertas = null;

/* acompanhar placa: fica guardado só neste aparelho */
const seguidas = () => guardado('rdo-sigo', {});
const sigo = id => !!seguidas()[id];
function seguir(id, liga){
  const t = seguidas();
  if (liga) { const r = Loja.recs.get(id); t[id] = {feito: r ? situacao(r).feito : false, resp: (r && r.resposta && r.resposta.status) || ''}; }
  else delete t[id];
  guardar('rdo-sigo', t);
  Avisos.placas(liga ? [id] : [], liga ? null : id);
  if (liga) oferecerAviso();
}
/* ao abrir o site, avisa o que mudou nas placas acompanhadas */
let novidadeId = null;
function novidades(){
  const t = seguidas(), achados = [];
  for (const id of Object.keys(t)) {
    const r = Loja.recs.get(id);
    if (!r) { delete t[id]; continue; }
    const st = situacao(r), resp = (r.resposta && r.resposta.status) || '', onde = (r.rua||'cidade');
    if (st.feito && !t[id].feito) achados.push({id, titulo:'Consertaram!', txt:TIPOS[r.tipo].nome+' na '+onde+', que você acompanha, foi consertado em '+diasTxt(st.dias)+'.'});
    else if (!st.feito && resp && resp!==t[id].resp) achados.push({id, titulo:'A prefeitura respondeu', txt:TIPOS[r.tipo].nome+' na '+onde+': '+(RESPOSTAS[resp]||'')+'.'});
    t[id] = {feito:st.feito, resp};
  }
  guardar('rdo-sigo', t);
  if (!achados.length) return false;
  achados.sort((x,y) => (y.titulo==='Consertaram!') - (x.titulo==='Consertaram!'));
  const a = achados[0]; novidadeId = a.id;
  perguntaCard.classList.remove('por-cima'); perguntaCard.innerHTML = '<b>'+esc(a.titulo)+'</b><p>'+esc(a.txt)+(achados.length>1 ? ' E mais '+(achados.length-1)+(achados.length===2?' novidade':' novidades')+' no filtro Acompanho.' : '')+'</p>'+
    '<div class="acoes"><button class="btn" type="button" data-n="ver">Ver a placa</button><button class="btn-leve" type="button" data-n="fecha">Fechar</button></div>';
  perguntaCard.hidden = false;
  return true;
}

function fotoBloco(r){
  const partes = [];
  for (const [chave,rot,cls,tem] of [[r.id,'Antes','',r.temFoto],[r.id+'_d','Depois','depois',r.temFotoDepois]]) {
    if (!tem || r.exemplo) continue;
    const decisao = Loja.estado.fotos[chave];
    const pode = decisao==='ok' || (decisao!=='nao' && (r.autor===Loja.uid || Loja.dono));
    if (!pode) { if (!decisao) partes.push('<p class="miudo">Foto '+rot.toLowerCase()+' em conferência.</p>'); continue; }
    if (!Fotos.cache.has(chave)) { Fotos.ler(chave, r.autor).then(() => { if (abertoId===r.id) desenharDetalhe(r.id); }); partes.push('<p class="miudo">Carregando foto…</p>'); continue; }
    const f = Fotos.cache.get(chave); if (!f) continue;
    partes.push('<figure class="'+cls+'"><img src="'+f+'" alt="Foto '+rot.toLowerCase()+' do problema"><figcaption>'+rot+(decisao==='ok'?'':' · em conferência')+'</figcaption></figure>');
  }
  return partes.length ? '<div class="fotos">'+partes.join('')+'</div>' : '';
}
/* linha do tempo da placa, montada com o que já está guardado */
let historicoAberto = false;
function linhaTempoHtml(r, s){
  const data = t => new Date(t).toLocaleDateString('pt-BR');
  const itens = [[r.criado, 'Marcada no mapa'+(r.temFoto ? ', com foto' : ''), '']];
  const semData = [];
  if (s.ve>1) semData.push([0, (s.ve-1)+(s.ve-1===1 ? ' vizinho confirmou que viu' : ' vizinhos confirmaram que viram'), '']);
  if (!s.feito && s.ok) semData.push([0, s.ok+(s.ok===1 ? ' pessoa disse' : ' pessoas disseram')+' que já consertaram', '']);
  const depois = [];
  if (r.visto && r.visto - r.criado > 36e5) depois.push([r.visto, 'Última vez que confirmaram que continua assim', '']);
  if (r.resposta && RESPOSTAS[r.resposta.status] && r.resposta.em) depois.push([r.resposta.em, RESPOSTAS[r.resposta.status]+(r.resposta.texto ? ': '+r.resposta.texto : ''), 'oficial']);
  if (r.resolvido) depois.push([r.resolvido, 'Consertada, depois de '+diasTxt(s.dias)+(r.temFotoDepois ? ', com foto do conserto' : ''), 'ok']);
  else if (s.feito) depois.push([Date.now(), 'Os moradores confirmaram o conserto', 'ok']);
  depois.sort((a,b) => a[0]-b[0]);
  const fim = s.feito ? [] : [[Date.now(), 'Hoje: '+diasTxt(s.dias)+' esperando conserto', '']];
  return '<details class="linha-tempo"'+(historicoAberto ? ' open' : '')+'><summary>Histórico desta placa</summary><ol>'+
    itens.concat(semData, depois, fim).map(([t,txt,c]) => '<li'+(c ? ' class="'+c+'"' : '')+'>'+esc(txt)+(t ? '<small>'+data(t)+'</small>' : '')+'</li>').join('')+'</ol></details>';
}
function fraseHtml(r){
  if (r.texto) return '<p>"'+esc(r.texto)+'"</p>';
  const minha = r.autor && r.autor===Loja.uid && guardado('rdo-meus-textos', {})[r.id];
  return minha ? '<p>"'+esc(minha)+'" <span class="selo exemplo">em conferência</span></p>' : '';
}
function denunciaHtml(r){
  if (guardado('rdo-denunciei', {})[r.id]) return '<p class="miudo">Você denunciou esta placa. A equipe vai conferir.</p>';
  if (denunciaAberta!==r.id) return '<button class="link denunciar" type="button" data-acao="denunciar">Denunciar: informação falsa, ofensiva ou repetida</button>';
  return '<div class="bloco"><b>O que tem de errado nesta placa?</b><div class="opcoes">'+
    Object.entries(MOTIVOS).map(([k,t]) => '<button class="chip" type="button" data-motivo="'+k+'" aria-pressed="'+(denunciaMotivo===k)+'">'+t+'</button>').join('')+'</div>'+
    '<input type="text" id="denunciaTexto" maxlength="200" placeholder="Conte em uma frase (se quiser)" value="'+esc(denunciaTexto)+'">'+
    '<div class="acoes"><button class="btn perigo" type="button" data-acao="enviaDenuncia">Enviar denúncia</button><button class="btn-leve" type="button" data-acao="cancelaDenuncia">Cancelar</button></div>'+
    '<p class="miudo">Só a equipe vê as denúncias, e ninguém fica sabendo quem denunciou.</p></div>';
}
function desenharDetalhe(id){
  const r = todos().mostrados.find(x => x.id===id);
  if (!r) { fecharVer(); return; }
  const s = situacao(r), meu = meuVoto(id);
  const souAutor = r.autor && r.autor===Loja.uid;
  const pode = Loja.podeEscrever && !r.exemplo;
  const estadoTxt = r.exemplo ? 'Exemplo' : s.feito ? 'Consertado' : s.sem ? 'Sem notícia há 90 dias' : s.velho ? 'Esquecido há '+s.dias+' dias' : 'Esperando conserto';
  const resp = r.resposta && RESPOSTAS[r.resposta.status] ? '<div class="resposta"><b>'+esc(RESPOSTAS[r.resposta.status])+'</b>'+(r.resposta.texto?'<span>'+esc(r.resposta.texto)+'</span>':'')+'<span class="miudo">'+new Date(r.resposta.em).toLocaleDateString('pt-BR')+'</span></div>' : '';
  let h = '<div class="folha-topo '+estadoClasse(s)+'"><div class="icone">'+svg(r.tipo,2.4)+'</div><div><div class="onde">'+esc(estadoTxt)+'</div><h2>'+esc(TIPOS[r.tipo].nome)+'</h2><div class="onde">'+esc(r.rua||'')+(r.perto?' · perto de '+esc(r.perto):'')+'</div></div><button class="btn-leve" type="button" data-fecha>Fechar</button></div><div class="dentro">';
  h += fotoBloco(r) + fraseHtml(r) + resp;
  h += '<div class="medidor"><div><b'+(s.velho?' style="color:var(--alerta)"':'')+'>'+s.dias+'</b><span>'+(s.feito?'dias até o conserto':'dias esperando')+'</span></div><div><b>'+s.ve+'</b><span>'+(s.ve===1?'pessoa viu':'pessoas viram')+'</span></div></div>';
  if (consertoAberto===id) {
    h += '<div class="bloco"><b>Que bom! Tem foto do conserto?</b><p class="miudo">A foto de antes e depois mostra que reclamar dá resultado. Ela aparece depois de conferida.</p>'+
      '<div class="foto-campo">'+(consertoFoto?'<img src="'+consertoFoto+'" alt="Prévia">':'')+botoesFoto('conserto')+'</div>'+
      '<div class="acoes"><button class="btn zap" type="button" data-acao="confirmaConserto">Confirmar conserto</button><button class="btn-leve" type="button" data-acao="cancelaConserto">Cancelar</button></div></div>';
  } else if (pode && !s.feito) {
    if (!souAutor && meu!=='ok') h += meu==='ve' ? '<button class="btn cinza" type="button" data-acao="ve">Você confirmou · desfazer</button>' : '<button class="btn" type="button" data-acao="ve">Eu também vi isso</button>';
    h += meu==='ok' ? '<button class="btn cinza" type="button" data-acao="ok">Você disse que consertaram · desfazer</button>' : '<button class="btn cinza" type="button" data-acao="conserto">Já consertaram</button>';
    if (s.sem || (souAutor && Date.now()-Math.max(r.criado,r.visto||0) > PERGUNTAR)) h += '<button class="btn cinza" type="button" data-acao="aindaEsta">Ainda está assim</button>';
    if (s.ok===1 && meu!=='ok') h += '<p class="miudo">1 pessoa disse que já consertaram. Com mais uma, a placa fica verde.</p>';
  }
  h += r.exemplo ? '<p class="miudo">Esta placa é só um exemplo de como fica. Quando alguém marcar um problema de verdade, aparecem aqui os botões pra confirmar e cobrar no WhatsApp.</p>' :
    '<div class="acoes compartilha"><a class="btn zap" target="_blank" rel="noopener" href="https://wa.me/?text='+encodeURIComponent(textoZap(r,s))+'">Cobrar no WhatsApp</a><button class="btn cinza" type="button" data-acao="compartilhar">Compartilhar</button><button class="btn cinza" type="button" data-acao="link">Copiar link</button></div>'+
    (redesAbertas===id ? redesHtml(textoSemLink(textoZap(r,s)), linkPlaca(r)) : '')+
    '<button class="btn-leve" type="button" data-acao="seguir">'+(sigo(id) ? 'Você acompanha esta placa · parar' : 'Acompanhar esta placa')+'</button>'+
    (sigo(id) ? '' : '<p class="miudo">Quando consertarem ou a prefeitura responder, você fica sabendo ao abrir o site.</p>');
  if (!r.exemplo) h += linhaTempoHtml(r, s);
  if (!r.exemplo && !souAutor && Loja.podeEscrever && Denuncias.pode()) h += denunciaHtml(r);
  if (Loja.editor && !r.exemplo && !s.feito) {
    const atual = respostaRascunho ? respostaRascunho.status : (r.resposta ? r.resposta.status : '');
    h += '<h3>Resposta da prefeitura</h3><p class="miudo">Só a equipe vê isto. Anote o que a prefeitura respondeu: a resposta aparece na placa pra todo mundo.</p><div class="opcoes">'+
      Object.entries(RESPOSTAS).map(([k,t]) => '<button class="chip" type="button" data-resposta="'+k+'" aria-pressed="'+(atual===k)+'">'+t+'</button>').join('')+'</div>'+
      '<input type="text" id="respostaTexto" maxlength="140" placeholder="Detalhe (opcional), ex.: equipe vai na quinta" value="'+esc(respostaRascunho ? respostaRascunho.texto : (r.resposta && r.resposta.texto) || '')+'">'+
      '<div class="acoes"><button class="btn azul" type="button" data-acao="salvaResposta">Salvar resposta</button>'+(r.resposta?'<button class="btn-leve" type="button" data-acao="limpaResposta">Tirar resposta</button>':'')+'</div>';
  }
  if (souAutor && !Loja.dono && !r.exemplo && Loja.modo!=='db') h += '<div class="acoes"><button class="btn-leve perigo-leve" type="button" data-acao="apagarMinha">'+(armadoApagar ? 'Toque de novo para apagar de vez' : 'Apagar minha marcação')+'</button></div>';
  if (Loja.dono && !r.exemplo) h += '<h3>Só você vê isto</h3><div class="acoes"><button class="btn cinza" type="button" data-acao="feito">'+(r.resolvido?'Reabrir':'Marcar como consertado')+'</button><button class="btn perigo" type="button" data-acao="apagar">'+(armadoApagar?'Toque de novo pra apagar':'Apagar')+'</button></div>';
  folhaVer.innerHTML = h + '</div>';
}
folhaVer.addEventListener('toggle', e => { if (e.target.classList && e.target.classList.contains('linha-tempo')) historicoAberto = e.target.open; }, true);
folhaVer.addEventListener('change', async e => {
  if (e.target.dataset.foto!=='conserto') return;
  const f = e.target.files && e.target.files[0]; if (!f) return;
  try { consertoFoto = await comprimir(f); desenharDetalhe(abertoId); } catch(err) { avisar('Não consegui abrir essa foto. Tente outra.'); }
});
folhaVer.addEventListener('input', e => {
  if (e.target.id==='denunciaTexto') denunciaTexto = e.target.value;
  if (e.target.id==='respostaTexto') respostaRascunho = Object.assign({status:(respostaRascunho||{}).status || ((Loja.recs.get(abertoId)||{}).resposta||{}).status || ''}, {texto:e.target.value});
});
/* se o banco recusar, Nuvem já avisou o motivo; a ação para ali e não mostra "deu certo" */
folhaVer.addEventListener('click', e => acaoVer(e).catch(err => console.error(err)));
const votando = new Set();   /* placa com voto indo pro banco: o 2º toque não desfaz o 1º */
async function acaoVer(e){
  if (e.target.closest('[data-fecha]')) return fecharVer();
  const r = todos().mostrados.find(x => x.id===abertoId); if (!r) return;
  const rb = e.target.closest('[data-resposta]');
  if (rb) { respostaRascunho = {status:rb.dataset.resposta, texto:(document.getElementById('respostaTexto')||{}).value||''}; desenharDetalhe(r.id); return; }
  const mb = e.target.closest('[data-motivo]');
  if (mb) { denunciaMotivo = mb.dataset.motivo; desenharDetalhe(r.id); return; }
  const b = e.target.closest('[data-acao]'); if (!b) return;
  const a = b.dataset.acao, souAutor = r.autor===Loja.uid;
  if (a==='ve' || a==='ok') {
    if (votando.has(r.id)) return;
    votando.add(r.id); b.disabled = true; b.setAttribute('aria-busy', 'true');
    if (a==='ve' && meuVoto(r.id)!=='ve') seguir(r.id, true);
    try { await apoiar(r.id, a); } finally { votando.delete(r.id); if (abertoId===r.id) desenharDetalhe(r.id); }
  }
  else if (a==='compartilhar') { if (!compartilhar(textoSemLink(textoZap(r, situacao(r))), linkPlaca(r))) { redesAbertas = redesAbertas===r.id ? null : r.id; desenharDetalhe(r.id); } }
  else if (a==='seguir') { const liga = !sigo(r.id); seguir(r.id, liga); render(); desenharDetalhe(r.id); avisar(liga ? 'Pronto. Você vai saber quando consertarem.' : 'Você não acompanha mais esta placa.'); }
  else if (a==='conserto') { consertoAberto=r.id; consertoFoto=''; desenharDetalhe(r.id); }
  else if (a==='cancelaConserto') { consertoAberto=null; desenharDetalhe(r.id); }
  else if (a==='confirmaConserto') {
    b.disabled = true;
    try {
      if (consertoFoto) { await Fotos.enviar(r.id+'_d', r.id, 'depois', consertoFoto); await atualizar(r.id, {temFotoDepois:true}); }
      if (souAutor || Loja.editor) await atualizar(r.id, {resolvido:Date.now()});
      else if (meuVoto(r.id)!=='ok') await apoiar(r.id, 'ok');
      consertoAberto=null; desenharDetalhe(r.id);
      avisar(souAutor || Loja.editor ? 'Placa verde! Obrigado por avisar.' : 'Anotado! Com mais uma confirmação, a placa fica verde.');
    } catch(err) { console.error(err); b.disabled=false; if (!(err && err.mostrado)) avisar('Não deu pra salvar. Tente de novo.'); }
  }
  else if (a==='aindaEsta') { const perg = guardado('rdo-perguntei', {}); perg[r.id]=Date.now(); guardar('rdo-perguntei', perg); await atualizar(r.id, {visto:Date.now()}); avisar('Anotado. A placa continua contando.'); }
  else if (a==='denunciar') { denunciaAberta=r.id; denunciaMotivo=''; denunciaTexto=''; desenharDetalhe(r.id); }
  else if (a==='cancelaDenuncia') { denunciaAberta=null; desenharDetalhe(r.id); }
  else if (a==='enviaDenuncia') {
    if (!denunciaMotivo) { avisar('Escolha o motivo primeiro.'); return; }
    b.disabled = true;
    try {
      await Denuncias.enviar(r.id, denunciaMotivo, denunciaTexto.trim());
      const d = guardado('rdo-denunciei', {}); d[r.id] = Date.now(); guardar('rdo-denunciei', d);
      denunciaAberta = null; desenharDetalhe(r.id); avisar('Denúncia enviada. A equipe vai conferir.');
    } catch(err) {
      console.error(err); b.disabled = false; const m = String((err && err.message) || '');
      avisar(m.includes('limite') ? 'Você mandou muitas denúncias agora. Tente mais tarde.' : m.includes('bloqueado') ? 'Este aparelho foi bloqueado por quem cuida do mapa.' : 'Não deu pra enviar. Tente de novo.');
    }
  }
  else if (a==='copiar') copiar(textoZap(r, situacao(r)), 'Texto copiado');
  else if (a==='link') copiar(linkPlaca(r), 'Link copiado. Quem abrir cai direto nesta placa.');
  else if (a==='salvaResposta') {
    const st = respostaRascunho ? respostaRascunho.status : (r.resposta||{}).status;
    if (!st) { avisar('Escolha uma das opções primeiro.'); return; }
    const tx = (document.getElementById('respostaTexto')||{}).value || '';
    respostaRascunho = null; await atualizar(r.id, {resposta:{status:st, texto:tx.trim().slice(0,140), em:Date.now()}}); desenharDetalhe(r.id); avisar('Resposta salva');
  }
  else if (a==='limpaResposta') { respostaRascunho=null; await atualizar(r.id, {resposta:null}); desenharDetalhe(r.id); }
  else if (a==='feito') await atualizar(r.id, {resolvido: r.resolvido ? 0 : Date.now()});
  else if (a==='apagar') { if (!armadoApagar) { armadoApagar=true; desenharDetalhe(r.id); } else { await apagar(r.id); fecharVer(); avisar('Apagado'); } }
  else if (a==='apagarMinha') {
    if (!armadoApagar) { armadoApagar=true; desenharDetalhe(r.id); return; }
    let ok = true;
    try { if (Loja.modo==='nuvem') ok = await Nuvem.apagarMinha(r.id); else await apagar(r.id); } catch(err) { console.error(err); ok = false; }
    if (ok) { fecharVer(); avisar('Sua marcação foi apagada, com as fotos e confirmações dela.', 4000); } else avisar('Não deu pra apagar. Tente de novo ou use Falar com a equipe.');
  }
}

/* ---------- Pergunta pra quem marcou ---------- */
/* ---------- Aviso no celular: quando consertarem ou a prefeitura responder uma placa que a pessoa acompanha ----------
   Só com o banco público e a chave dos avisos (CFG.vapid). No iPhone, só com o site instalado na tela inicial. */
const chaveVapid = b => { const s = atob((b+'='.repeat((4-b.length%4)%4)).replace(/-/g,'+').replace(/_/g,'/')); return Uint8Array.from(s, c => c.charCodeAt(0)); };
const Avisos = {
  pode(){ return Loja.modo==='nuvem' && !!CFG.vapid && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; },
  ligado(){ return this.pode() && Notification.permission==='granted'; },
  async inscricao(){
    const reg = await navigator.serviceWorker.ready;
    return (await reg.pushManager.getSubscription()) || reg.pushManager.subscribe({userVisibleOnly:true, applicationServerKey:chaveVapid(CFG.vapid)});
  },
  /* passa a avisar destas placas; ou, com "tira", para de avisar dela */
  async placas(ids, tira){
    if (!this.ligado() || (!ids.length && !tira)) return;
    try {
      const s = (await this.inscricao()).toJSON();
      const {error} = tira ? await Nuvem.sb.rpc('nao_quero_aviso', {p_endpoint:s.endpoint, p_id:tira, p_segredo:Nuvem.segredo})
        : await Nuvem.sb.rpc('quero_aviso', {p_endpoint:s.endpoint, p_p256dh:s.keys.p256dh, p_auth:s.keys.auth, p_ids:ids, p_segredo:Nuvem.segredo});
      if (error) throw error;
      guardar('rdo-aviso-end', s.endpoint);
    } catch(e) { console.error(e); }
  },
  async ligar(){
    if (await Notification.requestPermission() !== 'granted') return false;
    await this.placas(Object.keys(seguidas()));
    return true;
  },
  /* ao abrir o site: se o celular trocou o endereço dos avisos, cadastra as placas de novo */
  async conferir(){
    if (!this.ligado()) return;
    const s = await this.inscricao();
    if (guardado('rdo-aviso-end', '') !== s.endpoint) await this.placas(Object.keys(seguidas()));
  }
};
/* pergunta uma vez (e de novo só depois de 30 dias), logo depois que a pessoa passa a acompanhar uma placa */
function oferecerAviso(){
  if (!Avisos.pode() || Notification.permission!=='default') return;
  if (Date.now() - guardado('rdo-aviso-respondeu', 0) < 30*DIA) return;
  perguntaId = null; novidadeId = null;
  perguntaCard.classList.add('por-cima');
  perguntaCard.innerHTML = '<b>Quer saber quando consertarem?</b><p>A gente avisa no seu celular quando consertarem ou quando a prefeitura responder. Só isso, nada de propaganda.</p>'+
    '<div class="acoes"><button class="btn" type="button" data-a="sim">Quero o aviso</button><button class="btn-leve" type="button" data-a="nao">Agora não</button></div>';
  perguntaCard.hidden = false;
}

const perguntaCard = document.getElementById('perguntaCard');
let perguntaId = null;
function perguntarAutor(){
  if (!Loja.uid || !Loja.podeEscrever) return;
  const perg = guardado('rdo-perguntei', {}), agora = Date.now();
  const alvo = todos().reais.filter(r => r.autor===Loja.uid && !situacao(r).feito)
    .filter(r => agora - Math.max(r.criado, r.visto||0, perg[r.id]||0) > PERGUNTAR)
    .sort((a,b) => a.criado-b.criado)[0];
  if (!alvo) return;
  perguntaId = alvo.id;
  const dias = situacao(alvo).dias;
  perguntaCard.classList.remove('por-cima'); perguntaCard.innerHTML = '<b>Lembra disso?</b><p>Você marcou <b style="font-family:inherit;font-size:inherit;text-transform:none">'+esc(TIPOS[alvo.tipo].nome.toLowerCase())+'</b> na '+esc(alvo.rua)+' há '+diasTxt(dias)+'. Já consertaram?</p>'+
    '<div class="acoes"><button class="btn zap" type="button" data-p="sim">Já consertaram</button><button class="btn cinza" type="button" data-p="nao">Ainda não</button><button class="btn-leve" type="button" data-p="fecha">Depois</button></div>';
  perguntaCard.hidden = false;
}
perguntaCard.addEventListener('click', e => {
  const av = e.target.closest('[data-a]');
  if (av) { perguntaCard.hidden = true; perguntaCard.classList.remove('por-cima'); guardar('rdo-aviso-respondeu', Date.now());
    if (av.dataset.a==='sim') Avisos.ligar().then(ok => avisar(ok ? 'Pronto. O aviso chega no seu celular.' : 'Sem permissão, o aviso não chega. Dá pra liberar depois nas configurações do navegador.', 4000));
    return; }
  const n = e.target.closest('[data-n]');
  if (n) { perguntaCard.hidden = true; if (n.dataset.n==='ver' && novidadeId) irPlaca(novidadeId); return; }
  const b = e.target.closest('[data-p]'); if (!b || !perguntaId) return;
  const perg = guardado('rdo-perguntei', {}); perg[perguntaId] = Date.now(); guardar('rdo-perguntei', perg);
  perguntaCard.hidden = true;
  if (b.dataset.p==='sim') { const r = Loja.recs.get(perguntaId); if (r) { map.flyTo([r.lat,r.lon],18,{duration:.6}); abrir(r.id); consertoAberto=r.id; desenharDetalhe(r.id); } }
  else if (b.dataset.p==='nao') { atualizar(perguntaId, {visto:Date.now()}); avisar('Anotado. A placa continua contando os dias.'); }
});

/* ---------- Marcar novo ---------- */
let marcando = false, ponto = null, tipoNovo = null, fotoNovo = '';
const palco = document.getElementById('palco'), mira = document.getElementById('mira'), btnMarcar = document.getElementById('btnMarcar');
/* marcar: um alfinete fica parado no meio e a pessoa arrasta o mapa até ele (mais preciso que acertar o dedo na rua) */
const alfinete = document.getElementById('alfinete'), miraRua = document.getElementById('miraRua');
function pontoDoAlfinete(){
  /* offset ignora a animação de "subir"; o mapa ocupa o palco inteiro, então a origem é a mesma */
  return map.containerPointToLatLng([alfinete.offsetLeft + alfinete.offsetWidth/2, alfinete.offsetTop + alfinete.offsetHeight]);
}
function mostrarRua(){ if (!marcando) return; const q = pontoDoAlfinete(); miraRua.textContent = ruaPerto(q.lat, q.lng).rua; }
function entrarMira(){
  marcando=true; palco.classList.add('marcando'); mira.hidden=false; alfinete.hidden=false; btnMarcar.hidden=true; perguntaCard.hidden=true;
  if (map.getZoom() < 17) map.setZoom(17);
  mostrarRua();
}
function sairMira(){ marcando=false; palco.classList.remove('marcando'); mira.hidden=true; alfinete.hidden=true; btnMarcar.hidden=false; }
btnMarcar.addEventListener('click', entrarMira);
document.getElementById('btnCancelaMira').addEventListener('click', sairMira);
document.getElementById('btnAqui').addEventListener('click', () => escolherPonto(pontoDoAlfinete()));
map.on('movestart', () => { if (marcando) alfinete.classList.add('subindo'); });
map.on('moveend', () => { alfinete.classList.remove('subindo'); mostrarRua(); });
let marcaTemp = null;
/* tocar no mapa leva aquele ponto até o alfinete */
map.on('click', e => { if (marcando) map.panBy(map.latLngToContainerPoint(e.latlng).subtract(map.latLngToContainerPoint(pontoDoAlfinete()))); });
const DENTRO = L.latLngBounds(LIMITE);
const btnGps = document.getElementById('btnGps');
if (!navigator.geolocation) btnGps.hidden = true;
btnGps.addEventListener('click', () => {
  btnGps.disabled = true; btnGps.textContent = 'Procurando…';
  const volta = () => { btnGps.disabled = false; btnGps.textContent = 'Ir até onde estou'; };
  navigator.geolocation.getCurrentPosition(p => {
    volta();
    const aqui = L.latLng(p.coords.latitude, p.coords.longitude);
    if (!DENTRO.contains(aqui)) { avisar('Parece que você não está em Rinópolis agora. Arraste o mapa até o lugar.'); return; }
    map.setView(aqui, 18);
    /* a ponta do alfinete fica um pouco acima do centro: corrige pra ela cair em cima da pessoa */
    setTimeout(() => map.panBy(map.latLngToContainerPoint(aqui).subtract(map.latLngToContainerPoint(pontoDoAlfinete())), {animate:false}), 0);
    avisar('Achamos você. Ajuste o alfinete se precisar e toque em Marcar aqui.');
  }, () => { volta(); avisar('Não deu pra usar sua localização. Arraste o mapa até o lugar.'); }, {enableHighAccuracy:true, timeout:12000, maximumAge:30000});
});
const formNovo = document.getElementById('formNovo'), fundoNovo = document.getElementById('fundoNovo'), aceite = document.getElementById('novoAceite');
/* a declaração de veracidade é marcada a cada envio; a da privacidade fica lembrada */
const verdade = document.getElementById('novoVerdade');
function escolherPonto(latlng){
  ponto = latlng; sairMira();
  if (marcaTemp) marcaTemp.remove();
  marcaTemp = L.marker(ponto,{interactive:false,icon:L.divIcon({className:'pino-wrap',iconSize:[40,40],iconAnchor:[20,20],html:'<div class="pino exemplo">'+svg('outro',2.4)+'</div>'})}).addTo(map);
  const o = ruaPerto(ponto.lat, ponto.lng); ponto.rua=o.rua; ponto.perto=o.perto;
  document.getElementById('novoOnde').textContent = o.rua + (o.perto ? ' · perto de '+o.perto : '');
  /* já tem placa aberta a até 60 m? sugere confirmar a que existe em vez de repetir */
  const vizinhas = todos().reais.filter(r => !situacao(r).feito).map(r => ({r, d:map.distance(ponto, [r.lat,r.lon])}))
    .filter(x => x.d<=60).sort((a,b) => a.d-b.d).slice(0,3);
  document.getElementById('novoPerto').innerHTML = vizinhas.length ? '<div class="perto"><b>Já tem problema marcado aqui perto</b><p class="miudo">Se for o mesmo, abra a placa e toque em "Eu também vi isso". Uma placa com muitas confirmações tem mais força que várias repetidas.</p>'+
    vizinhas.map(({r,d}) => '<button class="item" type="button" data-perto="'+esc(r.id)+'">'+pinoHtml(r,situacao(r),false)+'<span class="info"><b>'+esc(TIPOS[r.tipo].nome)+'</b><span class="onde">'+esc(r.rua||'')+' · a '+Math.max(5,Math.round(d/5)*5)+' m daqui</span></span><span class="quanto"><b>É este</b></span></button>').join('')+'</div>' : '';
  tipoNovo=null; fotoNovo=''; formNovo.reset(); document.getElementById('novoPrevia').hidden=true;
  aceite.checked = !!guardado('rdo-aceite', false);
  aceite.closest('label').hidden = aceite.checked;
  desenharTipos(); irPasso(1); fundoNovo.hidden=false;
}
/* o formulário anda em 3 passos: tipo, foto e frase, confirmar */
const TITULOS_PASSO = {1:'Qual é o problema?', 2:'Foto e frase', 3:'Quase lá'};
function irPasso(n){
  formNovo.querySelectorAll('.passo').forEach(p => p.hidden = +p.dataset.passo !== n);
  document.querySelectorAll('#novoPassos i').forEach((i,k) => i.classList.toggle('feito', k < n));
  document.getElementById('tNovo').textContent = TITULOS_PASSO[n];
  if (n===2) document.getElementById('btnSegue').textContent = fotoNovo || document.getElementById('novoTexto').value.trim() ? 'Continuar' : 'Pular';
  if (n===3) {
    const txt = document.getElementById('novoTexto').value.trim();
    document.getElementById('novoResumo').innerHTML = svg(tipoNovo)+'<span><b>'+esc(TIPOS[tipoNovo].nome)+'</b>'+(txt ? esc(txt) : fotoNovo ? 'Com foto' : 'Sem foto nem frase')+'</span>'+(fotoNovo ? '<img src="'+fotoNovo+'" alt="">' : '');
  }
  formNovo.scrollTop = 0;
}
document.getElementById('btnSegue').addEventListener('click', () => irPasso(3));
formNovo.addEventListener('click', e => { if (e.target.closest('[data-volta]')) irPasso(+formNovo.querySelector('.passo:not([hidden])').dataset.passo - 1); });
document.getElementById('novoTexto').addEventListener('input', () => { document.getElementById('btnSegue').textContent = fotoNovo || document.getElementById('novoTexto').value.trim() ? 'Continuar' : 'Pular'; });
document.getElementById('novoTexto').addEventListener('keydown', e => { if (e.key==='Enter') { e.preventDefault(); irPasso(3); } });
aceite.addEventListener('change', () => desenharTipos());
verdade.addEventListener('change', () => desenharTipos());
document.getElementById('novoPerto').addEventListener('click', e => { const b = e.target.closest('[data-perto]'); if (b) { fecharNovo(); abrir(b.dataset.perto); } });
function fecharNovo(){ fundoNovo.hidden=true; if (marcaTemp) { marcaTemp.remove(); marcaTemp=null; } }
fundoNovo.addEventListener('click', e => { if (e.target===fundoNovo || e.target.closest('[data-fecha]')) fecharNovo(); });
function desenharTipos(){
  document.getElementById('tiposNovo').innerHTML = Object.entries(TIPOS).map(([k,t]) =>
    '<button class="tipo" type="button" data-tipo="'+k+'" aria-pressed="'+(tipoNovo===k)+'">'+svg(k)+t.nome+'</button>').join('');
  document.getElementById('btnEnviar').disabled = !tipoNovo || !aceite.checked || !verdade.checked;
}
document.getElementById('tiposNovo').addEventListener('click', e => { const b=e.target.closest('[data-tipo]'); if (b) { tipoNovo=b.dataset.tipo; desenharTipos(); setTimeout(() => irPasso(2), 180); } });
/* dois jeitos de pôr foto: a câmera abre direto; a galeria escolhe uma que já está no celular */
function botoesFoto(alvo){
  return '<label class="foto-bt camera"><input type="file" accept="image/*" capture="environment" data-foto="'+alvo+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>Tirar foto</label>'+
    '<label class="foto-bt"><input type="file" accept="image/*" data-foto="'+alvo+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/></svg>Da galeria</label>';
}
document.getElementById('novoFoto').insertAdjacentHTML('beforeend', botoesFoto('novo'));
document.getElementById('novoFoto').addEventListener('change', async e => {
  const f = e.target.files && e.target.files[0]; if (!f) return;
  try { fotoNovo = await comprimir(f); const p=document.getElementById('novoPrevia'); p.src=fotoNovo; p.hidden=false; document.getElementById('btnSegue').textContent='Continuar'; }
  catch(err) { fotoNovo=''; avisar('Não consegui abrir essa foto. Tente outra.'); }
});
/* redesenhar no canvas reduz a foto e descarta os metadados (EXIF, GPS, modelo do celular) */
async function comprimir(file){
  /* já pede a foto reduzida ao navegador: abrir a foto inteira da câmera (12 a 50 MP) derruba a página em celular com pouca memória */
  let img;
  try { img = await createImageBitmap(file, {resizeWidth:760, resizeQuality:'medium'}); } catch(e) { img = await createImageBitmap(file); }
  if (img.height > img.width && img.height > 760) { img.close && img.close(); img = await createImageBitmap(file, {resizeHeight:760, resizeQuality:'medium'}).catch(() => createImageBitmap(file)); }
  const k = Math.min(1, 760/Math.max(img.width,img.height));
  const c = document.createElement('canvas'); c.width=Math.round(img.width*k); c.height=Math.round(img.height*k);
  c.getContext('2d').drawImage(img,0,0,c.width,c.height);
  if (img.close) img.close();
  let q=.66, url=c.toDataURL('image/jpeg',q);
  while (url.length>150000 && q>.3) { q-=.1; url=c.toDataURL('image/jpeg',q); }
  return url;
}
formNovo.addEventListener('submit', async e => {
  e.preventDefault(); if (!tipoNovo || !ponto || !aceite.checked || !verdade.checked) return;
  guardar('rdo-aceite', true);
  const foto = fotoNovo;
  const r = {tipo:tipoNovo, lat:+ponto.lat.toFixed(6), lon:+ponto.lng.toFixed(6), rua:ponto.rua, perto:ponto.perto||'',
    texto:document.getElementById('novoTexto').value.trim().slice(0,160), temFoto:!!foto};
  /* a folha fica aberta, com "Enviando…", até o banco confirmar: se der erro, nada do que a pessoa escreveu se perde */
  const bt = document.getElementById('btnEnviar'), rotulo = bt.textContent;
  bt.disabled = true; bt.textContent = 'Enviando…';
  const frase = r.texto;
  let id = null;
  try { id = await criar(r); } catch(err) { console.error(err); }
  bt.textContent = rotulo;
  if (!id) { bt.disabled = false; return; }   /* o motivo já apareceu no aviso */
  fecharNovo();
  if (frase && Loja.modo!=='db') { const m = guardado('rdo-meus-textos', {}); m[id] = frase; guardar('rdo-meus-textos', m); }
  seguir(id, true);
  if (foto) { try { await Fotos.enviar(id, id, 'antes', foto); } catch(err) { console.error(err); avisar('A placa entrou, mas a foto não. Tente mandar de novo.'); } }
  if (Loja.modo==='nuvem') Nuvem.carregar().catch(err => console.error(err));
  if (foto && !Fotos.cache.has(id)) return;
  avisar(foto || (frase && Loja.modo!=='db') ? 'Pronto! A placa está no mapa. '+(foto && frase ? 'A foto e a frase aparecem depois de conferidas.' : foto ? 'A foto aparece depois de conferida.' : 'A frase aparece depois de conferida.') : 'Pronto! Sua placa está no mapa.', 4000);
});

/* ---------- Procurar rua ---------- */
const nomesRuas = [...new Set(M.nomes.filter(n => n && !/^[A-Z]{2}-\d/.test(n)))].sort((a,b) => a.localeCompare(b,'pt-BR'));
document.getElementById('listaRuas').innerHTML = nomesRuas.map(n => '<option value="'+esc(n)+'">').join('');
const semAcento = s => s.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().trim();
let brilho = null;
function irParaRua(txt){
  const q = semAcento(txt); if (!q) return;
  const nome = nomesRuas.find(n => semAcento(n)===q) || nomesRuas.find(n => semAcento(n).includes(q));
  if (!nome) { avisar('Não achei essa rua. Tente só uma parte do nome.'); return; }
  const partes = M.ruas.filter(([ni]) => M.nomes[ni]===nome).map(([,,f]) => pts(f));
  if (brilho) brilho.remove();
  brilho = L.polyline(partes,{renderer:tela,color:cor('--placa'),weight:10,opacity:.55,interactive:false}).addTo(map);
  try { map.flyToBounds(brilho.getBounds(),{maxZoom:18,padding:[40,40],duration:.7}); } catch(e) {}
  setTimeout(() => { if (brilho) { brilho.remove(); brilho=null; } }, 4500);
  avisar(marcando ? nome+': agora arraste até o alfinete' : nome);
}
const busca = document.getElementById('busca');
busca.addEventListener('change', () => irParaRua(busca.value));
busca.addEventListener('keydown', e => { if (e.key==='Enter') { e.preventDefault(); irParaRua(busca.value); busca.blur(); } });

/* ---------- Abas ---------- */
const ABAS = ['problemas','quem','contas','cobrar','painel'];
function irAba(n){
  if (!ABAS.includes(n) || (n==='painel' && !Loja.dono && Loja.modo!=='nuvem')) n='problemas';
  document.querySelectorAll('.menu-itens button').forEach(b => { if (b.dataset.aba===n) b.setAttribute('aria-current','page'); else b.removeAttribute('aria-current'); });
  ABAS.forEach(a => document.getElementById('aba-'+a).hidden = a!==n);
  /* o mapa fica com a lista ao lado; as outras partes abrem como página inteira */
  const eraPagina = app.classList.contains('pagina');
  app.classList.toggle('pagina', n!=='problemas');
  if (n!=='problemas' && app.classList.contains('expandido')) gaveta(false);
  if (eraPagina && n==='problemas') setTimeout(() => map.invalidateSize(), 50);
  document.getElementById('conteudo').scrollTop = 0;
  if (n==='painel') mostrarPainel();
}
function mostrarPainel(){
  const precisaEntrar = Loja.modo==='nuvem' && !Loja.dono;
  document.getElementById('loginPainel').hidden = !precisaEntrar;
  document.getElementById('painelDono').hidden = precisaEntrar;
  document.getElementById('sairPainel').hidden = Loja.modo!=='nuvem';
  if (!precisaEntrar) carregarPainel();
}
document.getElementById('loginPainel').addEventListener('submit', async e => {
  e.preventDefault();
  const b = document.getElementById('btnEntrar'); b.disabled = true; b.textContent = 'Entrando…';
  const ok = await Nuvem.entrar(document.getElementById('loginEmail').value.trim(), document.getElementById('loginSenha').value);
  b.disabled = false; b.textContent = 'Entrar';
  if (ok) { document.getElementById('loginSenha').value = ''; avisar('Pronto, você entrou.'); mostrarPainel(); }
});
document.getElementById('btnSair').addEventListener('click', async () => { await Nuvem.sair(); irAba('problemas'); avisar('Você saiu do painel.'); });
/* a equipe entra pelo endereço do site com #painel no fim; não há link público pro login */
addEventListener('hashchange', () => { if (location.hash==='#painel') irAba('painel'); });
const app = document.getElementById('app'), alca = document.getElementById('alca');
document.querySelector('.menu-itens').addEventListener('click', e => { const b=e.target.closest('[data-aba]'); if (b) irAba(b.dataset.aba); });
/* no celular a lista é uma gaveta: toque ou arraste a faixa pra subir e descer */
let resumoGaveta = 'Ver a lista de problemas';
function gaveta(abrir){
  app.classList.toggle('expandido', abrir);
  alca.setAttribute('aria-expanded', abrir);
  alca.innerHTML = '<i aria-hidden="true"></i><span>'+(abrir ? 'Voltar pro mapa' : resumoGaveta)+'</span><b aria-hidden="true">'+(abrir ? '▼' : '▲')+'</b>';
}
alca.addEventListener('click', () => gaveta(!app.classList.contains('expandido')));
let toqueY = null;
alca.addEventListener('touchstart', e => { toqueY = e.touches[0].clientY; }, {passive:true});
alca.addEventListener('touchend', e => {
  if (toqueY===null) return;
  const dy = e.changedTouches[0].clientY - toqueY; toqueY = null;
  if (Math.abs(dy) > 30) { e.preventDefault(); gaveta(dy < 0); }
});
gaveta(false);

/* ---------- Plano de governo (TSE 2024), conferido com o PDF original: [resumo do item, página] ---------- */
const PROMESSAS = [
  ['Saúde', [
    ['Mais clareza sobre saúde preventiva, todos os dias', 2],
    ['Melhorar a triagem, o acolhimento e a humanização na saúde', 2],
    ['Agilidade com ética e capacitação contínua dos servidores da saúde', 2],
    ['Autonomia ao líder de cada unidade de saúde da família e menos burocracia para liberar exames', 2],
    ['Continuar e melhorar o transporte de pacientes até Jaú; manter e melhorar a casa de apoio em Jaú', 2],
    ['Atenção especial aos pacientes da hemodiálise', 2],
    ['Atenção especial às gestantes e acompanhamento das gestações de risco', 2],
    ['Centro com equipe multidisciplinar para crianças com transtorno do neurodesenvolvimento e grupo de apoio às mães e famílias atípicas', 2],
    ['Parceria com neuropediatria para retornos em tempo hábil', 2],
    ['Estudar a viabilidade de uma casa de apoio em Marília para pacientes do HC', '2 e 3'],
    ['Organizar a hidroterapia e incluir pacientes autistas', 3],
    ['Agilizar a entrega de remédios nas ESF do Jd. São Mateus e do Jd. São Paulo e no Centro de Saúde', 3],
    ['Grupo de apoio para mulheres com esclerose múltipla ou fibromialgia e famílias com parentes com Alzheimer', 3],
    ['Abandono de animais: abrigo, castração, campanhas de adoção e conscientização, com os grupos de protetores', 3],
    ['Gerir com eficiência os recursos do SUS', 3],
    ['Melhorar a comunicação com o Hospital São Paulo', 3],
    ['Cobrar o Estado e a União para agilizar procedimentos de média e alta complexidade', 3],
    ['Melhorar o atendimento em casa (home care, curativos) de quem não consegue ir até a unidade', 3]
  ]],
  ['Educação', [
    ['Parcerias com o Estado e a iniciativa privada para cursos profissionalizantes', 3],
    ['Projetos de coordenação motora e autonomia com educador físico, fisioterapeuta e terapeuta ocupacional, apoiando a educação infantil e o ensino fundamental', 3],
    ['Capacitação de acordo com as necessidades das empresas locais', 3],
    ['Comunicação entre os gestores de Educação, Saúde, Assistência Social e Segurança', 4]
  ]],
  ['Segurança', [
    ['Valorizar a Atividade Delegada e preencher todas as vagas disponíveis', 4],
    ['Convênios com o governo do Estado para novos projetos de segurança', 4],
    ['Projeto Detecta, com o Estado: câmeras nas vias de acesso e no centro', 4],
    ['Reuniões com a Secretaria de Segurança do Estado para aumentar o número de policiais', 4]
  ]],
  ['Emprego', [
    ['Projeto "Empresa Cidadã Rinopolense": isenção fiscal para empresas que derem o primeiro emprego ao jovem, com cursos da prefeitura', 4],
    ['Apresentar Rinópolis para atrair outros ramos de atividade', 4],
    ['Incentivar os empreendedores locais e os pequenos negócios', 4],
    ['Comprar da agricultura familiar para a merenda escolar e para o PAA', 4],
    ['Estimular a contratação de microempreendedores individuais (MEI) pela prefeitura', 4],
    ['Campanhas de valorização das compras no comércio local', 4],
    ['Combinar o calendário de festas com os comerciantes', 5],
    ['Criar a EXAER, exposição dos produtos e serviços feitos em Rinópolis', 5]
  ]],
  ['Moradia', [
    ['Comprar terrenos para convênios de construção da casa própria (CDHU)', 5],
    ['Estudo social das famílias que realmente precisam', 5]
  ]],
  ['Esporte', [
    ['Continuar os projetos que estão dando certo', 5],
    ['Melhorar e incentivar o vôlei adaptado', 5],
    ['Realizar e apoiar Jogos Regionais e Estaduais', 5],
    ['Apoiar os Jogos Regionais do Idoso (JORI)', 5],
    ['Ampliar as modalidades esportivas', 5],
    ['Mais torneios no recinto poliesportivo, com parcerias', 5],
    ['Incentivar o ciclismo', 5],
    ['Reativar a área externa do Rinópolis Tênis Clube com projetos para todas as idades', 5],
    ['Reformar e manter as praças esportivas dos bairros e do centro', 6]
  ]],
  ['Cultura', [
    ['Criar o Plano Municipal de Cultura', 6],
    ['Incentivar a música e o teatro', 6],
    ['Calendário anual de eventos culturais', 6],
    ['Eventos culturais todo mês em espaços públicos', 6],
    ['Desenvolver ou fortalecer projetos de iniciação musical', 6],
    ['Cumprir as leis de fomento à cultura local', 6],
    ['Incentivar feiras de produtos artesanais', 6]
  ]],
  ['Agricultura', [
    ['Manutenção das estradas, com programas do governo e usinas', 6],
    ['Suporte técnico ao agricultor, do plantio à colheita', 6],
    ['Participar dos programas de incentivo à agricultura', 6],
    ['Programa de viveiros', 6],
    ['Ênfase na agricultura e na pecuária', 6],
    ['Criar a lei do Serviço de Inspeção Municipal', 6],
    ['Comprar equipamentos rurais com verba federal', 6],
    ['Parcerias com cooperativas', 6],
    ['Capacitar a mulher e o jovem do campo pela agricultura familiar', 7]
  ]],
  ['Meio ambiente e serviço público', [
    ['Preservar as nascentes, córregos e rios', 7],
    ['Arborização urbana', 7],
    ['Conscientização sobre reciclagem', 7],
    ['Mais comunicação e transparência entre os setores da prefeitura', 7],
    ['Valorizar e capacitar o servidor municipal', 7]
  ]]
];
document.getElementById('promessas').innerHTML = PROMESSAS.map(([area,l]) =>
  '<details class="area"><summary>'+area+' <span class="miudo">'+l.length+(l.length===1?' item':' itens')+'</span></summary><ul>'+
  l.map(([txt,pag]) => '<li class="plano"><span>'+txt+' <span class="pag">pág. '+pag+'</span></span></li>').join('')+
  '</ul></details>').join('');

/* ---------- Quem decide ---------- */
document.getElementById('chefes').innerHTML = CHEFES.map(c => '<div class="cartao"><div class="cargo">'+c.cargo+'</div><div class="nome">'+c.nome+'</div><div class="det">'+c.det+'</div></div>').join('');
document.getElementById('vereadores').innerHTML = VEREADORES.map(([u,p,v,tag,ate]) =>
  '<div class="ver"><b>'+u+'</b><span>'+p+' · '+v+' votos</span>'+(tag && new Date().getFullYear()<=ate ?'<span class="tag">'+tag+'</span>':'')+'</div>').join('');
document.getElementById('verbas').innerHTML = VERBAS.map(v =>
  '<div class="grana'+(v.largo?' largo':'')+'"><span class="valor">'+v.valor+'</span><span class="titulo">'+v.titulo+'</span><p class="txt">'+v.txt+'</p><p class="pergunta"><b>Pergunte:</b> '+v.pergunta+'</p>'+
  (v.copiar ? '<div class="acoes"><button class="btn" type="button" data-copia="'+esc(v.copiar)+'">Copiar pedido pro e-SIC</button><a class="btn cinza" href="https://www.rinopolis.sp.gov.br/esic/" target="_blank" rel="noopener">Abrir o e-SIC</a></div>' : '')+
  (v.fonte.startsWith('http') ? '<a class="fonte" href="'+v.fonte+'" target="_blank" rel="noopener">Fonte oficial</a>' : '<button class="link fonte" type="button" data-fonte="'+v.fonte+'">De onde vem esse número?</button>')+'</div>').join('');
document.getElementById('quemResolve').innerHTML = QUEM.map(([k,t]) => '<div>'+svg(k)+'<span>'+t+'</span></div>').join('');
document.getElementById('contatos').innerHTML = CONTATOS.map(c =>
  '<div class="contato"><span><b>'+c.rotulo+'</b>'+(c.valor?'<span class="valor">'+c.valor+'</span>':'')+'<span class="miudo" style="display:block">'+c.det+'</span></span>'+
  (c.link ? '<a class="btn cinza" href="'+c.link+'" target="_blank" rel="noopener">Abrir</a>' : '<button class="btn cinza" type="button" data-copia="'+esc(c.valor)+'">Copiar</button>')+'</div>').join('');
['aba-quem','aba-contas'].forEach(id => document.getElementById(id).addEventListener('click', e => { const b=e.target.closest('[data-copia]'); if (b) copiar(b.dataset.copia, b.textContent.includes('e-SIC') ? 'Pedido copiado. Cole no e-SIC.' : 'Copiado'); }));

/* ---------- Contas da cidade (Siconfi: DCA 2025 fixo; o relatório bimestral vem de DADOS) ---------- */
const MORADORES = 9259;
const DCA25 = 'https://apidatalake.tesouro.gov.br/ords/siconfi/tt/dca?an_exercicio=2025&no_anexo=DCA-Anexo%20I-C&id_ente=3543808';
const DCA25F = 'https://apidatalake.tesouro.gov.br/ords/siconfi/tt/dca?an_exercicio=2025&no_anexo=DCA-Anexo%20I-E&id_ente=3543808';
const ORIGEM25 = [
  /* receita líquida (já sem a parte que vai para o Fundeb), total R$ 58.412.682 */
  ['Impostos e taxas da prefeitura', 8094559, 'IPTU, ISS, ITBI, taxas, contribuição de iluminação e imposto de renda retido'],
  ['Governo federal', 21471219, 'Fundo de Participação dos Municípios (parte do imposto de renda e do IPI), SUS e convênios'],
  ['Governo do estado', 20387763, 'Parte do ICMS das compras, do IPVA dos carros e convênios'],
  ['Fundeb', 3984149, 'Fundo que paga a educação básica'],
  ['Outras receitas da prefeitura', 4474992, 'Serviços prestados, rendimentos bancários e outras']
];
const IMPOSTOS25 = [['ISS (imposto sobre serviços)',1892782],['Imposto de renda retido (descontado dos salários e pagamentos da própria prefeitura)',1610302],['IPTU',1525987],['Taxas',1255965],['ITBI (venda de imóveis)',1001019],['Contribuição de iluminação (CIP)',808504]];
const DESTINO25 = [
  ['Saúde',17755708],['Educação',11532843],['Serviços urbanos',7217840],['Administração',5250132],['Assistência social',3385215],
  ['Água e esgoto',2542892],['Cultura',1523070],['Câmara Municipal',1212898],['Previdência dos servidores',1212063],['Trabalho',1113518],
  ['Outras áreas',2397223,'Agricultura, meio ambiente, esporte, estradas e pagamento da dívida']
];
const reais = v => v>=1e6 ? 'R$ '+(v/1e6).toLocaleString('pt-BR',{maximumFractionDigits:1})+' mi' : 'R$ '+(v/1e3).toLocaleString('pt-BR',{maximumFractionDigits:1})+' mil';
function barras(el, itens, destaque){
  const total = itens.reduce((t,i) => t+i[1], 0), max = Math.max(...itens.map(i => i[1]));
  el.innerHTML = itens.map(([nome,v,det]) => {
    const pct = v/total*100, pm = Math.round(v/MORADORES);
    const dica = nome+': '+reais(v)+' · '+pct.toLocaleString('pt-BR',{maximumFractionDigits:1})+'% · R$ '+pm.toLocaleString('pt-BR')+' por morador';
    return '<div class="barra'+(nome===destaque?' destaque':'')+'" tabindex="0" data-dica="'+esc(dica)+'"><div class="barra-topo"><span>'+esc(nome)+'</span><b>'+reais(v)+'</b></div>'+
      '<div class="trilho"><i style="width:'+(v/max*100).toFixed(1)+'%"></i></div>'+
      '<span class="det">'+Math.round(pct)+'% · R$ '+pm.toLocaleString('pt-BR')+' por morador'+(det?' · '+esc(det):'')+'</span></div>';
  }).join('');
}
barras(document.getElementById('origem'), ORIGEM25, 'Impostos e taxas da prefeitura');
barras(document.getElementById('destino'), DESTINO25, 'Serviços urbanos');
/* listas compridas: mostra as primeiras e um botão pra ver o resto (o item em destaque nunca some) */
function recolher(el, n, rotulo){
  const extras = [...el.children].slice(n).filter(x => !x.classList.contains('destaque'));
  if (!extras.length) return;
  extras.forEach(x => x.classList.add('extra'));
  el.classList.add('recolhida');
  const b = document.createElement('button'); b.type = 'button'; b.className = 'btn cinza ver-mais';
  const txt = () => el.classList.contains('recolhida') ? rotulo+' ('+extras.length+')' : 'Mostrar menos';
  b.textContent = txt();
  b.addEventListener('click', () => { el.classList.toggle('recolhida'); b.textContent = txt(); });
  el.after(b);
}
recolher(document.getElementById('destino'), 5, 'Ver todas as áreas');
recolher(document.getElementById('verbas'), 4, 'Ver mais verbas');
document.getElementById('contasData').textContent = 'Números oficiais que a própria prefeitura entrega ao Tesouro Nacional. Atualizado até '+CT.mesFim+' de '+CT.ano+', conferido em '+dataBr(DADOS.conferido)+'.';
document.getElementById('rRecebido').textContent = milhoes(CT.recebido);
document.getElementById('rRecebidoTxt').textContent = 'recebidos de '+MES_INI+' a '+CT.mesFim+' de '+CT.ano;
document.getElementById('rGasto').textContent = milhoes(CT.gasto);
document.getElementById('urbanosTxt').textContent = 'Em '+CT.ano+', de '+MES_INI+' a '+CT.mesFim+', já foram '+milhoes(CT.urbanos).replace(' mi',' milhões')+' nela.';
document.getElementById('fonteRreo').textContent = 'relatório do '+CT.periodo+'º bimestre de '+CT.ano;
document.getElementById('impostosCidade').innerHTML = IMPOSTOS25.map(([n,v]) => '<li>'+n+': <b>'+reais(v)+'</b></li>').join('');
document.getElementById('linksContas').innerHTML = [
  ['Portal da Transparência de Rinópolis','O site oficial da prefeitura com as contas em detalhe','https://transparencia.rinopolis.sp.gov.br'],
  ['Dinheiro federal em Rinópolis','Portal da Transparência do governo federal: tudo o que foi mandado pra cidade','https://portaldatransparencia.gov.br/localidades/3543808-rinopolis'],
  ['Receitas e gastos de 2025','De onde vêm e pra onde vão os números desta página','#contas25'],
  ['Relatório de '+CT.ano+' até '+CT.mesFim,'O que a prefeitura recebeu e gastou este ano','#contas26']
].map(([t,d,u]) => '<div class="contato"><span><b>'+t+'</b><span class="miudo" style="display:block">'+d+'</span></span>'+
  (u.startsWith('#') ? '<button class="btn cinza" type="button" data-fonte="'+u.slice(1)+'">Ver</button>' : '<a class="btn cinza" href="'+u+'" target="_blank" rel="noopener">Abrir</a>')+'</div>').join('');
/* ---------- De onde vem esse número ----------
   Os sites do governo não abrem direto numa página legível: explicamos a fonte em português,
   damos o caminho pra conferir e deixamos o dado técnico pra quem quiser. */
const FONTES = {
  tse: {titulo:'Resultado da eleição de 2024', orgao:'Tribunal Superior Eleitoral (TSE)',
    texto:'Nomes de urna, partidos e votos da prefeita, do vice e dos 9 vereadores eleitos em 6 de outubro de 2024.',
    passos:['Abra o site de resultados do TSE (botão abaixo).','No alto, escolha a eleição de 2024 com data de 06/10/2024 (1º turno).','Escolha São Paulo e depois Rinópolis.','Escolha o cargo: Prefeito ou Vereador.'],
    link:'https://resultados.tse.jus.br/', tecnico:['https://resultados.tse.jus.br/oficial/ele2024/619/dados/sp/sp69779-c0011-e000619-u.json','https://resultados.tse.jus.br/oficial/ele2024/619/dados/sp/sp69779-c0013-e000619-u.json']},
  contas25: {titulo:'Contas da prefeitura em 2025', orgao:'Tesouro Nacional (Siconfi)',
    texto:'Todo ano a prefeitura entrega ao Tesouro Nacional o balanço do ano, chamado Declaração de Contas Anuais. Dali vêm as receitas (R$ 58,4 milhões, já sem a parte do Fundeb), os impostos, a contribuição de iluminação (R$ 808.503,57) e os gastos por área (R$ 55,1 milhões).',
    passos:['Abra a consulta de contas anuais do Siconfi (botão abaixo).','Em "Exercício", escolha 2025. Em "Escopo", escolha "Municípios do Estado" e depois São Paulo.','Em "Tabela", escolha a do Anexo I-C (receitas) ou a do Anexo I-E (despesas por função) e toque em Consultar.','O site baixa uma planilha com todas as cidades de SP: procure a linha de Rinópolis.'],
    link:'https://siconfi.tesouro.gov.br/siconfi/pages/public/consulta_finbra/finbra_list.jsf', tecnico:[DCA25, DCA25F]},
  contas26: {titulo:'Contas da prefeitura em '+CT.ano, orgao:'Tesouro Nacional (Siconfi)',
    texto:'A cada dois meses a prefeitura entrega um relatório do orçamento. O mais novo vai até '+CT.mesFim+' de '+CT.ano+': '+milhoes(CT.recebido).replace(' mi',' milhões')+' recebidos, '+milhoes(CT.gasto).replace(' mi',' milhões')+' gastos e orçamento atualizado de '+milhoes(CT.orcAtual).replace(' mi',' milhões')+'. O site confere toda semana se saiu um relatório novo.',
    passos:['Abra a consulta de relatórios bimestrais do Siconfi (botão abaixo).','Escolha o exercício '+CT.ano+', periodicidade "Bimestral" e o '+CT.periodo+'º período.','Em "Escopo", escolha "Municípios do Estado" e depois São Paulo.','Em "Anexo", o 01 mostra o que entrou e o 02, os gastos por área. Toque em Consultar e procure Rinópolis na planilha.'],
    link:'https://siconfi.tesouro.gov.br/siconfi/pages/public/consulta_finbra_rreo/finbra_rreo_list.jsf', tecnico:[RREO_URL]},
  emendas: {titulo:'Emendas de deputados federais', orgao:'Governo federal (Transferegov e Portal da Transparência)',
    texto:'Emendas de deputados federais mandadas direto pra prefeitura (as chamadas transferências especiais), conferidas toda semana no Transferegov: '+DADOS.emendas.map(e => valorCurto(e.valor)+' em '+e.ano+' ('+e.parlamentar+'), pra '+e.resumo.replace(/\.$/,'')+(e.relatorio ? '; relatório de execução enviado' : '; relatório de execução ainda não enviado')).join('. ')+'. Emendas com destino já definido (por exemplo, pra saúde) e as de deputados estaduais não entram nesta lista.',
    passos:['Abra a página de Rinópolis no Portal da Transparência (botão abaixo).','Toque em "Detalhar recursos" pra ver o que o governo federal mandou.','Pra ver só emendas, use a busca de emendas do portal e filtre por Rinópolis.'],
    link:'https://portaldatransparencia.gov.br/localidades/3543808-rinopolis', tecnico:[EMENDAS]}
};
const fundoFonte = document.getElementById('fundoFonte');
function abrirFonte(k){
  const f = FONTES[k]; if (!f) return;
  document.getElementById('fonteConteudo').innerHTML =
    '<header><div><span class="boas-eti">De onde vem esse número</span><h2 id="tFonte">'+f.titulo+'</h2><div class="onde">'+f.orgao+'</div></div><button class="btn-leve" type="button" data-fecha>Fechar</button></header>'+
    '<p>'+f.texto+'</p><h3>Como conferir</h3><ol class="passos-fonte">'+f.passos.map(x => '<li>'+x+'</li>').join('')+'</ol>'+
    '<div class="acoes"><a class="btn" href="'+f.link+'" target="_blank" rel="noopener">Abrir o site oficial</a></div>'+
    '<p class="miudo">Pra quem entende de dados: '+f.tecnico.map((u,i) => '<a href="'+u+'" target="_blank" rel="noopener">dado técnico'+(f.tecnico.length>1 ? ' '+(i+1) : '')+'</a>').join(' · ')+' (formato pra computador, não pra leitura).</p>';
  fundoFonte.hidden = false;
}
document.addEventListener('click', e => { const b = e.target.closest('[data-fonte]'); if (b) { e.preventDefault(); abrirFonte(b.dataset.fonte); } });
fundoFonte.addEventListener('click', e => { if (e.target===fundoFonte || e.target.closest('[data-fecha]')) fundoFonte.hidden = true; });

const dica = document.createElement('div'); dica.className='dica'; dica.hidden=true; document.body.appendChild(dica);
document.getElementById('aba-contas').addEventListener('pointermove', e => {
  const b = e.target.closest('[data-dica]'); if (!b) { dica.hidden=true; return; }
  dica.textContent = b.dataset.dica; dica.hidden=false;
  dica.style.left = Math.min(e.clientX+14, innerWidth-dica.offsetWidth-8)+'px'; dica.style.top = (e.clientY+16)+'px';
});
document.getElementById('aba-contas').addEventListener('pointerleave', () => dica.hidden=true);

/* ---------- Cobrar: pedido oficial e boletim ---------- */
function montarOficio(n){
  const hoje = new Date().toLocaleDateString('pt-BR',{day:'numeric',month:'long',year:'numeric'});
  const itens = n.abertos.slice().sort((a,b) => n.sit.get(b.id).dias - n.sit.get(a.id).dias).map((r,i) => {
    const s = n.sit.get(r.id);
    return (i+1)+'. '+TIPOS[r.tipo].nome+' — '+(r.rua||'')+(r.perto?', perto de '+r.perto:'')+'. Aberto há '+diasTxt(s.dias)+'. Confirmado por '+s.ve+(s.ve===1?' morador.':' moradores.')+(r.texto?' Observação: "'+r.texto+'".':'');
  });
  document.getElementById('oficio').value =
'À Excelentíssima Senhora Prefeita Municipal de Rinópolis\nÀ Câmara Municipal de Rinópolis\n\nAssunto: Pedido de providências para problemas registrados por moradores\n\n'+
'Os moradores de Rinópolis, por meio do mapa colaborativo "Rinópolis de Olho", registraram os problemas abaixo, que seguem sem solução. Com base no direito de petição (Constituição Federal, art. 5º, inciso XXXIV, alínea "a"), pedimos providências e uma previsão de conserto para cada item.\n\n'+
(itens.length ? itens.join('\n') : '(Ainda não há problemas abertos no mapa.)')+'\n\nAgradecemos a atenção e aguardamos resposta.\n\nRinópolis, '+hoje+'.\n\n______________________________\nNome:\nEndereço:';
  document.getElementById('zapResumo').href = 'https://wa.me/?text='+encodeURIComponent(textoBoletim(n));
}
function dadosBoletim(n){
  const agora = Date.now(), mes = 30*DIA;
  const novos = n.reais.filter(r => agora - r.criado < mes).length;
  const resolvidos = n.reais.filter(r => r.resolvido);
  const feitosMes = resolvidos.filter(r => agora - r.resolvido < mes).length;
  const media = resolvidos.length ? Math.round(resolvidos.reduce((t,r) => t+(r.resolvido-r.criado), 0)/resolvidos.length/DIA) : null;
  const porRua = new Map(); n.abertos.forEach(r => porRua.set(r.rua, (porRua.get(r.rua)||0)+1));
  const top = [...porRua].filter(([nm]) => nm && nm!=='Área rural').sort((a,b) => b[1]-a[1])[0];
  const titulo = new Date().toLocaleDateString('pt-BR',{month:'long',year:'numeric'});
  return {novos, feitosMes, media, top, titulo, abertos:n.abertos.length, dias:n.dias};
}
function textoBoletim(n){
  const b = dadosBoletim(n);
  if (!n.reais.length) return 'Conheça o Rinópolis de Olho, o mapa onde a gente marca os problemas da cidade e acompanha o conserto: '+LINK;
  return 'Boletim Rinópolis de Olho, '+b.titulo+'\n'+
    '• '+b.abertos+' problemas esperando conserto, somando '+b.dias+' dias de espera\n'+
    '• '+b.novos+' marcados nos últimos 30 dias\n'+
    '• '+b.feitosMes+' consertados nos últimos 30 dias\n'+
    (b.media!==null ? '• O conserto leva em média '+mediaTxt(b.media)+'\n' : '')+
    (b.top && b.top[1]>1 ? '• Rua com mais problemas: '+b.top[0]+' ('+b.top[1]+')\n' : '')+
    'Veja e confirme no mapa: '+LINK;
}
document.getElementById('btnCopiaBoletim').addEventListener('click', () => copiar(textoBoletim(numeros()), 'Boletim copiado'));
let boletimBlob = null;
document.getElementById('btnBoletim').addEventListener('click', async () => {
  const btn = document.getElementById('btnBoletim'); btn.disabled = true; btn.textContent = 'Desenhando…';
  try {
    boletimBlob = await desenharBoletim(numeros());
    const img = document.getElementById('boletimImg'); img.src = URL.createObjectURL(boletimBlob); img.hidden = false;
    const dl = window.claude && window.claude.use ? await window.claude.use('downloads') : null;
    document.getElementById('btnSalvarBoletim').hidden = !dl;
    const dica = document.getElementById('boletimDica'); dica.hidden = !!dl; dica.textContent = 'No celular, toque e segure na imagem pra salvar ou compartilhar.';
    btn.textContent = 'Gerar de novo';
  } catch(e) { console.error(e); avisar('Não deu pra desenhar agora.'); btn.textContent = 'Gerar imagem'; }
  btn.disabled = false;
});
document.getElementById('btnSalvarBoletim').addEventListener('click', async () => {
  if (!boletimBlob) return;
  try { const dl = await window.claude.use('downloads'); await dl.save({filename:'boletim-rinopolis-de-olho.png', data:boletimBlob}); avisar('Imagem salva'); }
  catch(e) { if (e && e.code!=='declined') avisar('Não deu pra salvar. Toque e segure na imagem.'); }
});
async function desenharBoletim(n){
  try { await Promise.all(['800 100px "Barlow Condensed"','700 40px "Barlow Condensed"','400 30px "Atkinson Hyperlegible"','700 30px "Atkinson Hyperlegible"'].map(f => document.fonts.load(f))); } catch(e) {}
  const W=1080, H=1350, c=document.createElement('canvas'); c.width=W; c.height=H;
  const g=c.getContext('2d'), b=dadosBoletim(n);
  const C = {asf:cor('--asfalto'), asf2:cor('--asfalto-2'), asf3:cor('--asfalto-3'), placa:cor('--placa'), escuro:cor('--placa-escuro'), alerta:cor('--alerta'), ok:cor('--ok'), tinta:cor('--tinta'), tinta2:cor('--tinta-2'), rua:cor('--rua'), forte:cor('--rua-forte'), cinza:cor('--cinza-placa')};
  const disp = (p,t) => p+' "Barlow Condensed", "Arial Narrow", sans-serif', txt = (p) => p+' "Atkinson Hyperlegible", sans-serif';
  g.fillStyle=C.asf; g.fillRect(0,0,W,H);
  // cabeçalho em placa amarela
  g.fillStyle=C.placa; g.fillRect(0,0,W,190);
  g.fillStyle=C.escuro; g.font=disp('700 34px'); g.fillText('RINÓPOLIS', 64, 78);
  g.font=disp('800 92px'); g.fillText('DE OLHO', 64, 160);
  g.textAlign='right'; g.font=disp('700 40px'); g.fillText('BOLETIM', W-64, 92); g.font=txt('700 30px'); g.fillText(b.titulo, W-64, 140); g.textAlign='left';
  // número principal
  g.fillStyle=C.alerta; g.font=disp('800 190px'); g.fillText(b.dias.toLocaleString('pt-BR'), 64, 400);
  g.fillStyle=C.tinta; g.font=txt('700 34px'); g.fillText('dias de espera, somando os problemas abertos', 64, 450);
  // três caixas
  const caixas = [[b.abertos,'abertos',C.placa],[b.novos,'novos em 30 dias',C.tinta],[b.feitosMes,'consertados em 30 dias',C.ok]];
  caixas.forEach(([v,t,cc],i) => { const x=64+i*325, y=500; g.fillStyle=C.asf3; g.fillRect(x,y,300,170); g.fillStyle=cc; g.font=disp('800 96px'); g.fillText(String(v), x+24, y+104); g.fillStyle=C.tinta2; g.font=txt('400 26px'); g.fillText(t, x+24, y+146); });
  // mapa do centro com as placas
  const mx=64, my=700, mw=W-128, mh=470, cLat=-21.7275, cLon=-50.7235, meiaLon=.0145, meiaLat=meiaLon*KX/KY*mh/mw;
  const lat1=cLat-meiaLat, lat2=cLat+meiaLat, lon1=cLon-meiaLon, lon2=cLon+meiaLon;
  g.save(); g.beginPath(); g.rect(mx,my,mw,mh); g.clip(); g.fillStyle=C.asf2; g.fillRect(mx,my,mw,mh);
  const sx = lon => mx + (lon-lon1)/(lon2-lon1)*mw, sy = lat => my + (lat2-lat)/(lat2-lat1)*mh;
  g.lineCap='round'; g.lineJoin='round';
  for (const [ni,k,f] of M.ruas) { if (k>3) continue; g.strokeStyle = k<=1 ? C.forte : C.rua; g.lineWidth = k<=1 ? 5 : k===2 ? 3 : 2; g.beginPath(); for (let i=0;i<f.length;i+=2) { const p=ll(f[i],f[i+1]); i ? g.lineTo(sx(p[1]),sy(p[0])) : g.moveTo(sx(p[1]),sy(p[0])); } g.stroke(); }
  for (const r of n.reais) { const s=n.sit.get(r.id); const x=sx(r.lon), y=sy(r.lat), t=14+Math.min(s.ve,10)*1.6; g.save(); g.translate(x,y); g.rotate(Math.PI/4); g.fillStyle = s.feito?C.ok : s.sem?C.cinza : s.velho?C.alerta : C.placa; g.fillRect(-t/2,-t/2,t,t); g.strokeStyle=C.escuro; g.lineWidth=3; g.strokeRect(-t/2,-t/2,t,t); g.restore(); }
  g.restore();
  // rodapé
  g.fillStyle=C.tinta; g.font=txt('700 30px');
  const linha2 = b.top && b.top[1]>1 ? 'Rua com mais problemas: '+b.top[0]+' ('+b.top[1]+')' : (b.media!==null ? 'O conserto leva em média '+mediaTxt(b.media) : 'Marque também o que você vê na sua rua.');
  g.fillText(linha2, 64, 1230);
  g.fillStyle=C.tinta2; g.font=txt('400 24px'); g.fillText('Mapa feito por moradores · sem partido · ruas © OpenStreetMap', 64, 1280);
  return await new Promise((ok, erro) => c.toBlob(bl => bl ? ok(bl) : erro(new Error('sem imagem')), 'image/png'));
}

/* ---------- Painel de quem cuida ----------
   Abas: fotos pra conferir, todas as placas, números, equipe e histórico (os dois últimos só com o banco público). */
let pendentesCache = [], subAtual = 'fotos', filtroPainel = 'abertos', armadoPainel = '';
const dataHora = t => new Date(t).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',year:'2-digit',hour:'2-digit',minute:'2-digit'});
const dataCurta = t => t ? new Date(t).toLocaleDateString('pt-BR') : '';

/* o que mudou desde a última vez que este aparelho abriu o painel, e o lembrete do pedido semanal à prefeitura */
const visitaAnterior = guardado('rdo-painel-visto', 0);
let marcouVisita = false;
function desenharTarefas(n){
  const el = document.getElementById('tarefas'); if (!el) return;
  const desde = t => n.reais.filter(r => r[t] && r[t] > visitaAnterior).length;
  const novas = n.reais.filter(r => r.criado > visitaAnterior).length, consertos = desde('resolvido');
  const novidades = !visitaAnterior ? '' :
    '<div class="tarefa"><b>Desde '+dataCurta(visitaAnterior)+'</b><span class="leve">'+
    (novas || consertos ? [novas && (novas===1 ? '1 placa nova' : novas+' placas novas'), consertos && (consertos===1 ? '1 conserto' : consertos+' consertos')].filter(Boolean).join(' · ') : 'Nada novo no mapa.')+'</span></div>';
  const envio = guardado('rdo-envio', 0), dEnvio = envio ? Math.floor((Date.now()-envio)/DIA) : null;
  const novasEnvio = n.abertos.filter(r => r.criado > envio).length;
  const atrasado = dEnvio===null || dEnvio >= 7;
  el.innerHTML = novidades +
    '<div class="tarefa'+(atrasado && n.abertos.length ? ' atencao' : '')+'"><b>Pedido da semana à prefeitura</b><span class="leve">'+
    (dEnvio===null ? 'Ainda não marcado como enviado.' : 'Último envio: '+dataCurta(envio)+(dEnvio ? ' (há '+diasTxt(dEnvio)+')' : ' (hoje)')+'.')+
    ' '+(n.abertos.length ? n.abertos.length+(n.abertos.length===1?' placa aberta':' placas abertas')+(envio ? ', '+novasEnvio+' nova'+(novasEnvio===1?'':'s')+' desde então' : '')+'.' : 'Nenhuma placa aberta.')+'</span>'+
    '<div class="acoes"><button class="btn" type="button" id="tCopiar">Copiar pedido</button><a class="btn cinza" href="https://www.rinopolis.sp.gov.br/ouvidoria/" target="_blank" rel="noopener">Abrir Ouvidoria</a><button class="btn-leve" type="button" id="tEnviado">Enviei hoje</button></div></div>';
}
document.getElementById('tarefas').addEventListener('click', e => {
  if (e.target.closest('#tCopiar')) copiar(document.getElementById('oficio').value, 'Pedido copiado. Cole na Ouvidoria ou no e-mail.');
  else if (e.target.closest('#tEnviado')) { guardar('rdo-envio', Date.now()); desenharTarefas(numeros()); avisar('Anotado: pedido enviado hoje.'); }
});

function atualizarPainelResumo(n){
  desenharTarefas(n);
  document.getElementById('pSem').textContent = n.sem.length;
  document.getElementById('pAbertos').textContent = n.abertos.length;
  const comData = n.feitos.filter(r => r.resolvido);
  document.getElementById('pMedia').textContent = comData.length ? Math.round(comData.reduce((t,r) => t+(r.resolvido-r.criado), 0)/comData.length/DIA) : '–';
  document.getElementById('semNoticia').innerHTML = n.sem.length ? listaHtml(n.sem, n.sit) : '<p class="vazio">Nenhuma placa parada.</p>';
  if (subAtual==='placas') desenharPlacasPainel();
  if (subAtual==='numeros') desenharNumeros();
}
document.getElementById('semNoticia').addEventListener('click', e => { const b=e.target.closest('[data-id]'); if (b) abrir(b.dataset.id); });

function irSub(s){
  subAtual = s;
  document.querySelectorAll('#subabas [data-sub]').forEach(b => b.setAttribute('aria-pressed', b.dataset.sub===s));
  document.querySelectorAll('#painelDono [data-secao]').forEach(d => d.hidden = d.dataset.secao!==s);
  if (s==='fotos') carregarFotosPainel();
  else if (s==='placas') desenharPlacasPainel();
  else if (s==='numeros') desenharNumeros();
  else if (s==='equipe') carregarEquipe();
  else if (s==='historico') carregarHistorico();
}
document.getElementById('subabas').addEventListener('click', e => { const b = e.target.closest('[data-sub]'); if (b) irSub(b.dataset.sub); });

async function carregarPainel(){
  const nuvem = Loja.modo==='nuvem';
  document.getElementById('subEquipe').hidden = !nuvem;
  document.getElementById('subHistorico').hidden = !nuvem;
  document.getElementById('painelQuem').textContent = nuvem && Loja.email
    ? 'Você entrou como '+Loja.email+(Loja.papel==='dono' ? ' (dono do mapa).' : ' (moderador).')
    : 'Só a equipe vê esta aba. As placas aparecem na hora; as fotos só depois de aprovadas.';
  if (!nuvem && (subAtual==='equipe' || subAtual==='historico')) subAtual = 'fotos';
  desenharTarefas(numeros());
  if (!marcouVisita) { marcouVisita = true; guardar('rdo-painel-visto', Date.now()); }
  irSub(subAtual);
  if (subAtual!=='fotos') carregarFotosPainel(true);
}

/* fotos */
let denunciasCache = {lista:[], escondidos:{}}, frasesCache = [], pedidosCache = [];
async function carregarFrases(){
  try { frasesCache = (await Frases.pendentes()).filter(f => Loja.recs.has(f.reclamacao)); } catch(e) { console.error(e); return; }
  desenharFrases();
}
function desenharFrases(){ desenharConferir(); }
async function carregarDenuncias(){
  if (!Denuncias.pode()) return;
  try { denunciasCache = await Denuncias.ler(); } catch(e) { console.error(e); return; }
  desenharDenuncias();
}
/* fotos esperando + placas denunciadas: o número do painel e a bolinha vermelha do menu */
function atualizarContagemConferir(){
  const placas = new Set(denunciasCache.lista.filter(d => Loja.recs.has(d.reclamacao)).map(d => d.reclamacao)).size;
  const total = pendentesCache.length + placas + frasesCache.length + pedidosCache.filter(p => !p.respondido).length;
  document.getElementById('pFotos').textContent = total;
  document.getElementById('bolinha').hidden = !total;
  document.getElementById('bolinhaFotos').hidden = !total;
}
function desenharDenuncias(){
  const grupos = new Map();
  for (const d of denunciasCache.lista) {
    if (!Loja.recs.has(d.reclamacao)) continue;
    if (!grupos.has(d.reclamacao)) grupos.set(d.reclamacao, []);
    grupos.get(d.reclamacao).push(d);
  }
  document.getElementById('denunciasBox').hidden = !grupos.size;
  atualizarContagemConferir();
  document.getElementById('denunciasPainel').innerHTML = [...grupos].sort((a,b) => b[1].length-a[1].length).map(([id,l]) => {
    const r = Loja.recs.get(id), conta = {};
    l.forEach(d => conta[d.motivo] = (conta[d.motivo]||0)+1);
    const escondida = denunciasCache.escondidos[id];
    const frase = escondida ? '<p><span class="selo">frase tirada do ar</span> "'+esc(escondida)+'"</p>' : r.texto ? '<p>"'+esc(r.texto)+'"</p>' : '';
    const detalhes = l.filter(d => d.detalhe).map(d => '<li>'+esc(d.detalhe)+'</li>').join('');
    return '<div class="carta"><div class="corpo"><span><b>'+esc(TIPOS[r.tipo].nome)+'</b> · '+esc(r.rua||'')+'</span>'+frase+
      '<p class="miudo">'+l.length+(l.length===1 ? ' denúncia: ' : ' denúncias: ')+Object.entries(conta).map(([k,n]) => MOTIVOS[k]+(n>1 ? ' ('+n+')' : '')).join(', ')+'</p>'+
      (detalhes ? '<ul class="miudo" style="margin:0;padding-left:18px">'+detalhes+'</ul>' : '')+
      '<div class="acoes"><button class="btn cinza" type="button" data-den="abrir" data-id="'+esc(id)+'">Ver placa</button>'+
      '<button class="btn zap" type="button" data-den="manter" data-id="'+esc(id)+'">Manter</button>'+
      '<button class="btn perigo" type="button" data-den="apagar" data-id="'+esc(id)+'">'+(armadoPainel==='den'+id ? 'Confirmar apagar' : 'Apagar placa')+'</button></div>'+
      (Loja.modo==='nuvem' ? '<button class="btn-leve perigo-leve" type="button" data-den="bloquear" data-id="'+esc(id)+'">'+(armadoPainel==='denb'+id ? 'Confirmar bloqueio' : 'Bloquear aparelho de quem marcou')+'</button>' : '')+
      '</div></div>';
  }).join('');
}
document.getElementById('denunciasPainel').addEventListener('click', async e => {
  const b = e.target.closest('[data-den]'); if (!b) return;
  const id = b.dataset.id, r = Loja.recs.get(id), a = b.dataset.den;
  const tirar = () => { denunciasCache.lista = denunciasCache.lista.filter(d => d.reclamacao!==id); delete denunciasCache.escondidos[id]; desenharDenuncias(); };
  if (a==='abrir') { abrir(id); return; }
  if (a==='manter') {
    b.disabled = true;
    try { await Denuncias.manter(id); tirar(); avisar('Placa mantida. As denúncias foram arquivadas.'); }
    catch(err) { console.error(err); b.disabled = false; avisar('Não deu pra salvar. Rode o arquivo supabase-denuncias.sql no Supabase.'); }
    return;
  }
  if (a==='apagar') {
    if (armadoPainel!=='den'+id) { armadoPainel = 'den'+id; desenharDenuncias(); return; }
    armadoPainel = ''; await apagar(id); tirar(); avisar('Placa apagada'); return;
  }
  if (a==='bloquear' && r) {
    if (armadoPainel!=='denb'+id) { armadoPainel = 'denb'+id; desenharDenuncias(); return; }
    armadoPainel = '';
    try { await Nuvem.bloquear(r.autor, 'Denunciada: '+TIPOS[r.tipo].nome+' na '+(r.rua||'')); avisar('Aparelho bloqueado. Agora decida se mantém ou apaga a placa.'); }
    catch(err) { console.error(err); avisar('Não deu pra bloquear.'); }
    desenharDenuncias();
  }
});

/* pedidos dos moradores (Falar com a equipe): abertos, com prazo e as placas do mesmo aparelho */
async function carregarPedidos(){
  if (Loja.modo!=='nuvem') return;
  try { pedidosCache = await Nuvem.pedidos(); } catch(e) { console.error(e); return; }
  desenharPedidos();
}
function desenharPedidos(){
  const abertos = pedidosCache.filter(p => !p.respondido);
  document.getElementById('pedidosBox').hidden = !abertos.length;
  atualizarContagemConferir();
  document.getElementById('pedidosPainel').innerHTML = abertos.map(p => {
    const prazo = new Date(Date.parse(p.criado) + 15*DIA), falta = Math.ceil((prazo - Date.now())/DIA);
    const placas = [...Loja.recs.values()].filter(r => r.autor && r.autor===p.autor);
    return '<div class="carta"><div class="corpo"><span><b>'+esc(TIPOS_PEDIDO[p.tipo]||p.tipo)+'</b> · nº '+p.id+' · '+new Date(p.criado).toLocaleDateString('pt-BR')+'</span>'+
      '<span class="miudo"'+(falta<=3 ? ' style="color:var(--alerta)"' : '')+'>Responder até '+prazo.toLocaleDateString('pt-BR')+(falta<0 ? ' (atrasado)' : '')+'</span>'+
      '<p>'+esc(p.mensagem)+'</p>'+(p.contato ? '<p class="miudo">Contato deixado: '+esc(p.contato)+'</p>' : '')+
      '<p class="miudo">'+(placas.length ? 'Placas marcadas por este aparelho: '+placas.map(r => '<button class="link" type="button" data-pp="'+esc(r.id)+'">'+esc(TIPOS[r.tipo].nome+' · '+(r.rua||''))+'</button>').join(', ') : 'Este aparelho não marcou nenhuma placa.')+'</p>'+
      '<textarea data-resp="'+p.id+'" rows="3" style="min-height:80px" maxlength="1000" placeholder="Resposta (aparece no aparelho de quem pediu)"></textarea>'+
      '<div class="acoes"><button class="btn" type="button" data-responder="'+p.id+'">Enviar resposta</button></div></div></div>';
  }).join('');
}
document.getElementById('pedidosPainel').addEventListener('click', async e => {
  const pp = e.target.closest('[data-pp]'); if (pp) { abrir(pp.dataset.pp); return; }
  const b = e.target.closest('[data-responder]'); if (!b) return;
  const id = +b.dataset.responder, txt = (document.querySelector('[data-resp="'+id+'"]').value || '').trim();
  if (!txt) { avisar('Escreva a resposta primeiro.'); return; }
  b.disabled = true;
  try { await Nuvem.responderPedido(id, txt); const p = pedidosCache.find(x => x.id===id); if (p) { p.resposta = txt; p.respondido = new Date().toISOString(); } desenharPedidos(); avisar('Resposta enviada'); }
  catch(err) { console.error(err); b.disabled = false; avisar('Não deu pra salvar. Rode o arquivo supabase-pedidos.sql no Supabase.'); }
});

async function carregarFotosPainel(silencioso){
  carregarDenuncias(); carregarFrases(); carregarPedidos();
  const box = document.getElementById('pendentes');
  if (!silencioso) box.innerHTML = '<p class="miudo">Procurando fotos novas…</p>';
  try { pendentesCache = await Fotos.pendentes(); } catch(e) { console.error(e); box.innerHTML = '<p class="vazio">Não deu pra carregar as fotos agora.</p>'; return; }
  desenharPendentes();
}
function desenharPendentes(){ desenharConferir(); }
/* fotos e frase da mesma placa num cartão só, cada uma com seu botão; com mais de uma, "Aprovar tudo" */
function desenharConferir(){
  const box = document.getElementById('pendentes');
  atualizarContagemConferir();
  const grupos = new Map(), g = id => { if (!grupos.has(id)) grupos.set(id, {fotos:[], frase:-1}); return grupos.get(id); };
  pendentesCache.forEach((p,i) => g(p.reclamacao).fotos.push(i));
  frasesCache.forEach((f,i) => g(f.reclamacao).frase = i);
  if (!grupos.size) { box.innerHTML = '<p class="vazio">Nenhuma foto ou frase esperando. Tudo em dia.</p>'; return; }
  const botoes = (dado, i, nome) => '<div class="acoes"><button class="btn zap" type="button" '+dado+'="'+i+'" data-v="1">Aprovar '+nome+'</button><button class="btn perigo" type="button" '+dado+'="'+i+'" data-v="0">Recusar '+nome+'</button></div>';
  box.innerHTML = [...grupos].map(([id, x]) => { const r = Loja.recs.get(id), partes = [];
    x.fotos.forEach(i => { const p = pendentesCache[i], ok = fotoOk(p.foto);
      partes.push('<div class="item-conf"><span class="rot">'+(p.tipo==='depois' ? 'Foto do conserto' : 'Foto do problema')+'</span>'+(ok ? '<img src="'+p.foto+'" alt="Foto enviada">' : '')+botoes('data-decide', i, 'foto')+'</div>'); });
    if (x.frase>=0) partes.push('<div class="item-conf"><span class="rot">Frase</span><p>"'+esc(frasesCache[x.frase].texto)+'"</p>'+botoes('data-frase', x.frase, 'frase')+'</div>');
    return '<div class="carta"><div class="corpo"><span><b>'+esc(r ? TIPOS[r.tipo].nome : 'Placa apagada')+'</b>'+(r ? ' · '+esc(r.rua||'') : '')+'</span>'+partes.join('')+
      (partes.length>1 ? '<button class="btn-leve" type="button" data-tudo="'+esc(id)+'">Aprovar tudo desta placa</button>' : '')+'</div></div>'; }).join('');
}
async function decidirFoto(item, aprovar){ await Fotos.decidir(item, aprovar); pendentesCache = pendentesCache.filter(x => x!==item); }
async function decidirFrase(item, aprovar){ await Frases.decidir(item, aprovar); frasesCache = frasesCache.filter(x => x!==item); }
document.getElementById('pendentes').addEventListener('click', async e => {
  const b = e.target.closest('[data-decide],[data-frase],[data-tudo]'); if (!b) return;
  const sim = b.dataset.v==='1';
  b.disabled = true;
  try {
    if (b.dataset.tudo) {
      await Promise.all([...pendentesCache.filter(x => x.reclamacao===b.dataset.tudo).map(item => decidirFoto(item, true)),
        ...frasesCache.filter(x => x.reclamacao===b.dataset.tudo).map(item => decidirFrase(item, true))]);
      avisar('Tudo publicado');
    } else if (b.dataset.frase!==undefined) { await decidirFrase(frasesCache[+b.dataset.frase], sim); avisar(sim ? 'Frase publicada' : 'Frase recusada e apagada'); }
    else { await decidirFoto(pendentesCache[+b.dataset.decide], sim); avisar(sim ? 'Foto publicada' : 'Foto recusada e apagada'); }
    desenharConferir();
  } catch(err) { console.error(err); b.disabled = false; desenharConferir(); avisar('Não deu pra salvar. Tente de novo.'); }
});

/* todas as placas */
function desenharPlacasPainel(){
  const n = numeros(), grupos = {abertos:n.abertos, velhos:n.abertos.filter(r => n.sit.get(r.id).velho), sem:n.sem, feitos:n.feitos, todos:n.reais};
  const nomes = [['abertos','Abertas'],['velhos','+30 dias'],['sem','Sem notícia'],['feitos','Consertadas'],['todos','Todas']];
  document.getElementById('filtroPainel').innerHTML = nomes.map(([k,t]) => '<button class="chip" type="button" data-fp="'+k+'" aria-pressed="'+(filtroPainel===k)+'">'+t+' '+grupos[k].length+'</button>').join('');
  const q = semAcento(document.getElementById('buscaPainel').value || '');
  const lista = grupos[filtroPainel].filter(r => !q || semAcento((r.rua||'')+' '+(r.perto||'')+' '+TIPOS[r.tipo].nome).includes(q))
    .sort((a,b) => n.sit.get(b.id).dias - n.sit.get(a.id).dias);
  const box = document.getElementById('listaPainel');
  if (!lista.length) { box.innerHTML = '<p class="vazio">Nenhuma placa aqui.</p>'; return; }
  box.innerHTML = '<div class="linhas">'+lista.map(r => { const s = n.sit.get(r.id), armado = k => armadoPainel===k+r.id;
    return '<div class="linha-placa '+estadoClasse(s)+'"><div class="lp-info"><b>'+esc(TIPOS[r.tipo].nome)+'</b> · '+esc(r.rua||'')+
      '<span class="miudo" style="display:block">'+(s.feito ? 'Consertada · levou '+diasTxt(s.dias) : s.sem ? 'Sem notícia · marcada há '+diasTxt(s.dias) : 'Aberta há '+diasTxt(s.dias))+' · '+s.ve+(s.ve===1?' pessoa':' pessoas')+(r.resposta && RESPOSTAS[r.resposta.status] ? ' · '+RESPOSTAS[r.resposta.status] : '')+'</span></div>'+
      '<div class="acoes">'+
        '<button class="btn-leve" type="button" data-lp="abrir" data-id="'+esc(r.id)+'">Abrir</button>'+
        '<button class="btn-leve" type="button" data-lp="feito" data-id="'+esc(r.id)+'">'+(r.resolvido ? 'Reabrir' : 'Consertado')+'</button>'+
      '</div><div class="acoes lp-perigo">'+
        '<button class="btn-leve perigo-leve" type="button" data-lp="apagar" data-id="'+esc(r.id)+'">'+(armado('apagar') ? 'Confirmar apagar' : 'Apagar')+'</button>'+
        (Loja.modo==='nuvem' ? '<button class="btn-leve perigo-leve" type="button" data-lp="bloquear" data-id="'+esc(r.id)+'">'+(armado('bloquear') ? 'Confirmar bloqueio' : 'Bloquear aparelho')+'</button>' : '')+
      '</div></div>';
  }).join('')+'</div>';
}
document.getElementById('filtroPainel').addEventListener('click', e => { const b = e.target.closest('[data-fp]'); if (b) { filtroPainel = b.dataset.fp; desenharPlacasPainel(); } });
document.getElementById('buscaPainel').addEventListener('input', () => desenharPlacasPainel());
document.getElementById('listaPainel').addEventListener('click', async e => {
  const b = e.target.closest('[data-lp]'); if (!b) return;
  const r = Loja.recs.get(b.dataset.id); if (!r) return;
  const a = b.dataset.lp;
  if (a==='abrir') { abrir(r.id); return; }
  if (a==='feito') { await atualizar(r.id, {resolvido: r.resolvido ? 0 : Date.now()}); avisar(r.resolvido ? 'Placa reaberta' : 'Marcada como consertada'); return; }
  if (a==='apagar' || a==='bloquear') {
    if (armadoPainel!==a+r.id) { armadoPainel = a+r.id; desenharPlacasPainel(); return; }
    armadoPainel = '';
    if (a==='apagar') { await apagar(r.id); avisar('Placa apagada'); }
    else {
      try { await Nuvem.bloquear(r.autor, TIPOS[r.tipo].nome+' na '+(r.rua||'')+', '+dataCurta(r.criado)); avisar('Aparelho bloqueado. Apague as placas dele, se precisar.'); }
      catch(err) { console.error(err); avisar('Não deu pra bloquear. Rode o arquivo supabase-painel.sql no Supabase.'); }
      desenharPlacasPainel();
    }
  }
});

/* planilha */
function linhasPlanilha(){
  const n = numeros();
  const cab = ['Tipo','Rua','Perto de','Observação','Situação','Dias','Pessoas que viram','Marcado em','Consertado em','Resposta da prefeitura','Latitude','Longitude','Link'];
  const linhas = n.reais.slice().sort((a,b) => a.criado-b.criado).map(r => { const s = n.sit.get(r.id);
    return [TIPOS[r.tipo].nome, r.rua||'', r.perto||'', r.texto||'', s.feito ? 'Consertado' : s.sem ? 'Sem notícia' : 'Aberto', s.dias, s.ve,
      dataCurta(r.criado), dataCurta(r.resolvido), r.resposta && RESPOSTAS[r.resposta.status] ? RESPOSTAS[r.resposta.status]+(r.resposta.texto ? ': '+r.resposta.texto : '') : '',
      String(r.lat).replace('.',','), String(r.lon).replace('.',','), linkPlaca(r)]; });
  /* texto que começa com = + - @ vira fórmula no Excel: ganha um ' na frente (números negativos, como a latitude, ficam como estão) */
  const celula = v => { let t = String(v==null?'':v); if (/^[=+\-@\t\r]/.test(t) && !/^-?\d/.test(t)) t = "'"+t; return /[;"\n]/.test(t) ? '"'+t.replace(/"/g,'""')+'"' : t; };
  return '﻿'+[cab].concat(linhas).map(l => l.map(celula).join(';')).join('\r\n');
}
document.getElementById('btnPlanilha').addEventListener('click', async () => {
  const nome = 'rinopolis-de-olho-'+new Date().toISOString().slice(0,10)+'.csv';
  const blob = new Blob([linhasPlanilha()], {type:'text/csv;charset=utf-8'});
  const dl = window.claude && window.claude.use ? await window.claude.use('downloads') : null;
  if (dl) { try { await dl.save({filename:nome, data:blob}); avisar('Planilha salva'); } catch(e) { if (e && e.code!=='declined') avisar('Não deu pra salvar a planilha.'); } return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  avisar('Planilha baixada');
});

/* números */
function barra(rotulo, valor, max, cls){
  return '<div class="nbarra"><span>'+esc(rotulo)+'</span><div class="ntrilho"><i class="'+(cls||'')+'" style="width:'+(max ? Math.max(2, valor/max*100) : 0).toFixed(1)+'%"></i></div><b>'+valor+'</b></div>';
}
function desenharNumeros(){
  const n = numeros(), SEM = 7*DIA, hoje = new Date(); hoje.setHours(0,0,0,0);
  const inicio = hoje.getTime() - ((hoje.getDay()+6)%7)*DIA;  /* segunda-feira desta semana */
  const semanas = [];
  for (let i=7;i>=0;i--) { const de = inicio - i*SEM, ate = de+SEM;
    semanas.push({rot:new Date(de).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'}),
      novos:n.reais.filter(r => r.criado>=de && r.criado<ate).length,
      feitos:n.reais.filter(r => r.resolvido && r.resolvido>=de && r.resolvido<ate).length}); }
  const max = Math.max(1, ...semanas.map(s => Math.max(s.novos, s.feitos)));
  document.getElementById('graficoSemanas').innerHTML = semanas.map(s =>
    '<div class="semana" title="Semana de '+s.rot+': '+s.novos+' marcadas, '+s.feitos+' consertadas"><div class="colunas"><i class="leg-novo" style="height:'+(s.novos/max*100)+'%"></i><i class="leg-feito" style="height:'+(s.feitos/max*100)+'%"></i></div><span>'+s.rot+'</span></div>').join('');
  const porRua = {}; n.abertos.forEach(r => { const k = r.rua||'Sem rua'; porRua[k] = (porRua[k]||0)+1; });
  const ruas = Object.entries(porRua).sort((a,b) => b[1]-a[1]).slice(0,6);
  document.getElementById('ruasTop').innerHTML = ruas.length ? ruas.map(([k,v]) => barra(k, v, ruas[0][1], 'leg-novo')).join('') : '<p class="vazio">Nenhum problema aberto.</p>';
  const porTipo = Object.keys(TIPOS).map(k => [TIPOS[k].nome, n.reais.filter(r => r.tipo===k).length]).filter(x => x[1]).sort((a,b) => b[1]-a[1]);
  document.getElementById('porTipo').innerHTML = porTipo.length ? porTipo.map(([k,v]) => barra(k, v, porTipo[0][1])).join('') : '<p class="vazio">Nenhuma marcação ainda.</p>';
}

/* equipe e aparelhos bloqueados */
async function carregarEquipe(){
  const box = document.getElementById('equipe'), bl = document.getElementById('bloqueados');
  document.getElementById('formModerador').hidden = Loja.papel!=='dono';
  try {
    const eq = await Nuvem.equipe();
    box.innerHTML = '<div class="linhas">'+eq.map(p => '<div class="linha-placa"><div class="lp-info"><b>'+esc(p.email)+'</b><span class="miudo" style="display:block">'+(p.papel==='dono' ? 'Dono do mapa' : 'Moderador')+(p.email.toLowerCase()===Loja.email.toLowerCase() ? ' · você' : '')+'</span></div>'+
      (Loja.papel==='dono' && p.papel!=='dono' ? '<div class="acoes"><button class="btn-leve perigo-leve" type="button" data-remove="'+esc(p.email)+'">'+(armadoPainel==='rm'+p.email ? 'Confirmar remover' : 'Remover')+'</button></div>' : '')+'</div>').join('')+'</div>';
  } catch(e) { console.error(e); box.innerHTML = '<p class="vazio">Não deu pra carregar a equipe. Rode o arquivo supabase-painel.sql no Supabase.</p>'; }
  try {
    const bs = await Nuvem.bloqueados();
    bl.innerHTML = bs.length ? '<div class="linhas">'+bs.map(b => '<div class="linha-placa"><div class="lp-info"><b>Aparelho '+esc(b.autor.slice(0,8))+'</b><span class="miudo" style="display:block">'+esc(b.motivo||'')+' · bloqueado em '+dataCurta(b.criado)+'</span></div><div class="acoes"><button class="btn-leve" type="button" data-desbloq="'+esc(b.autor)+'">Desbloquear</button></div></div>').join('')+'</div>'
      : '<p class="vazio">Nenhum aparelho bloqueado.</p>';
  } catch(e) { console.error(e); bl.innerHTML = '<p class="vazio">Não deu pra carregar.</p>'; }
}
document.getElementById('equipe').addEventListener('click', async e => {
  const b = e.target.closest('[data-remove]'); if (!b) return;
  const email = b.dataset.remove;
  if (armadoPainel!=='rm'+email) { armadoPainel = 'rm'+email; carregarEquipe(); return; }
  armadoPainel = '';
  try { await Nuvem.removerModerador(email); avisar('Moderador removido'); } catch(err) { console.error(err); avisar('Não deu pra remover.'); }
  carregarEquipe();
});
document.getElementById('formModerador').addEventListener('submit', async e => {
  e.preventDefault();
  const campo = document.getElementById('novoModerador'), email = campo.value.trim();
  if (!email) return;
  try { await Nuvem.adicionarModerador(email); campo.value = ''; avisar('Moderador adicionado. Agora crie o login dele no Supabase.'); }
  catch(err) { console.error(err); avisar(String(err && err.message || '').includes('duplicate') ? 'Esse e-mail já está na equipe.' : 'Não deu pra adicionar.'); }
  carregarEquipe();
});
document.getElementById('bloqueados').addEventListener('click', async e => {
  const b = e.target.closest('[data-desbloq]'); if (!b) return;
  try { await Nuvem.desbloquear(b.dataset.desbloq); avisar('Aparelho desbloqueado'); } catch(err) { console.error(err); avisar('Não deu pra desbloquear.'); }
  carregarEquipe();
});

/* histórico: uma linha curta por ação, separado por dia; a mesma ação seguida, da mesma pessoa no mesmo dia, vira uma linha só */
let histLinhas = [], histMostra = 40;
const diaDe = t => new Date(t).toLocaleDateString('pt-BR');
function agruparHist(h){
  const out = [];
  for (const x of h) { const a = out[out.length-1], dia = diaDe(x.quando);
    if (a && a.acao===x.acao && a.quem===x.quem && a.dia===dia) a.n++;
    else out.push(Object.assign({dia, n:1}, x)); }
  return out;
}
function rotuloDia(t){
  const d = new Date(t), hoje = new Date(); hoje.setHours(0,0,0,0);
  const dias = Math.round((hoje - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / DIA);
  return dias===0 ? 'Hoje' : dias===1 ? 'Ontem' : d.toLocaleDateString('pt-BR',{weekday:'short', day:'2-digit', month:'2-digit'});
}
function desenharHistorico(){
  const box = document.getElementById('historico');
  if (!histLinhas.length) { box.innerHTML = '<p class="vazio">Nada anotado ainda.</p>'; return; }
  const varios = new Set(histLinhas.map(x => x.quem)).size > 1;
  let h = '', dia = '';
  for (const x of histLinhas.slice(0, histMostra)) {
    if (x.dia!==dia) { dia = x.dia; h += '<h4 class="hist-dia">'+rotuloDia(x.quando)+'</h4>'; }
    const det = x.detalhe ? ' · <span class="det">'+esc(x.detalhe)+(x.n>1 ? ' e mais '+(x.n-1) : '')+'</span>' : (x.n>1 ? ' <span class="det">('+x.n+' vezes)</span>' : '');
    h += '<div class="hist"><span class="hora">'+new Date(x.quando).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})+'</span>'+
      '<span class="oque" title="'+esc(x.acao+(x.detalhe ? ' · '+x.detalhe : ''))+'"><b>'+esc(x.acao)+'</b>'+det+'</span>'+
      (varios ? '<span class="quem">'+esc(String(x.quem).split('@')[0])+'</span>' : '')+'</div>';
  }
  if (histLinhas.length > histMostra) h += '<button type="button" class="btn-leve hist-mais" data-hist-mais>Mostrar mais antigos</button>';
  box.innerHTML = h;
}
/* tocar numa linha mostra o texto inteiro */
document.getElementById('historico').addEventListener('click', e => { if (e.target.closest('[data-hist-mais]')) { histMostra += 40; desenharHistorico(); return; }
  const l = e.target.closest('.hist'); if (l) l.classList.toggle('aberta'); });
async function carregarHistorico(){
  const box = document.getElementById('historico');
  box.innerHTML = '<p class="miudo">Carregando…</p>';
  try {
    histLinhas = agruparHist(await Nuvem.historico()); histMostra = 40;
    desenharHistorico();
  } catch(e) { console.error(e); box.innerHTML = '<p class="vazio">Não deu pra carregar o histórico. Rode o arquivo supabase-painel.sql no Supabase.</p>'; }
}

/* ---------- Boas-vindas e privacidade ---------- */
const boas = document.getElementById('boas');
document.getElementById('boasPlacas').innerHTML = [['buraco','velho'],['luz',''],['lixo',''],['agua',''],['mato','feito'],['outro','']]
  .map(([k,c]) => '<div class="bp"><div class="pino '+c+'">'+svg(k,2.4)+'</div><span>'+TIPOS[k].nome+'</span></div>').join('');
/* aparece em toda visita, até a pessoa pedir pra não mostrar mais */
if (!guardado('rdo-sem-intro', false) && location.hash!=='#painel') boas.hidden = false;
function fecharIntro(){ boas.hidden = true; }
document.getElementById('btnComecar').addEventListener('click', fecharIntro);
document.getElementById('btnNaoMostrar').addEventListener('click', () => { guardar('rdo-sem-intro', true); fecharIntro(); avisar('Combinado. Esta tela não aparece mais neste aparelho.'); });
document.getElementById('boasAntigo').addEventListener('click', e => { fecharIntro(); irPlaca(e.currentTarget.dataset.id); });
document.getElementById('btnMarcarJa').addEventListener('click', () => { fecharIntro(); if (Loja.podeEscrever) entrarMira(); else avisar('Pra marcar, entre com sua conta pelo link que te mandaram.'); });

/* ---------- Já consertamos ---------- */
const fundoVitrine = document.getElementById('fundoVitrine');
function desenharVitrine(){
  const n = numeros();
  const feitos = n.feitos.slice().sort((a,b) => (b.resolvido||0)-(a.resolvido||0));
  const zap = feitos.length ? 'Rinópolis de Olho: '+feitos.length+(feitos.length===1?' problema já foi consertado':' problemas já foram consertados')+' depois que os moradores marcaram no mapa. Reclamar funciona. Veja o antes e depois: '+LINK+'#consertados'
    : 'Conheça o Rinópolis de Olho, o mapa onde a gente marca os problemas da cidade: '+LINK;
  document.getElementById('zapVitrine').href = 'https://wa.me/?text='+encodeURIComponent(zap);
  textoVitrine = textoSemLink(zap);
  const box = document.getElementById('vitrine');
  if (!feitos.length) { box.innerHTML = '<p class="vazio">Nenhum conserto confirmado ainda. Quando a prefeitura consertar algo que foi marcado aqui, o antes e depois aparece nesta página.</p>'; return; }
  box.innerHTML = '<div class="vitrine">'+feitos.map(r => {
    const s = n.sit.get(r.id), figs = [];
    for (const [chave,rot,cls,tem] of [[r.id,'Antes','',r.temFoto],[r.id+'_d','Depois','depois',r.temFotoDepois]]) {
      if (!tem || Loja.estado.fotos[chave]!=='ok') continue;
      if (!Fotos.cache.has(chave)) { Fotos.ler(chave, r.autor).then(() => { if (!fundoVitrine.hidden) desenharVitrine(); }); continue; }
      const f = Fotos.cache.get(chave); if (f) figs.push('<figure class="'+cls+'"><img src="'+f+'" alt="Foto '+rot.toLowerCase()+'"><figcaption>'+rot+'</figcaption></figure>');
    }
    return '<div class="conserto">'+(figs.length ? '<div class="fotos">'+figs.join('')+'</div>' : '')+
      '<div class="corpo"><span><b>'+esc(TIPOS[r.tipo].nome)+'</b><span class="onde" style="display:block">'+esc(r.rua||'')+(r.perto?' · perto de '+esc(r.perto):'')+'</span></span><span class="tempo">'+diasTxt(s.dias)+'<small class="miudo" style="display:block;font-family:var(--f-texto);font-weight:400">até o conserto</small></span></div></div>';
  }).join('')+'</div>';
}
let textoVitrine = '';
document.getElementById('compVitrine').addEventListener('click', () => { const l = LINK+'#consertados'; if (!compartilhar(textoVitrine, l)) copiar(textoVitrine+' '+l, 'Texto e link copiados. Cole onde quiser.'); });
function abrirVitrine(){ fecharIntro(); desenharVitrine(); fundoVitrine.hidden = false; }
document.getElementById('btnVitrine').addEventListener('click', abrirVitrine);
fundoVitrine.addEventListener('click', e => { if (e.target===fundoVitrine || e.target.closest('[data-fecha]')) fundoVitrine.hidden = true; });

/* ---------- Link direto: #p-<id> abre a placa, #consertados abre a vitrine ---------- */
function abrirDoLink(){
  const h = (location.hash||'').slice(1);
  if (h==='consertados') { abrirVitrine(); return true; }
  if (!h.startsWith('p-')) return false;
  const r = Loja.recs.get(h.slice(2));
  if (!r) return false;
  fecharIntro(); map.setView([r.lat,r.lon], 18); abrir(r.id); return true;
}
addEventListener('hashchange', abrirDoLink);
/* ---------- Falar com a equipe: canal dos direitos do titular (LGPD, art. 18) e de contestação de placas ---------- */
const TIPOS_PEDIDO = {acesso:'Ver meus dados', correcao:'Corrigir algo', exclusao:'Apagar minha marcação', revogacao:'Retirar meu consentimento', contestacao:'Contestar uma placa', outro:'Outro assunto'};
const fundoFalar = document.getElementById('fundoFalar');
let tipoPedido = 'outro';
function desenharTiposPedido(){
  document.getElementById('tiposFalar').innerHTML = Object.entries(TIPOS_PEDIDO).map(([k,t]) => '<button class="chip" type="button" data-tp="'+k+'" aria-pressed="'+(tipoPedido===k)+'">'+t+'</button>').join('');
}
async function desenharMeusPedidos(){
  const box = document.getElementById('meusPedidos');
  if (Loja.modo!=='nuvem') { box.innerHTML = ''; return; }
  let l = []; try { l = await Nuvem.meusPedidos(); } catch(e) { console.error(e); }
  box.innerHTML = l.length ? '<h3 style="margin:6px 0 0">Seus pedidos</h3>'+l.map(p => '<div class="cartao"><b>'+esc(TIPOS_PEDIDO[p.tipo]||p.tipo)+'</b> <span class="miudo">· nº '+p.id+' · '+new Date(p.criado).toLocaleDateString('pt-BR')+'</span>'+
    '<p class="miudo" style="margin:6px 0">'+esc(p.mensagem)+'</p>'+
    (p.resposta ? '<p style="margin:0"><b>Resposta da equipe:</b> '+esc(p.resposta)+'</p>' : '<p class="miudo" style="margin:0">Aguardando resposta, até '+new Date(Date.parse(p.criado)+15*DIA).toLocaleDateString('pt-BR')+'.</p>')+'</div>').join('') : '';
}
function abrirFalar(tipo){ tipoPedido = TIPOS_PEDIDO[tipo] ? tipo : 'outro'; desenharTiposPedido(); fundoPriv.hidden = true; fundoTermos.hidden = true; fundoFalar.hidden = false; desenharMeusPedidos(); }
document.addEventListener('click', e => { const b = e.target.closest('[data-falar]'); if (b) { e.preventDefault(); abrirFalar(b.dataset.tipo); } });
document.getElementById('tiposFalar').addEventListener('click', e => { const b = e.target.closest('[data-tp]'); if (b) { tipoPedido = b.dataset.tp; desenharTiposPedido(); } });
fundoFalar.addEventListener('click', e => { if (e.target===fundoFalar || e.target.closest('[data-fecha]')) fundoFalar.hidden = true; });
document.getElementById('formFalar').addEventListener('submit', async e => {
  e.preventDefault();
  const msg = document.getElementById('falarMsg').value.trim(), contato = document.getElementById('falarContato').value.trim();
  if (msg.length < 3) { avisar('Escreva o que você precisa.'); return; }
  if (Loja.modo!=='nuvem') { avisar('Os pedidos só funcionam no site público do mapa.'); return; }
  const b = document.getElementById('btnFalar'); b.disabled = true;
  try { await Nuvem.enviarPedido(tipoPedido, msg, contato); document.getElementById('falarMsg').value = ''; document.getElementById('falarContato').value = ''; avisar('Pedido enviado. A resposta aparece aqui em até 15 dias.', 4500); desenharMeusPedidos(); }
  catch(err) { console.error(err); avisar(/limite/.test(err.message||'') ? 'Você já mandou 5 pedidos hoje. Tente amanhã.' : 'Não deu pra enviar. Tente de novo.'); }
  b.disabled = false;
});
const fundoPriv = document.getElementById('fundoPriv');
const fundoTermos = document.getElementById('fundoTermos');
document.addEventListener('click', e => { if (e.target.closest('[data-termos]')) { e.preventDefault(); fundoTermos.hidden = false; } });
fundoTermos.addEventListener('click', e => { if (e.target===fundoTermos || e.target.closest('[data-fecha]')) fundoTermos.hidden = true; });
document.addEventListener('click', e => { if (e.target.closest('[data-privacidade]')) { e.preventDefault(); fundoPriv.hidden = false; } });
/* tocar numa foto (placa, vitrine ou painel) abre ela grande */
const zoomFoto = document.getElementById('zoomFoto');
document.addEventListener('click', e => { const img = e.target.closest('.fotos img, .item-conf img'); if (!img) return;
  const z = zoomFoto.querySelector('img'); z.src = img.src; z.alt = img.alt; zoomFoto.hidden = false; });
zoomFoto.addEventListener('click', () => { zoomFoto.hidden = true; });
addEventListener('keydown', e => { if (e.key==='Escape' && !zoomFoto.hidden) { e.stopPropagation(); zoomFoto.hidden = true; } }, true);
/* entrada discreta da equipe, no rodapé: abre o login do painel (moradores não precisam) */
document.addEventListener('click', e => { if (e.target.closest('[data-equipe]')) { e.preventDefault(); if (location.hash==='#painel') irAba('painel'); else location.hash = '#painel'; } });
fundoPriv.addEventListener('click', e => { if (e.target===fundoPriv || e.target.closest('[data-fecha]')) fundoPriv.hidden = true; });

/* ---------- Utilidades ---------- */
let tToast;
function avisar(t, ms){ const el=document.getElementById('toast'); el.textContent=t; el.hidden=false; clearTimeout(tToast); tToast=setTimeout(()=>el.hidden=true, ms||2800); }
function mostrarAviso(t){ const a=document.getElementById('aviso'); a.textContent=t; a.hidden=false; }
function esconderAviso(){ document.getElementById('aviso').hidden=true; }
function copiar(txt, ok){
  const falha = () => { const o=document.getElementById('oficio'); if (txt===o.value) { o.focus(); o.select(); } avisar('Selecione o texto e copie'); };
  try { navigator.clipboard.writeText(txt).then(() => avisar(ok), falha); } catch(e) { falha(); }
}
document.getElementById('btnCopiaOficio').addEventListener('click', () => copiar(document.getElementById('oficio').value, 'Pedido copiado'));
document.addEventListener('keydown', e => {
  if (e.key!=='Escape') return;
  if (!fundoFalar.hidden) fundoFalar.hidden=true; else if (!fundoPriv.hidden) fundoPriv.hidden=true; else if (!fundoTermos.hidden) fundoTermos.hidden=true; else if (!boas.hidden) fecharIntro(); else if (!fundoVitrine.hidden) fundoVitrine.hidden=true; else if (!fundoVer.hidden) fecharVer(); else if (!fundoNovo.hidden) fecharNovo(); else if (marcando) sairMira();
});

lerLocal();
/* publicado num site comum, sem as chaves do banco no config.js, não há banco de dados nem login:
   cada visitante só vê o que marcou no próprio aparelho, e o painel de aprovação fica escondido */
const siteAberto = !window.claude && location.protocol!=='file:' && !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
if (siteAberto) { Loja.dono = false; Loja.editor = false; }
/* instalar no celular: Android/Chrome oferecem o pedido; no iPhone é pelo menu Compartilhar */
let pedidoInstalar = null;
const ehIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
const instalado = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
function mostrarInstalar(){ document.querySelectorAll('[data-instalar]').forEach(b => b.hidden = !siteAberto || instalado() || !(pedidoInstalar || ehIOS)); }
addEventListener('beforeinstallprompt', e => { e.preventDefault(); pedidoInstalar = e; mostrarInstalar(); });
addEventListener('appinstalled', () => { pedidoInstalar = null; mostrarInstalar(); avisar('Pronto! O Rinópolis de Olho está na tela do seu celular.'); });
document.addEventListener('click', async e => {
  if (!e.target.closest('[data-instalar]')) return;
  if (pedidoInstalar) { pedidoInstalar.prompt(); await pedidoInstalar.userChoice.catch(() => {}); pedidoInstalar = null; mostrarInstalar(); }
  else if (ehIOS) avisar('No iPhone: toque em Compartilhar (o quadrado com a seta) e depois em "Adicionar à Tela de Início".', 9000);
});
if (siteAberto && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(e => console.error(e));
mostrarInstalar();
document.getElementById('abaPainel').hidden = !Loja.dono;
irAba((location.hash||'').slice(1));
const usarNuvem = NUVEM && !window.claude;
/* site público com banco configurado, mas a biblioteca do banco não carregou: não cai no modo de demonstração (o que a pessoa marcasse ficaria só no aparelho) */
const semBanco = siteAberto && !window.claude && CFG.supabaseUrl && !window.supabase;
if (usarNuvem) { Loja.recs = new Map(); Loja.carregou = false; }
else if (semBanco) { Loja.podeEscrever = false; mostrarAviso('Não deu pra carregar o mapa agora. Confira a internet e abra o site de novo.'); }
else if (siteAberto) mostrarAviso('Versão de demonstração: por enquanto, o que você marcar fica guardado só neste aparelho. Em breve as marcações vão aparecer pra cidade toda.');
else if (!window.claude) mostrarAviso('Modo de teste: o que você marcar fica guardado só neste aparelho.');
render();
if (usarNuvem) Nuvem.iniciar().catch(e => { console.error(e); mostrarAviso('Não deu pra carregar o mapa agora. Confira a internet e abra de novo.'); });
else if (!semBanco) { if (!abrirDoLink() && !novidades()) perguntarAutor(); conectar().catch(e => console.error(e)); }
})();
