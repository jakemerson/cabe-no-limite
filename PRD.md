# Cabe no Limite

## Problema e público

Formulários, sistemas de inscrição e portais aceitam formatos e tamanhos específicos. Quem tem uma foto em WebP e precisa enviá-la em PNG, ou precisa entregar uma imagem de até 500 KB, deve conseguir preparar e verificar o arquivo em um só lugar.

## Fluxo principal

1. Escolher ou arrastar uma imagem JPG, PNG ou WebP.
2. Escolher o formato de saída, incluindo o mesmo formato para reduzir o arquivo.
3. Preencher um teto opcional em KB ou MB. O campo vazio mantém a largura e altura originais e usa a maior qualidade que o encoder oferece para o formato.
4. Converter e conferir as dimensões, a prévia e o tamanho em bytes antes de baixar.

## Requisitos de aceite

- Converter WebP para PNG com campo vazio e manter as dimensões e a transparência.
- Converter entre JPG, PNG e WebP e validar o MIME real do resultado. Compor transparência sobre fundo branco na saída JPG.
- Interpretar KB e MB em base decimal e aceitar vírgula ou ponto como separador decimal.
- Com limite, priorizar a resolução e ajustar a qualidade de JPG/WebP. Reduzir as dimensões mantendo a proporção quando necessário. Para PNG, ajustar as dimensões preservando a transparência.
- Liberar o download somente quando os bytes reais do resultado respeitarem o limite. Mostrar um erro acionável se o teto for impossível para o formato.
- Aceitar seleção pelo teclado, mostrar erros e progresso, permitir baixar o resultado e converter a imagem original novamente.
- Executar o fluxo inteiro localmente em uma página responsiva com temas claro e escuro.

## Fora do MVP

Conversão em lote, HEIC, AVIF, SVG, GIF e preservação de animações ou metadados.

## Publicação

Lançado na Semana 07 do Desafio 12x12. [Demo no GitHub Pages](https://jakemerson.github.io/desafio-12x12/cabe-no-limite/).
