# Plano de implementação do conversor local

**Objetivo** · Converter uma imagem para JPG, PNG ou WebP com limite opcional.

**Arquitetura** · O módulo `src/conversion.ts` valida o arquivo, interpreta o teto e usa um encoder Canvas para produzir um Blob verificado. `src/App.tsx` controla seleção, opções, comparação e download em uma única página. [Especificação](../../../PRD.md).

**Interface** · A área de escolha e prévia fica à esquerda das opções no desktop e acima delas no celular. A paleta clara usa fundo #f6f7f9, superfície #ffffff, texto #111b2e, texto secundário #445268 e azul #2145cc para ação. A tipografia é sans-serif com números tabulares nas medidas. A área de arquivo ocupa o espaço dominante e vira a comparação após a conversão.

- [x] Escrever e executar os testes do teto opcional e da busca por um arquivo dentro do limite. Verificar o vermelho antes de implementar.
- [x] Implementar `parseLimit`, `fitImage`, `openImage` e `convertImage` em `src/conversion.ts`. Usar `npm test` para confirmar formatos, dimensões e limites.
- [x] Validar pelo Chromium a conversão WebP para PNG sem teto, a compressão, o download e o tratamento de erros. Criar os testes em `e2e/conversion.spec.ts`.
- [x] Integrar o motor à tela e executar lint, tipagem, testes, build e testes de navegador sobre o build servido em subdiretório.
