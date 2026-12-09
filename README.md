# Bing Search Bot

Bing Search Bot é uma aplicação web em React que automatiza buscas no Bing a partir de consultas aleatórias. O usuário pode definir a quantidade de buscas, o intervalo entre elas, importar listas próprias de consultas e acompanhar o progresso.

> Projeto criado para fins educacionais. Use com responsabilidade: buscas automatizadas podem violar os termos de serviço de mecanismos de busca.

## Funcionalidades

- Buscas automáticas no Bing em abas do navegador.
- Quantidade de buscas configurável (1 a 50).
- Intervalo entre buscas configurável (mínimo e máximo em segundos).
- Modo de aba única (reutiliza uma única aba).
- Importação de consultas próprias (arquivos `.txt` ou `.json`).
- Histórico da sessão com opção de limpar.
- Contagem regressiva para a próxima busca.
- Parar buscas e fechar todas as abas abertas.
- Instruções de uso em modal acessível.
- Botão para trocar de tema manualmente (claro/escuro).
- Validação de entrada (1 a 50 buscas; atraso de 1 a 300 s) com mensagens de erro inline.
- Feedback visual alinhado ao tema (toasts e erros inline).

## Atalhos de teclado

- `Enter` no campo "Number of Searches:" inicia as buscas (quando nenhuma busca está em andamento).
- `Esc` interrompe as buscas em andamento (se houver) ou fecha o modal de instruções.
- `T` alterna entre o tema claro e escuro (mesmo do botão de troca de tema).

## Uso

1. Informe a **Quantidade de buscas** (entre 1 e 50).
2. (Opcional) Ajuste o **intervalo mínimo/máximo** entre buscas.
3. (Opcional) Ative o **modo de aba única**.
4. (Opcional) **Importe** um arquivo `.txt` (uma consulta por linha) ou `.json` (array de strings).
5. Clique em **Start Searches** para iniciar. Permita pop-ups no navegador.

> **Pop-ups:** se o navegador bloquear a janela, o app mostra o aviso "Pop-up blocked" e para. Libere pop-ups para este site e inicie de novo. No modo de aba única, manter a aba aberta evita novos bloqueios.
6. Clique em **Stop Searches** para interromper.
7. Clique em **Close all Tabs** para fechar todas as abas abertas.

### Requisitos do navegador

- Navegador moderno com suporte a pop-ups. Permita pop-ups para este site; caso contrário a busca para e exibe um aviso.

## Demonstração

![Interface](src/assets/image.png)

## Desenvolvimento

### Pré-requisitos

- [Node.js](https://nodejs.org/) 18 ou maior. A versão usada no desenvolvimento está em `.nvmrc` (22).
- npm (ou yarn)

Nota: use `npm ci` para instalar exatamente as versões do `package-lock.json`.

### Instalação

```bash
npm install
```

### Servidor de desenvolvimento

```bash
npm run dev
```

A aplicação estará disponível em `http://localhost:5173`.

### Build de produção

```bash
npm run build
```

### Lint

```bash
npm run lint
```

### Testes

```bash
npm run test
```

## Deploy

O projeto é publicado no GitHub Pages via GitHub Actions (`.github/workflows/pages-deploy.yml`). O caminho base é configurado pela variável `VITE_BASE_PATH` (padrão `/`).

## Contribuindo

Contribuições são bem-vindas! Abra uma issue ou envie um pull request.

## Licença

Este projeto está licenciado sob a licença MIT - veja o arquivo [LICENSE](LICENSE).

---

**Aviso:** Este projeto não é afiliado nem endossado pelo Bing ou pela Microsoft.

**Dê uma estrela ⭐ se você gostou do projeto!**
