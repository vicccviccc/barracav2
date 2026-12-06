"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

// carrega o carrinho sem navegador ou acesso ao WhatsApp
function criarCarrinho(dados = new Map()) {
  const contexto = vm.createContext({
    sessionStorage: {
      getItem: chave => dados.get(chave) ?? null,
      setItem: (chave, valor) => dados.set(chave, valor)
    }
  });
  contexto.window = contexto;
  for (const arquivo of ["config.js", "cardapio.js", "carrinho.js"]) {
    const codigo = fs.readFileSync(path.join(__dirname, "../js", arquivo), "utf8");
    vm.runInContext(codigo, contexto);
  }
  return contexto.BB.carrinho;
}

test("calcula o preço pelo cardápio, não pelo valor recebido", () => {
  const c = criarCarrinho();
  assert.equal(c.adicionar({ produtoId: "x-baiano", qtd: 2, preco: 1, extras: ["ovo", "ovo", "inexistente"] }).ok, true);
  assert.equal(c.total(), 3400);
  assert.equal(c.quantidade(), 2);
});

test("valida as opções de produtos", () => {
  const c = criarCarrinho();
  assert.equal(c.adicionar({ produtoId: "batata-tradicional", opcaoId: "inexistente" }).ok, false);
  assert.equal(c.adicionar({ produtoId: "batata-tradicional", opcaoId: "g" }).ok, true);
  assert.equal(c.total(), 2000);
});

test("não aceita valores inválidos para o troco", () => {
  const c = criarCarrinho();
  for (const valor of [Infinity, -100, NaN, Number.MAX_SAFE_INTEGER + 1]) {
    c.definirTrocoPara(valor);
    assert.equal(c.trocoPara, 0);
  }
  c.definirTrocoPara(5000);
  assert.equal(c.trocoPara, 5000);
});

test("limita quantidades e ignora valores não finitos", () => {
  const c = criarCarrinho();
  c.adicionar({ produtoId: "x-baiano", qtd: Infinity });
  assert.equal(c.quantidade(), 1);
  const id = c.itens[0].id;
  c.definirQtd(id, 999);
  assert.equal(c.quantidade(), 20);
  c.definirQtd(id, NaN);
  assert.equal(c.quantidade(), 1);
  c.definirQtd(id, -10);
  assert.equal(c.quantidade(), 1);
});

test("desfazer remoção junta produtos iguais e respeita o limite", () => {
  const c = criarCarrinho();
  c.adicionar({ produtoId: "x-baiano", qtd: 3 });
  const removido = c.remover(c.itens[0].id);
  c.adicionar({ produtoId: "x-baiano", qtd: 2 });
  assert.equal(c.restaurar(removido.item, removido.pos), true);
  assert.equal(c.itens.length, 1);
  assert.equal(c.quantidade(), 5);
  c.definirQtd(c.itens[0].id, 19);
  c.restaurar(removido.item, removido.pos);
  assert.equal(c.quantidade(), 20);
  assert.equal(c.restaurar({ produtoId: "inexistente" }, 0), false);
});

test("recupera o pedido da aba sem aceitar preços salvos", () => {
  const dados = new Map();
  const c = criarCarrinho(dados);
  c.adicionar({ produtoId: "x-baiano", qtd: 2, extras: ["ovo"] });
  c.definirNomeCliente("Cliente teste");
  c.definirTipoEntrega("retirada");
  c.definirPagamento("pix");
  const salvo = JSON.parse(dados.get("bb-pedido-v1"));
  salvo.itens[0].preco = 1;
  dados.set("bb-pedido-v1", JSON.stringify(salvo));
  const novo = criarCarrinho(dados);
  assert.equal(novo.total(), 3400);
  assert.equal(novo.nomeCliente, "Cliente teste");
  assert.equal(novo.tipoEntrega, "retirada");
  assert.equal(novo.pagamento, "pix");
});

