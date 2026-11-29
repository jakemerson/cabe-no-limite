# Cabe no Limite

No workspace do Desafio 12x12, as diretrizes do arquivo `../AGENTS.md` também se aplicam. Consulte o [PRD](PRD.md) para escopo e critérios de aceite e a pasta [.planning](.planning/) para o estado do trabalho.

- Mantenha a stack Vite, React, TypeScript, Tailwind CSS e Lucide React. Use `base: './'` para suportar publicação em subdiretórios.
- Processe as imagens no navegador com Canvas. Preserve as dimensões originais sempre que possível e confirme o tipo e o número de bytes no arquivo gerado antes de liberar o download.
- Aceite uma imagem por vez e mantenha os formatos JPG, PNG e WebP neste MVP. Use fundo branco ao exportar transparência para JPG.
- Preserve a interface em pt-BR, a navegação por teclado, o foco visível e os temas claro e escuro.
- Cubra mudanças na conversão e no limite com testes antes de modificar o motor. Valide com `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` e `npm run test:e2e`.
