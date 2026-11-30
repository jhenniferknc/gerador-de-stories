/**
 * Interação da página: escolher foto, formato e tipo de produto,
 * preencher os campos, ajustar a foto na prévia e baixar a imagem.
 */

import { LARGURA, TEMPLATES, TIPOS, ZOOM_MAXIMO, FONTE, PESO_FONTE } from './config.js';
import { carregarImagem, areaDaFoto, enquadrar, formatarPreco, desenharStory } from './render.js';

const OUTRO = 'Outro…';
const CHAVE_TIPO = 'ultimoTipo'; // lembra o último tipo usado neste aparelho

// ---------------------------------------------------------------------------
// Estado
// ---------------------------------------------------------------------------

const estado = {
  formato: 'vertical',
  foto: null,          // HTMLImageElement
  urlFoto: null,       // object URL da foto atual (liberado ao trocar)
  zoom: 1,
  dx: 0,               // deslocamento da foto em px do canvas, a partir do centro
  dy: 0,
  tipo: TIPOS[0],
  descricao: '',
  detalhe: '',         // tamanho, volume, material… (a linha de cima da etiqueta)
  itensKit: [],        // só no tipo kit: uma linha por item
  centavos: 0,
};

const fundos = {};

/**
 * No iPhone/iPad, um site só consegue colocar a imagem no app Fotos pelo menu
 * de compartilhar ("Salvar imagem"); um download comum iria para o app Arquivos.
 * No Android e no computador o download é direto (no Android a imagem vai
 * para a pasta Downloads, que aparece na galeria).
 */
const EH_IOS = /iPad|iPhone|iPod/.test(navigator.userAgent)
  || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const EH_CELULAR = matchMedia('(pointer: coarse)').matches;

// ---------------------------------------------------------------------------
// Elementos
// ---------------------------------------------------------------------------

const $ = (id) => document.getElementById(id);
const el = {
  canvas: $('previa'),
  inputFoto: $('inputFoto'),
  btnFoto: $('btnFoto'),
  btnFotoTexto: $('btnFotoTexto'),
  botoesFormato: document.querySelectorAll('.formato'),
  dica: $('dica'),
  caixaZoom: $('caixaZoom'),
  zoom: $('zoom'),
  centralizar: $('centralizar'),
  tipos: $('tipos'),
  chipsDescricao: $('chipsDescricao'),
  descricaoOutro: $('descricaoOutro'),
  passoDetalhe: $('passoDetalhe'),
  tituloDetalhe: $('tituloDetalhe'),
  detalheOpcional: $('detalheOpcional'),
  chipsDetalhe: $('chipsDetalhe'),
  detalhe: $('detalhe'),
  passoKit: $('passoKit'),
  itensKit: $('itensKit'),
  dicaKit: $('dicaKit'),
  valor: $('valor'),
  aviso: $('aviso'),
  dicaIos: $('dicaIos'),
  baixar: $('baixar'),
  dialogoSalvo: $('dialogoSalvo'),
  salvoTexto: $('salvoTexto'),
  gerarOutro: $('gerarOutro'),
  fecharSalvo: $('fecharSalvo'),
};
const ctx = el.canvas.getContext('2d');

// ---------------------------------------------------------------------------
// Desenho
// ---------------------------------------------------------------------------

function desenhar() {
  const fundo = fundos[estado.formato];
  if (!fundo) return;

  let foto = null;
  if (estado.foto) {
    foto = enquadrar(estado.formato, estado.foto, estado);
    estado.dx = foto.dx;
    estado.dy = foto.dy;
    foto.imagem = estado.foto;
  }

  // Sem dados preenchidos, mostra os textos de exemplo do template
  desenharStory(ctx, {
    formato: estado.formato,
    fundo,
    foto,
    areaFoto: areaDaFoto(estado.formato),
    descricao: estado.descricao || 'Descrição',
    itens: estado.tipo.itensDoKit ? estado.itensKit : [],
    linhas: linhasDaEtiqueta(),
  });

  atualizarBotaoBaixar();
}

/** Linhas principais da etiqueta dourada: o detalhe (se houver) e o valor. */
function linhasDaEtiqueta() {
  const { detalhe } = estado.tipo;
  const linhas = [];
  if (detalhe && (estado.detalhe || detalhe.obrigatorio)) {
    const texto = estado.detalhe || 'X';
    linhas.push(detalhe.rotulo ? `${detalhe.rotulo}: ${texto}` : texto);
  }
  linhas.push(`Valor: R$ ${estado.centavos ? formatarPreco(estado.centavos) : 'XX,XX'}`);
  return linhas;
}

