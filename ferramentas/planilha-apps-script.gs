/**
 * Banco da lista de avaliações das Salas de Situação (GT 2 PET-Saúde Digital).
 * Cole este código em Extensões > Apps Script da planilha e siga docs/publicar.md.
 */
const ABA_AVAL = 'avaliacoes';
const CAB_AVAL = ['ID', 'Sala', 'Região', 'Data da visita', 'Quem avaliou', 'Função', 'Quem respondeu',
  'Nota (%)', 'Nível', 'Itens respondidos', 'Salva em', 'Salva por', 'Dados (não editar)'];
const ABA_ITENS = 'itens_painel';
const CAB_ITENS = ['AvaliacaoID', 'SalaID', 'Região', 'Sala', 'Data', 'Função', 'Respondente', 'Dimensão', 'Item',
  'Descrição', 'NotaAvaliador', 'NotaEquipe', 'Evidência'];

function aba_(nome, cab) {
  const ss = SpreadsheetApp.getActive();
  let s = ss.getSheetByName(nome);
  if (!s) { s = ss.insertSheet(nome); s.appendRow(cab); s.setFrozenRows(1); }
  return s;
}
function resposta_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
function doGet() { return resposta_({ ok: true, servico: 'lista de avaliações do GT 2' }); }

function doPost(e) {
  let corpo;
  try { corpo = JSON.parse(e.postData.contents); } catch (err) { return resposta_({ ok: false, erro: 'formato' }); }
  const chave = PropertiesService.getScriptProperties().getProperty('CHAVE');
  if (!chave || corpo.chave !== chave) return resposta_({ ok: false, erro: 'chave' });
  const trava = LockService.getScriptLock();
  trava.waitLock(20000);
  try {
    if (corpo.acao === 'listar') return resposta_({ ok: true, avaliacoes: listar_() });
    if (corpo.acao === 'salvar') { salvar_(corpo); return resposta_({ ok: true }); }
    if (corpo.acao === 'excluir') { excluir_(String(corpo.id || '')); return resposta_({ ok: true }); }
    return resposta_({ ok: false, erro: 'acao' });
  } finally { trava.releaseLock(); }
}

function listar_() {
  const s = aba_(ABA_AVAL, CAB_AVAL), n = s.getLastRow();
  if (n < 2) return [];
  return s.getRange(2, CAB_AVAL.length, n - 1, 1).getValues()
    .map(r => { try { return JSON.parse(r[0]); } catch (err) { return null; } }).filter(Boolean);
}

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
  const linha = [id, a.sala || '', a.regiao || '', a.data || '', a.avaliador || '', a.funcao || '', a.respondente || '',
    r.nota, r.nivel || '', r.itens, a.atualizadoEm || '', a.atualizadoPor || '', JSON.stringify(a)];
  const i = linhaDoId_(s, id);
  if (i > 0) s.getRange(i, 1, 1, linha.length).setValues([linha]); else s.appendRow(linha);
  excluirItens_(id);
  const L = corpo.linhas || [];
  if (L.length) { const t = aba_(ABA_ITENS, CAB_ITENS); t.getRange(t.getLastRow() + 1, 1, L.length, CAB_ITENS.length).setValues(L.map(l => CAB_ITENS.map((_, k) => l[k] == null ? '' : l[k]))); }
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
}
