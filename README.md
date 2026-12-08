# Barraca do Baiano

esse projeto foi feito para uma lanchonete local, a **Barraca do Baiano**, e também faz parte dos meus estudos no curso de **Tecnologia em Sistemas para Internet (TSI) no IFRN**.

a ideia do site é ser bem simples: mostrar o cardápio, deixar a pessoa montar o pedido e no final mandar tudo pronto para o WhatsApp.

## como funciona

o cliente pode escolher os produtos pelo site, alterar quantidade, adicionar ou remover coisas do pedido e depois finalizar pelo WhatsApp.

na parte do pedido também dá para escolher a forma de pagamento:

- pix
- cartão
- dinheiro

se for dinheiro, também dá para informar se precisa de troco e para quanto.

quando a pessoa finaliza, o site monta uma mensagem com as informações do pedido e abre o WhatsApp.

## tecnologias

o projeto foi feito usando:

- HTML
- CSS
- JavaScript

não tem banco de dados, backend, login ou painel administrativo.

a ideia foi justamente deixar o projeto mais simples e fazer o pedido ser resolvido direto pelo WhatsApp.

## visual e cardápio

o site tem uma identidade inspirada no cardápio oficial, com fotos originais dos lanches, composições ilustrativas em WebP e animações em camadas que acompanham a rolagem. quem prefere menos movimento tem uma versão estática das composições.

os valores das bebidas foram atualizados, o suco é de maracujá e as sobremesas do dia são consultadas pelo WhatsApp, sem entrar no total do carrinho.

A montagem também pode ser reproduzida pelo botão abaixo da composição. O controle de movimento no rodapé permite pausar os efeitos e guarda somente essa preferência, sem modificar os dados do pedido.

## organização e testes

- `index.html`: estrutura das páginas.
- `css/style.css` e `css/redesign.css`: layout e identidade visual.
- `js/cardapio.js`: produtos e preços em centavos.
- `js/carrinho.js`: regras de pedido e armazenamento na sessão.
- `js/app.js`: interface.
- `js/cenas.js`: animações 2.5D e reprodução da montagem.
- `js/movimento.js` e `css/movimento.css`: entradas, efeitos e controle de movimento.
- `js/config.js`: horários, localização e contato (número ainda pendente de confirmação).

para testar localmente, rode `python -m http.server 8000` e abra `http://localhost:8000`.

`node --test tests/carrinho.test.cjs` verifica os cálculos e as regras do pedido. os testes de navegador usam Playwright e não enviam pedidos reais.

## responsividade

também tentei deixar o site funcionando bem tanto no computador quanto no celular, já que provavelmente a maioria das pessoas vai acessar o cardápio pelo telefone.

## informações da lanchonete

**horário:**

- segunda: 18h às 00h
- terça: 18h às 00h
- quarta: fechado
- quinta: 18h às 00h
- sexta: 18h às 00h
- sábado: 18h às 00h
- domingo: 18h às 00h

**localização:**

[ver no Google Maps](https://maps.app.goo.gl/Zz4Qt9jeWU53BLaF8)

## sobre o projeto

além de ser um projeto para uma lanchonete real, também estou usando ele para praticar coisas que vejo no curso de TSI, principalmente HTML, CSS, JavaScript, responsividade e organização de um projeto web.

ainda posso fazer algumas mudanças e melhorias no futuro conforme eu for aprendendo mais ou conforme a lanchonete precisar.

---



[clique aqui](https://i.pinimg.com/736x/1d/b0/9a/1db09a5920d4a2635c10bbeedda9d472.jpg)