// Junta vários redesenhos seguidos (ex.: arrastar a foto) em um por quadro
let quadroPendente = false;
function pedirDesenho() {
  if (quadroPendente) return;
  quadroPendente = true;
  requestAnimationFrame(() => {
    quadroPendente = false;
    desenhar();
  });
}

// ---------------------------------------------------------------------------
// Formato
// ---------------------------------------------------------------------------

function escolherFormato(formato) {
  estado.formato = formato;
  estado.dx = 0;
  estado.dy = 0;
  el.botoesFormato.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.formato === formato)));
  desenhar();
}

el.botoesFormato.forEach((b) => b.addEventListener('click', () => escolherFormato(b.dataset.formato)));

// ---------------------------------------------------------------------------
// Foto
// ---------------------------------------------------------------------------

function redefinirEnquadramento() {
  estado.zoom = 1;
  estado.dx = 0;
  estado.dy = 0;
  el.zoom.value = '1';
}

el.inputFoto.addEventListener('change', async () => {
  const arquivo = el.inputFoto.files?.[0];
  el.inputFoto.value = ''; // permite escolher a mesma foto de novo
  if (!arquivo) return;

  const url = URL.createObjectURL(arquivo);
  try {
    const img = await carregarImagem(url);
    if (estado.urlFoto) URL.revokeObjectURL(estado.urlFoto);
    estado.foto = img;
    estado.urlFoto = url;
  } catch {
    URL.revokeObjectURL(url);
    mostrarAviso('Não consegui abrir essa foto. Tente outra.');
    return;
  }

  redefinirEnquadramento();
  el.btnFoto.classList.add('tem-foto');
  el.btnFotoTexto.textContent = 'Trocar foto';
  el.caixaZoom.hidden = false;
  el.dica.textContent = 'Arraste a foto na prévia para ajustar.';
  el.canvas.classList.add('arrastavel');

  // Sugere o formato de acordo com o jeito que a foto foi tirada
  const emPe = estado.foto.naturalHeight / estado.foto.naturalWidth > 1.2;
  escolherFormato(emPe ? 'vertical' : 'quadrado');
});

el.zoom.max = String(ZOOM_MAXIMO);
el.zoom.addEventListener('input', () => {
  estado.zoom = Number(el.zoom.value);
  pedirDesenho();
});

el.centralizar.addEventListener('click', () => {
  redefinirEnquadramento();
  desenhar();
});

// Arrastar com um dedo / mouse e pinça com dois dedos
const toques = new Map();
let pinca = null;

const distancia = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const pxTelaParaCanvas = () => LARGURA / el.canvas.getBoundingClientRect().width;

el.canvas.addEventListener('pointerdown', (e) => {
  if (!estado.foto) return;
  el.canvas.setPointerCapture(e.pointerId);
  toques.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (toques.size === 2) {
    const [a, b] = toques.values();
    pinca = { distancia: distancia(a, b), zoom: estado.zoom };
  }
});

el.canvas.addEventListener('pointermove', (e) => {
  const anterior = toques.get(e.pointerId);
  if (!anterior) return;
  const atual = { x: e.clientX, y: e.clientY };
  toques.set(e.pointerId, atual);

  if (toques.size === 1) {
    const k = pxTelaParaCanvas();
    estado.dx += (atual.x - anterior.x) * k;
    estado.dy += (atual.y - anterior.y) * k;
  } else if (toques.size === 2 && pinca) {
    const [a, b] = toques.values();
    estado.zoom = Math.min(ZOOM_MAXIMO, Math.max(1, (pinca.zoom * distancia(a, b)) / pinca.distancia));
    el.zoom.value = String(estado.zoom);
  }
  pedirDesenho();
});

function soltarToque(e) {
  toques.delete(e.pointerId);
  if (toques.size < 2) pinca = null;
}
el.canvas.addEventListener('pointerup', soltarToque);
el.canvas.addEventListener('pointercancel', soltarToque);

// ---------------------------------------------------------------------------
// Botões de opção (produto e detalhe)
// ---------------------------------------------------------------------------

function criarChips(container, opcoes, aoEscolher) {
  for (const opcao of opcoes) {
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'chip';
    botao.textContent = opcao;
    botao.setAttribute('aria-pressed', 'false');
    botao.addEventListener('click', () => aoEscolher(opcao));
    container.append(botao);
  }
}

function marcarChip(container, escolhido) {
  for (const chip of container.querySelectorAll('.chip')) {
    const marcado = chip.textContent.toLocaleUpperCase('pt-BR') === escolhido.toLocaleUpperCase('pt-BR');
    chip.setAttribute('aria-pressed', String(marcado));
  }
}

