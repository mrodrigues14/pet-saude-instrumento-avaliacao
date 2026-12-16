# Publicar o instrumento num link próprio

O instrumento é uma página estática (GitHub Pages). Fora do claude.ai, a lista compartilhada de avaliações fica numa Planilha Google do GT 2, que recebe os dados por um Apps Script.

## 1. Criar a planilha e o script (uma vez)

1. Crie uma planilha nova no Google Drive do GT 2, por exemplo "Avaliações das Salas de Situação".
2. Na planilha, abra **Extensões > Apps Script**, apague o conteúdo e cole o arquivo `ferramentas/planilha-apps-script.gs`.
3. No fim do código, troque `TROQUE-POR-UMA-CHAVE-DA-EQUIPE` pela chave que a equipe vai usar para entrar (uma frase fácil de passar, sem espaços nas pontas).
4. Salve, escolha a função **definirChave** no menu de cima e clique em **Executar**. Autorize com a conta do GT.
5. Clique em **Implantar > Nova implantação**, tipo **App da Web**:
   - Executar como: **Eu**
   - Quem pode acessar: **Qualquer pessoa**
6. Copie o endereço que termina em `/exec`.

## 2. Ligar a página à planilha

Cole o endereço em `config.js`:

```js
window.SDS_PLANILHA = 'https://script.google.com/macros/s/.../exec';
```

Faça commit e push. O GitHub Pages publica sozinho em alguns minutos.

## Como fica a planilha

- Aba **avaliacoes**: uma linha por avaliação, com sala, data da visita, quem avaliou, nota, nível, quando e por quem foi salva. A última coluna guarda os dados completos: não edite à mão.
- Aba **links**: os links de avaliação gerados na Gestão (sala, tipo, para quem, prazo).
- Aba **salas_cadastradas**: salas e UBS acrescentadas pela Gestão, além das 4 do cadastro original.
- Aba **instrumento_versoes**: cada versão do instrumento salva na aba Configurações (perguntas, opções de resposta e métricas). Avaliações guardam a versão em que foram feitas.
- Aba **itens_painel**: uma linha por item avaliado, no mesmo formato de `avaliacoes.csv` do painel. O Power BI pode ler esta aba direto.

## Segurança

Só quem tem a chave lê ou grava. Para trocar a chave, mude o texto em `definirChave`, execute de novo e avise a equipe. O endereço do script fica público na página, mas sem a chave ele não entrega nem aceita dados. A exceção são os links de avaliação: quem tem um link abre só aquele link e salva só a avaliação dele, sem ver as outras. Por enquanto a Gestão abre para qualquer pessoa com a chave da equipe; separar uma chave da coordenação fica para a próxima etapa.
