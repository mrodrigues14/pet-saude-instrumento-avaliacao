/**
 * Banco da lista de avaliações das Salas de Situação (GT 2 PET-Saúde Digital).
 * Cole este código em Extensões > Apps Script da planilha e siga docs/publicar.md.
 */
const ABA_AVAL = 'avaliacoes';
const CAB_AVAL = ['ID', 'Tipo', 'Sala', 'Região', 'Data da visita', 'Quem avaliou', 'Função', 'Quem respondeu',
  'Nota (%)', 'Nível', 'Itens respondidos', 'Salva em', 'Salva por', 'Dados (não editar)'];
const ABA_ITENS = 'itens_painel';
const ABA_CONVITES = 'links';
const CAB_CONVITES = ['ID', 'SalaID', 'Tipo', 'Para', 'Prazo', 'Criado em', 'Criado por', 'Dados (não editar)'];
const ABA_SALAS = 'salas_cadastradas';
const CAB_SALAS = ['ID', 'Nome', 'Região', 'Tipo', 'Dados (não editar)'];
const ABA_VERSOES = 'instrumento_versoes';
const CAB_VERSOES = ['Versão', 'Criada em', 'Criada por', 'Itens', 'Dados (não editar)'];
const CAB_ITENS = ['AvaliacaoID', 'SalaID', 'Região', 'Sala', 'Data', 'Função', 'Respondente', 'Dimensão', 'Item',
  'Descrição', 'NotaAvaliador', 'NotaEquipe', 'Evidência'];

function norm_(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase(); }

function aba_(nome, cab) {
  const ss = SpreadsheetApp.getActive();
  let s = ss.getSheetByName(nome);
  if (!s) { s = ss.insertSheet(nome); s.appendRow(cab); s.setFrozenRows(1); }
  return s;
}
function resposta_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
function acessoOk_(chave, usuario) {
  const certa = PropertiesService.getScriptProperties().getProperty('CHAVE');
  const usuarios = (PropertiesService.getScriptProperties().getProperty('USUARIOS') || '').split(',').map(norm_).filter(Boolean);
  return !!certa && chave === certa && (!usuarios.length || usuarios.includes(norm_(usuario)));
}

// Leitura pelo Power BI: ?formato=csv&chave=...&usuario=... devolve a aba itens_painel no formato de avaliacoes.csv.
function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.formato !== 'csv') return resposta_({ ok: true, servico: 'lista de avaliações do GT 2' });
  if (!acessoOk_(p.chave, p.usuario)) return ContentService.createTextOutput('erro: chave ou usuario').setMimeType(ContentService.MimeType.TEXT);
  const v = aba_(ABA_ITENS, CAB_ITENS).getDataRange().getDisplayValues();
  const csv = v.map(r => r.map(x => String(x).replace(/[;\r\n]/g, ',')).join(';')).join('\n');
  return ContentService.createTextOutput(csv).setMimeType(ContentService.MimeType.CSV);
}

function doPost(e) {
  let corpo;
  try { corpo = JSON.parse(e.postData.contents); } catch (err) { return resposta_({ ok: false, erro: 'formato' }); }
  // Quem pode entrar na coordenação: chave e nome (propriedades CHAVE e USUARIOS, definidas em definirChave).
  const temChave = acessoOk_(corpo.chave, corpo.usuario);
  const trava = LockService.getScriptLock();
  trava.waitLock(20000);
  try {
    // Quem abre um link de avaliação não tem a chave: lê só aquele link e salva só a avaliação dele.
    if (corpo.acao === 'convite') {
      const c = jsons_(ABA_CONVITES, CAB_CONVITES).find(x => x.id === String(corpo.id || ''));
      if (!c) return resposta_({ ok: false, erro: 'convite' });
      const auto = c.tipo === 'equipe' ? null : listar_().filter(a => a.tipo === 'autoavaliacao' && a.salaId === c.salaId)
        .sort((x, y) => String(y.data || '').localeCompare(String(x.data || '')))[0] || null;
      return resposta_({ ok: true, convite: c, autoavaliacao: auto, salas: jsons_(ABA_SALAS, CAB_SALAS), instrumento: jsons_(ABA_VERSOES, CAB_VERSOES) });
    }
    // Protótipo: aceita a avaliação de qualquer link de convite (id começando com "cv"). Endurecer na etapa de segurança.
    const porLink = corpo.acao === 'salvar' && corpo.colecao === 'avaliacoes' && /^cv[a-z0-9]+$/.test(String(corpo.convite || ''));
    if (!temChave && !porLink) return resposta_({ ok: false, erro: 'chave' });
    if (corpo.acao === 'listar') return resposta_({ ok: true, avaliacoes: listar_(), convites: jsons_(ABA_CONVITES, CAB_CONVITES), salas: jsons_(ABA_SALAS, CAB_SALAS), instrumento: jsons_(ABA_VERSOES, CAB_VERSOES) });
    if (corpo.acao === 'salvar') {
      if (corpo.colecao === 'convites') { const c = corpo.doc || {}; gravaJson_(ABA_CONVITES, CAB_CONVITES, [c.id, c.salaId, c.tipo, c.para || '', c.prazo || '', c.criadoEm || '', c.criadoPor || '', JSON.stringify(c)]); }
      else if (corpo.colecao === 'instrumento') { const v = corpo.doc || {}; gravaJson_(ABA_VERSOES, CAB_VERSOES, [v.versao, v.criadoEm || '', v.criadoPor || '', (v.dimensoes || []).reduce((n, d) => n + (d.itens || []).length, 0), JSON.stringify(v)]); }
      else if (corpo.colecao === 'salas') { const s = corpo.doc || {}; gravaJson_(ABA_SALAS, CAB_SALAS, [s.id, s.nome, s.regiao, s.tipo || '', JSON.stringify(s)]); }
      else salvar_(corpo);
      return resposta_({ ok: true });
    }
    if (corpo.acao === 'excluir') {
      const id = String(corpo.id || '');
      if (corpo.colecao === 'convites') apagaLinha_(ABA_CONVITES, CAB_CONVITES, id);
      else if (corpo.colecao === 'salas') apagaLinha_(ABA_SALAS, CAB_SALAS, id);
      else excluir_(id);
      return resposta_({ ok: true });
    }
    return resposta_({ ok: false, erro: 'acao' });
  } finally { trava.releaseLock(); }
}

