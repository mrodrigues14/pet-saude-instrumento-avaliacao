# Instrumento de avaliação das Salas de Situação (GT 2 PET-Saúde Digital UnB)

Versão 1, para validação com a coordenação do GT 2 e piloto na Sala de Situação da Região Norte.

- `index.html`: formulário web (só seletores), resultado, avaliações salvas e leitura do PDF preenchido
- `instrumento.js`: dimensões, itens, opções e listas. **Edite aqui** para mudar o instrumento
- `formulario-avaliacao.pdf`: formulário PDF preenchível (gerado a partir de `instrumento.js`)
- `ferramentas/gerar-pdf.mjs`: gera o PDF de novo (`npm install` e depois `npm run pdf`)

## Como funciona

Aplicação por avaliador externo (PET, residentes, coordenação) em visita, registrando também a visão da equipe da sala.
6 dimensões (estrutura; equipe e processo de trabalho; dados e fontes; análise e monitoramento; produção e divulgação; uso para decisão), 5 itens cada, 4 opções por item (0 a 3) e a evidência (vista, só relatada, não apresentada).
Nota da dimensão = soma das notas ÷ máximo possível. Nota da sala = média das dimensões. Inicial < 40%, Em estruturação 40% a 69%, Consolidada ≥ 70%.

## PDF

O PDF é preenchido no computador ou celular (leitor que aceite formulários) e carregado na aba "Formulário PDF"; o sistema lê as marcações. PDF impresso e marcado à caneta não é lido.

## Painel

"Copiar dados para o painel" gera linhas no formato `AvaliacaoID;Região;Sala;Data;Função;Respondente;Dimensão;Item;Descrição;NotaAvaliador;NotaEquipe;Evidência`, para colar em `avaliacoes.csv` na pasta de dados do painel.

Base: POP de Criação de Sala de Situação (SDS/UnB), conceito de Sala de Situação da OPAS e do Ministério da Saúde, notas metodológicas do Componente Qualidade da APS.

## Link próprio

Fora do claude.ai, a página roda no GitHub Pages e guarda as avaliações numa Planilha Google do GT 2. O passo a passo está em `docs/publicar.md`.
