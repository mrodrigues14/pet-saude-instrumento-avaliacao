// Gera o formulário PDF preenchível a partir de instrumento.js. Uso: npm run pdf
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = fs.readFileSync(path.join(raiz, 'instrumento.js'), 'utf8');
const INS = JSON.parse(src.slice(src.indexOf('{'), src.lastIndexOf('}') + 1));

const NAVY = rgb(0.149, 0.204, 0.424), GOLD = rgb(0.729, 0.576, 0.09), INK = rgb(0.114, 0.137, 0.251), MUT = rgb(0.373, 0.4, 0.502), LINE = rgb(0.886, 0.898, 0.933);
const W = 595.28, H = 841.89, M = 36;
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

const pdf = await PDFDocument.create();
pdf.setTitle('Instrumento de avaliação das Salas de Situação');
pdf.setAuthor('GT 2 PET-Saúde Digital UnB');
const f = await pdf.embedFont(StandardFonts.Helvetica), fb = await pdf.embedFont(StandardFonts.HelveticaBold);
const logo = await pdf.embedPng(fs.readFileSync(path.join(raiz, 'logo-branco.png')));
const form = pdf.getForm();

let page, y, pn = 0;
function rodape() {
  page.drawText(`Instrumento de avaliação das Salas de Situação | versão ${INS.versao} | GT 2 PET-Saúde Digital UnB`, { x: M, y: 20, size: 7, font: f, color: MUT });
  page.drawText(`página ${pn}`, { x: W - M - 40, y: 20, size: 7, font: f, color: MUT });
}
function nova(cabecalho = false) {
  if (page) rodape();
  page = pdf.addPage([W, H]); pn++;
  if (cabecalho) {
    page.drawRectangle({ x: 0, y: H - 70, width: W, height: 70, color: NAVY });
    page.drawRectangle({ x: 0, y: H - 74, width: W, height: 4, color: GOLD });
    const s = 46 / logo.height;
    page.drawImage(logo, { x: M, y: H - 58, width: logo.width * s, height: 46 });
    page.drawText('Instrumento de avaliação das Salas de Situação', { x: M + logo.width * s + 16, y: H - 34, size: 15, font: fb, color: rgb(1, 1, 1) });
    page.drawText(`Aplicação por avaliador externo, com a visão da equipe | versão ${INS.versao}`, { x: M + logo.width * s + 16, y: H - 50, size: 9, font: f, color: rgb(0.79, 0.82, 0.96) });
    y = H - 96;
  } else {
    page.drawRectangle({ x: 0, y: H - 6, width: W, height: 6, color: NAVY });
    y = H - 34;
  }
}
function quebra(t, tam, larg, fonte = f) {
  const ps = t.split(' '), ls = []; let l = '';
  for (const p of ps) { const c = l ? l + ' ' + p : p; if (fonte.widthOfTextAtSize(c, tam) > larg && l) { ls.push(l); l = p } else l = c }
  if (l) ls.push(l); return ls;
}
function texto(t, { x = M, tam = 9, fonte = f, cor = INK, larg = W - 2 * M, ent = 1.3 } = {}) {
  for (const l of quebra(t, tam, larg, fonte)) { page.drawText(l, { x, y, size: tam, font: fonte, color: cor }); y -= tam * ent }
}
function radio(grupo, valor, x, yy) {
  grupo.addOptionToPage(valor, page, { x, y: yy, width: 10, height: 10, borderWidth: 1, borderColor: NAVY, backgroundColor: rgb(1, 1, 1) });
}
function grade(nome, titulo, opcoes, colunas) {
  page.drawText(titulo, { x: M, y, size: 9, font: fb, color: NAVY }); y -= 14;
  const g = form.createRadioGroup(nome), lw = (W - 2 * M) / colunas;
  opcoes.forEach((o, i) => {
    const c = i % colunas, x = M + c * lw;
    if (c === 0 && i) y -= 15;
    radio(g, String(i), x, y - 2);
    page.drawText(o, { x: x + 15, y, size: 8.5, font: f, color: INK });
  });
  y -= 22;
}
function lista(nome, x, w, ops) {
  const d = form.createDropdown(nome); d.addOptions(ops);
  d.addToPage(page, { x, y: y - 4, width: w, height: 16, font: f, borderColor: NAVY, borderWidth: 1, textColor: INK });
}