function jsons_(nome, cab) {
  const s = aba_(nome, cab), n = s.getLastRow();
  if (n < 2) return [];
  return s.getRange(2, cab.length, n - 1, 1).getValues()
    .map(r => { try { return JSON.parse(r[0]); } catch (err) { return null; } }).filter(Boolean);
}
function gravaJson_(nome, cab, linha) {
  const s = aba_(nome, cab), i = linhaDoId_(s, String(linha[0]));
  if (i > 0) s.getRange(i, 1, 1, linha.length).setValues([linha]); else s.appendRow(linha);
}
function apagaLinha_(nome, cab, id) {
  const s = aba_(nome, cab), i = linhaDoId_(s, id);
  if (i > 0) s.deleteRow(i);
}

function listar_() { return jsons_(ABA_AVAL, CAB_AVAL); }

function linhaDoId_(s, id) {
  const n = s.getLastRow();
  if (n < 2) return -1;
  const ids = s.getRange(2, 1, n - 1, 1).getValues();
  for (let i = 0; i < ids.length; i++) if (String(ids[i][0]) === id) return i + 2;
  return -1;
}

function salvar_(corpo) {
  const a = corpo.avaliacao || {}, r = corpo.resumo || {}, id = String(a.id || '');
  if (!id) throw new Error('avaliação sem id');
  const s = aba_(ABA_AVAL, CAB_AVAL);
  const linha = [id, a.tipo === 'autoavaliacao' ? 'Autoavaliação da equipe' : 'Avaliação', a.sala || '', a.regiao || '', a.data || '', a.avaliador || '', a.funcao || '', a.respondente || '',
    r.nota, r.nivel || '', r.itens, a.atualizadoEm || '', a.atualizadoPor || '', JSON.stringify(a)];
  const i = linhaDoId_(s, id);
  if (i > 0) s.getRange(i, 1, 1, linha.length).setValues([linha]); else s.appendRow(linha);
  excluirItens_(id);
  const L = corpo.linhas || [];
  if (L.length) { const t = aba_(ABA_ITENS, CAB_ITENS); const rg = t.getRange(t.getLastRow() + 1, 1, L.length, CAB_ITENS.length); rg.setNumberFormat('@'); rg.setValues(L.map(l => CAB_ITENS.map((_, k) => l[k] == null ? '' : String(l[k])))); }
}

function excluirItens_(id) {
  const t = aba_(ABA_ITENS, CAB_ITENS), n = t.getLastRow();
  if (n < 2) return;
  const ids = t.getRange(2, 1, n - 1, 1).getValues();
  for (let i = ids.length - 1; i >= 0; i--) if (String(ids[i][0]) === id) t.deleteRow(i + 2);
}

function excluir_(id) {
  const s = aba_(ABA_AVAL, CAB_AVAL), i = linhaDoId_(s, id);
  if (i > 0) s.deleteRow(i);
  excluirItens_(id);
}

/** Rode uma vez pelo editor (Executar > definirChave) depois de trocar o texto abaixo. */
function definirChave() {
  PropertiesService.getScriptProperties().setProperty('CHAVE', 'TROQUE-POR-UMA-CHAVE-DA-EQUIPE');
  PropertiesService.getScriptProperties().setProperty('USUARIOS', 'Nome1,Nome2');
}