// Descrição
el.descricaoOutro.addEventListener('input', () => {
  estado.descricao = el.descricaoOutro.value.trim();
  desenhar();
});

// Detalhe (tamanho, volume, material…)
el.detalhe.addEventListener('input', () => {
  estado.detalhe = el.detalhe.value.trim();
  marcarChip(el.chipsDetalhe, estado.detalhe);
  desenhar();
});

// Itens do kit: um por linha, no máximo `maximo` linhas
el.itensKit.addEventListener('input', () => {
  const { maximo, maxCaracteres } = estado.tipo.itensDoKit;
  let linhas = el.itensKit.value.split('\n');
  if (linhas.length > maximo || linhas.some((l) => l.length > maxCaracteres)) {
    linhas = linhas.slice(0, maximo).map((l) => l.slice(0, maxCaracteres));
    el.itensKit.value = linhas.join('\n');
  }
  estado.itensKit = linhas.map((l) => l.trim()).filter(Boolean);
  desenhar();
});

// ---------------------------------------------------------------------------
// Tipo de produto: troca os botões de produto e o campo de detalhe
// ---------------------------------------------------------------------------

function limparCampos() {
  estado.descricao = '';
  estado.detalhe = '';
  estado.itensKit = [];
  el.descricaoOutro.value = '';
  el.descricaoOutro.hidden = true;
  el.detalhe.value = '';
  el.itensKit.value = '';
}

function escolherTipo(tipo) {
  estado.tipo = tipo;
  try { localStorage.setItem(CHAVE_TIPO, tipo.id); } catch { /* sem armazenamento: tudo bem */ }
  for (const b of el.tipos.children) b.setAttribute('aria-pressed', String(b.dataset.tipo === tipo.id));

  limparCampos();

  // Produtos
  el.chipsDescricao.replaceChildren();
  criarChips(el.chipsDescricao, [...tipo.produtos, OUTRO], (opcao) => {
    const outro = opcao === OUTRO;
    el.descricaoOutro.hidden = !outro;
    marcarChip(el.chipsDescricao, opcao);
    estado.descricao = outro ? el.descricaoOutro.value.trim() : opcao;
    if (outro) el.descricaoOutro.focus();
    desenhar();
  });

  // Detalhe ou itens do kit
  el.passoDetalhe.hidden = !tipo.detalhe;
  el.passoKit.hidden = !tipo.itensDoKit;
  el.chipsDetalhe.replaceChildren();
  if (tipo.detalhe) {
    el.tituloDetalhe.textContent = tipo.detalhe.titulo;
    el.detalheOpcional.hidden = tipo.detalhe.obrigatorio;
    el.detalhe.placeholder = tipo.detalhe.exemplo;
    criarChips(el.chipsDetalhe, tipo.detalhe.opcoes, (opcao) => {
      // Tocar de novo no botão marcado desmarca (o detalhe pode ser opcional)
      estado.detalhe = estado.detalhe === opcao && !tipo.detalhe.obrigatorio ? '' : opcao;
      el.detalhe.value = estado.detalhe;
      marcarChip(el.chipsDetalhe, estado.detalhe);
      desenhar();
    });
  }
  if (tipo.itensDoKit) {
    el.itensKit.placeholder = 'Um item por linha, por exemplo:\nPerfume 100 ml\nHidratante 200 ml\nSabonete líquido';
    el.dicaKit.textContent = `Até ${tipo.itensDoKit.maximo} itens. Cada linha vira uma linha na etiqueta.`;
  }

  desenhar();
}

for (const tipo of TIPOS) {
  const botao = document.createElement('button');
  botao.type = 'button';
  botao.className = 'tipo';
  botao.dataset.tipo = tipo.id;
  botao.textContent = tipo.nome;
  botao.addEventListener('click', () => escolherTipo(tipo));
  el.tipos.append(botao);
}

function tipoSalvo() {
  try {
    const id = localStorage.getItem(CHAVE_TIPO);
    return TIPOS.find((t) => t.id === id) || TIPOS[0];
  } catch {
    return TIPOS[0];
  }
}

escolherTipo(tipoSalvo());

// ---------------------------------------------------------------------------
// Valor: digita como na maquininha (8990 → R$ 89,90)
// ---------------------------------------------------------------------------

el.valor.addEventListener('input', () => {
  const digitos = el.valor.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 8);
  estado.centavos = digitos ? Number(digitos) : 0;
  el.valor.value = estado.centavos ? `R$ ${formatarPreco(estado.centavos)}` : '';
  desenhar();
});

