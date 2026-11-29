# Cabe no Limite

Conversor de imagens JPG, PNG e WebP com limite opcional de tamanho. Escolha uma imagem, indique o formato de saída e defina um teto em KB ou MB se o destino exigir. Deixe o campo vazio para manter a resolução e converter na qualidade máxima do formato. A conversão e a comparação ocorrem no navegador.

**Status** · Lançado na Semana 07 do Desafio 12x12 em 29/11/2026.

[Abrir o conversor](https://jakemerson.github.io/desafio-12x12/cabe-no-limite/) · [Vitrine do Desafio 12x12](https://jakemerson.github.io/desafio-12x12/)

Stack · Vite, React, TypeScript, Tailwind CSS, Lucide React e Canvas.

## Executar

Com Node.js 22.13 ou superior, a partir desta pasta:

```bash
npm ci
npm run dev
```

`npm run build` gera o site estático em `dist/`. Use `npm run preview` para conferir o build localmente. O `railway.json` configura o build e a porta dinâmica no Railway.

## Validar

```bash
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Com Google Chrome instalado, execute `PLAYWRIGHT_CHROMIUM_CHANNEL=chrome npm run test:e2e` para usar o navegador do sistema.

- [Requisitos do produto](PRD.md)
- [Instruções de manutenção](AGENTS.md)
- [Roadmap](.planning/ROADMAP.md)
- [Licenças das dependências distribuídas](public/THIRD-PARTY-LICENSES.txt)