// página 1: identificação
nova(true);
texto('Como preencher: marque uma opção por linha. No computador ou no celular, salve o PDF e carregue no sistema, que lê as marcações. Impresso, marque com caneta e depois passe as respostas para o formulário web.', { tam: 8.5, cor: MUT });
y -= 8;
page.drawText('1. Identificação', { x: M, y, size: 12, font: fb, color: NAVY }); y -= 20;
grade('id_regiao', 'Região de saúde', INS.regioes, 3);
grade('id_sala', 'Sala avaliada', INS.salas, 3);
page.drawText('Data da visita', { x: M, y, size: 9, font: fb, color: NAVY }); y -= 16;
page.drawText('Dia', { x: M, y, size: 8.5, font: f, color: MUT }); lista('id_dia', M + 22, 46, Array.from({ length: 31 }, (_, i) => String(i + 1)));
page.drawText('Mês', { x: M + 90, y, size: 8.5, font: f, color: MUT }); lista('id_mes', M + 114, 90, MESES);
page.drawText('Ano', { x: M + 226, y, size: 8.5, font: f, color: MUT }); lista('id_ano', M + 250, 56, ['2026', '2027', '2028', '2029']);
y -= 26;
grade('id_funcao', 'Função de quem avalia', INS.funcoes, 3);
grade('id_respondente', 'Quem respondeu pela equipe da sala', INS.respondentes, 2);
y -= 4;
page.drawText('2. Escala', { x: M, y, size: 12, font: fb, color: NAVY }); y -= 16;
texto('Cada item tem 4 opções, da 0 (não existe) à 3 (consolidado). Na coluna AV, o avaliador marca a opção que a evidência comprova. Na coluna EQ, marca a opção que a equipe da sala diz que tem. Em Evidência, registre se ela foi vista, só relatada ou não apresentada. Sem evidência vista, o avaliador não deve marcar acima de 1.', { tam: 8.5 });
y -= 6;
texto('Resultado: a nota de cada dimensão é a soma das notas dividida pelo máximo possível. A nota da sala é a média das 6 dimensões. Inicial: abaixo de 40%. Em estruturação: de 40% a 69%. Consolidada: 70% ou mais.', { tam: 8.5, cor: MUT });

// itens
const ALT_ITEM = 108;
INS.dimensoes.forEach((d, i) => {
  if (y < 150) nova(); else y -= 8;
  page.drawRectangle({ x: M, y: y - 6, width: W - 2 * M, height: 22, color: NAVY });
  page.drawText(`${i + 1}. ${d.n}`, { x: M + 8, y, size: 11, font: fb, color: rgb(1, 1, 1) });
  page.drawText(d.d, { x: M + 16 + fb.widthOfTextAtSize(`${i + 1}. ${d.n}`, 11), y: y + 1, size: 8, font: f, color: rgb(0.79, 0.82, 0.96) });
  y -= 26;
  d.itens.forEach(([t, ev, ops], j) => {
    if (y < 50 + ALT_ITEM) { nova(); }
    page.drawText(`${i + 1}.${j + 1}  ${t}`, { x: M, y, size: 9.5, font: fb, color: INK }); y -= 12;
    page.drawText(`Evidência a verificar: ${ev}`, { x: M + 18, y, size: 8, font: f, color: MUT }); y -= 13;
    page.drawText('AV', { x: M + 19, y, size: 7, font: fb, color: NAVY });
    page.drawText('EQ', { x: M + 45, y, size: 7, font: fb, color: GOLD }); y -= 12;
    const av = form.createRadioGroup(`av_${i + 1}_${j + 1}`), eq = form.createRadioGroup(`eq_${i + 1}_${j + 1}`);
    ops.forEach((o, k) => {
      radio(av, String(k), M + 19, y - 2); radio(eq, String(k), M + 45, y - 2);
      page.drawText(`${k}  ${o}`, { x: M + 66, y, size: 8.5, font: f, color: INK }); y -= 13;
    });
    page.drawText('Evidência:', { x: M + 19, y, size: 8, font: fb, color: MUT });
    const evg = form.createRadioGroup(`ev_${i + 1}_${j + 1}`);
    let x = M + 70;
    INS.evidencia.forEach((e, k) => { radio(evg, String(k), x, y - 2); page.drawText(e, { x: x + 14, y, size: 8, font: f, color: INK }); x += 22 + f.widthOfTextAtSize(e, 8) + 14; });
    y -= 10;
    page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.5, color: LINE }); y -= 14;
  });
});
rodape();
form.updateFieldAppearances(f);
const out = path.join(raiz, 'formulario-avaliacao.pdf');
fs.writeFileSync(out, await pdf.save());
console.log('PDF gerado:', out, 'campos:', form.getFields().length, 'páginas:', pn);