// ---------------------------------------------------------------------------
// Baixar
// ---------------------------------------------------------------------------

function camposFaltando() {
  const faltando = [];
  if (!estado.foto) faltando.push('a foto');
  if (!estado.descricao) faltando.push('o que é');
  if (estado.tipo.detalhe?.obrigatorio && !estado.detalhe) faltando.push(estado.tipo.detalhe.titulo.toLocaleLowerCase('pt-BR'));
  if (!estado.centavos) faltando.push('o valor');
  return faltando;
}

function mostrarAviso(texto) {
  el.aviso.textContent = texto;
}

function atualizarBotaoBaixar() {
  const faltando = camposFaltando();
  const comecou = estado.foto || estado.descricao || estado.detalhe || estado.itensKit.length || estado.centavos;
  el.baixar.disabled = faltando.length > 0;
  el.dicaIos.hidden = !EH_IOS || faltando.length > 0;
  mostrarAviso(faltando.length && comecou ? `Falta: ${faltando.join(', ')}` : '');
}

function nomeDoArquivo() {
  const base = `arileide-${estado.descricao}-${formatarPreco(estado.centavos)}`;
  return base
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // tira acentos
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') + '.jpg';
}

function baixarArquivo(blob, nome) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = nome;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/**
 * Salva a imagem. No iPhone usa o menu de compartilhar (veja EH_IOS);
 * nos outros aparelhos baixa direto. Retorna false se a pessoa fechou o menu sem salvar.
 */
async function salvarImagem(blob, nome) {
  if (EH_IOS) {
    const arquivo = new File([blob], nome, { type: 'image/jpeg' });
    if (navigator.canShare?.({ files: [arquivo] })) {
      try {
        await navigator.share({ files: [arquivo] });
        return true;
      } catch (erro) {
        if (erro.name === 'AbortError') return false; // fechou o menu
      }
    }
  }
  baixarArquivo(blob, nome);
  return true;
}

function mensagemDeSalvo() {
  if (EH_IOS) return 'Se você tocou em “Salvar imagem”, ela já está no app Fotos.';
  if (EH_CELULAR) return 'A imagem está na galeria do celular, na pasta Downloads.';
  return 'A imagem foi baixada para o computador.';
}

el.baixar.addEventListener('click', async () => {
  el.baixar.disabled = true;
  try {
    desenhar();
    const blob = await new Promise((resolve) => el.canvas.toBlob(resolve, 'image/jpeg', 0.95));
    if (await salvarImagem(blob, nomeDoArquivo())) {
      el.salvoTexto.textContent = mensagemDeSalvo();
      el.dialogoSalvo.showModal();
    }
  } finally {
    atualizarBotaoBaixar();
  }
});

// ---------------------------------------------------------------------------
// Gerar outro: volta tudo ao início
// ---------------------------------------------------------------------------

function novoStory() {
  if (estado.urlFoto) URL.revokeObjectURL(estado.urlFoto);
  Object.assign(estado, { foto: null, urlFoto: null, centavos: 0 });
  redefinirEnquadramento();

  el.btnFoto.classList.remove('tem-foto');
  el.btnFotoTexto.textContent = 'Escolher foto';
  el.caixaZoom.hidden = true;
  el.dica.textContent = 'A prévia aparece aqui enquanto você preenche.';
  el.canvas.classList.remove('arrastavel');

  el.valor.value = '';

  // Mantém o tipo de produto (costuma ser vários seguidos do mesmo tipo)
  escolherTipo(estado.tipo);
  escolherFormato('vertical'); // também redesenha a prévia
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

el.gerarOutro.addEventListener('click', () => {
  el.dialogoSalvo.close();
  novoStory();
});
el.fecharSalvo.addEventListener('click', () => el.dialogoSalvo.close());

// ---------------------------------------------------------------------------
// Início
// ---------------------------------------------------------------------------

async function iniciar() {
  try {
    await Promise.all([
      ...Object.entries(TEMPLATES).map(async ([formato, t]) => {
        fundos[formato] = await carregarImagem(t.fundo);
      }),
      document.fonts.load(`${PESO_FONTE} 60px ${FONTE}`).catch(() => {}),
    ]);
  } catch {
    mostrarAviso('Erro ao carregar o modelo. Verifique a internet e recarregue a página.');
    return;
  }
  desenhar();
  // Caso a fonte chegue depois, redesenha com ela
  document.fonts.ready.then(desenhar);
}

iniciar();