test("confere os campos obrigatórios antes de criar o link", () => {
  const c = criarCarrinho();
  assert.equal(c.linkWhatsApp().erro, "vazio");
  c.adicionar({ produtoId: "x-baiano" });
  assert.equal(c.linkWhatsApp().erro, "nome");
  c.definirNomeCliente("Cliente teste");
  assert.equal(c.linkWhatsApp().erro, "entrega");
  c.definirTipoEntrega("delivery");
  assert.equal(c.linkWhatsApp().erro, "endereco");
  c.definirEnderecoEntrega("Rua de teste");
  assert.equal(c.linkWhatsApp().erro, "pagamento");
  c.definirPagamento("cartao");
  assert.equal(c.linkWhatsApp().erro, "tipo-cartao");
  c.definirPagamento("dinheiro");
  assert.equal(c.linkWhatsApp().erro, "troco-opcao");
  c.definirPrecisaTroco(true);
  c.definirTrocoPara(100);
  assert.equal(c.linkWhatsApp().erro, "troco-valor");
  c.definirTrocoPara(5000);
  const link = new URL(c.linkWhatsApp().url);
  assert.equal(link.hostname, "wa.me");
  assert.match(link.searchParams.get("text"), /Cliente teste/);
  assert.match(link.searchParams.get("text"), /Rua de teste/);
  c.definirPagamento("pix");
  assert.equal(c.trocoPara, 0);
  assert.equal(c.precisaTroco, null);
});

test("continua funcionando com armazenamento inválido", () => {
  const dados = new Map([["bb-pedido-v1", "{"]]);
  const c = criarCarrinho(dados);
  assert.equal(c.quantidade(), 0);
  assert.equal(c.adicionar({ produtoId: "x-baiano" }).ok, true);
  assert.equal(c.quantidade(), 1);
});

test("cardápio atualizado e cenário de R$ 60 com troco", () => {
  const c = criarCarrinho();
  assert.equal(c.produto("refri-600").preco, 900);
  assert.equal(c.produto("refri-1l").preco, 1000);
  assert.equal(c.produto("refri-2l").preco, 2000);
  assert.equal(c.produto("refri-ks-200").nome, "Refrigerante 250ml");
  assert.equal(c.adicionar({ produtoId: "x-tudo", qtd: 2, removidos: ["tomate","pão"], extras: ["ovo"] }).ok, true);
  assert.equal(c.adicionar({ produtoId: "refri-1l", qtd: 1 }).ok, true);
  assert.equal(c.total(), 6000);
  assert.deepEqual([...c.itens[0].removidos], ["tomate"]);
  assert.equal(c.adicionar({ produtoId: "sobremesas" }).ok, false);
  c.definirNomeCliente("Cliente teste");
  c.definirTipoEntrega("delivery");
  c.definirEnderecoEntrega("Rua de teste");
  c.definirPagamento("dinheiro");
  c.definirPrecisaTroco(true);
  c.definirTrocoPara(5000);
  assert.equal(c.linkWhatsApp().erro, "troco-valor");
  c.definirTrocoPara(10000);
  assert.equal(new URL(c.linkWhatsApp().url).hostname, "wa.me");
});

test("suco de maracujá mantém o valor de R$ 3", () => { const c = criarCarrinho(); assert.equal(c.produto("suco-extra").nome, "Suco de maracujá"); assert.equal(c.adicionar({ produtoId: "suco-extra" }).ok, true); assert.equal(c.total(), 300); });

test("pedido salvo antes do reajuste recupera bebidas com os valores atuais", () => {
  const dados = new Map([["bb-pedido-v1", JSON.stringify({
    itens: [
      {produtoId:"refri-1l",opcaoId:"pepsi",qtd:2,preco:700},
      {produtoId:"refri-600",qtd:1,preco:700},
      {produtoId:"suco-extra",qtd:1,preco:300}
    ]
  })]]);
  const c = criarCarrinho(dados);
  assert.equal(c.quantidade(),4);
  assert.equal(c.total(),3200);
  assert.equal(c.itens[0].opcaoId,null);
});
test("bebidas e batatas compartilham o carrinho sem aceitar extras indevidos", () => {
  const c = criarCarrinho();
  assert.equal(c.adicionar({produtoId:"refri-2l",extras:["ovo"],qtd:1}).ok,true);
  assert.equal(c.adicionar({produtoId:"batata-tradicional",opcaoId:"p",qtd:1}).ok,true);
  assert.equal(c.total(),3500);
  assert.equal(c.itens[0].extras.length,0);
});
