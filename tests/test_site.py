"""Teste do site em navegador, sem enviar pedidos reais."""
from pathlib import Path
import subprocess
import sys
import time
from urllib.request import urlopen

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
URL = "http://127.0.0.1:8765/"


def main():
    server = subprocess.Popen(
        [sys.executable, "-m", "http.server", "8765", "--bind", "127.0.0.1"],
        cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    try:
        for _ in range(50):
            try:
                with urlopen(URL, timeout=1):
                    break
            except OSError:
                time.sleep(.1)
        else:
            raise RuntimeError("Servidor indisponível")
        with sync_playwright() as pw:
            browser = pw.chromium.launch()
            for width in [360, 390, 768, 1024, 1440]:
                page = browser.new_page(viewport={"width": width, "height": 850}, reduced_motion="reduce")
                errors = []
                page.on("pageerror", lambda error: errors.append(str(error)))
                page.goto(URL)
                page.locator(".cartao").first.wait_for()
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
                page.locator(".pular").focus()
                page.keyboard.press("Enter")
                assert page.locator("#cardapio").evaluate("el => el === document.activeElement")
                page.locator('[data-produto="x-baiano"]').click()
                product = page.locator("#dlg-produto")
                assert product.is_visible()
                product.get_by_role("button", name="Adicionar ao pedido", exact=True).click()
                product.wait_for(state="hidden")
                page.locator("header [data-abrir-pedido]").click()
                order = page.locator("#dlg-pedido")
                assert order.is_visible()
                assert order.locator(".item").count() == 1
                # Registra os eventos reais para identificar cliques perdidos.
                page.evaluate("""() => {
                    window.eventosPedido = [];
                    for (const tipo of ['pointerdown', 'pointerup', 'click']) {
                        document.addEventListener(tipo, e => {
                            const botao = e.target.closest?.('button');
                            window.eventosPedido.push({
                                tipo, alvo: e.target.tagName,
                                acao: botao?.dataset.acao,
                                texto: botao?.getAttribute('aria-label'),
                                x: e.clientX, y: e.clientY,
                                quantidade: BB.carrinho.quantidade(),
                            });
                        }, true);
                    }
                }""")
                try:
                    order.locator('[data-acao="mais"]').click()
                    expect(order.locator(".item output")).to_have_text("2")
                except Exception:
                    print(f"Falha em {width}px: ", page.evaluate("""() => ({
                        eventos: window.eventosPedido,
                        quantidade: BB.carrinho.quantidade(),
                        aberto: document.querySelector('#dlg-pedido').open,
                        foco: document.activeElement?.outerHTML.slice(0, 200)
                    })"""), flush=True)
                    print("Erros JS:", errors, flush=True)
                    raise
                page.keyboard.press("Escape")
                order.wait_for(state="hidden")
                page.reload()
                page.locator("header [data-abrir-pedido]").click()
                expect(order.locator(".item output")).to_have_text("2")
                page.keyboard.press("Escape")
                order.wait_for(state="hidden")
                # As três composições devem carregar com transparência e resolução adequada.
                for classe in [".burger-final", ".batata__imagem", ".bebidas-final"]:
                    imagem = page.locator(classe)
                    imagem.evaluate("el => el.closest('[data-cena]').scrollIntoView({block: 'center'})")
                    expect(imagem).to_be_visible()
                    page.wait_for_function(
                        "(seletor) => { const img = document.querySelector(seletor); return img.complete && img.naturalWidth >= 640; }",
                        arg=classe,
                    )
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
                assert not errors, errors
                print(f"{width}px: layout, teclado, produto, pedido e persistência OK", flush=True)
                page.close()
            # Fluxo com animações ativas, reprodução da cena e preferência persistida.
            page = browser.new_page(viewport={"width": 390, "height": 850}, reduced_motion="no-preference")
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.goto(URL)
            montagem = page.get_by_role("button", name="Ver montagem", exact=True)
            expect(montagem).to_be_visible()
            montagem.click()
            expect(page.get_by_role("button", name="Repetir montagem")).to_be_visible()
            page.wait_for_function("() => Number(document.querySelector('.burger-final').style.opacity) >= .99")
            page.locator('[data-produto="x-baiano"]').click()
            produto = page.locator("#dlg-produto")
            ingrediente = produto.locator('input[name="ingrediente"]').first
            ingrediente.uncheck()
            expect(produto.locator(".personalizacao-resumo")).to_have_text("1 ingrediente retirado")
            produto.locator('input[name="extra"]').first.check()
            expect(produto.locator(".personalizacao-resumo")).to_have_text("1 ingrediente retirado · 1 acréscimo")
            produto.get_by_role("button", name="Adicionar ao pedido", exact=True).click()
            produto.wait_for(state="hidden")
            pausa = page.locator(".controle-movimento")
            pausa.click()
            expect(pausa).to_have_attribute("aria-pressed", "true")
            expect(page.locator(".montagem-controle")).to_be_disabled()
            page.reload()
            expect(pausa).to_have_attribute("aria-pressed", "true")
            assert page.evaluate("document.documentElement.classList.contains('movimento-pausado')")
            pausa.click()
            expect(pausa).to_have_attribute("aria-pressed", "false")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            assert not errors, errors
            page.close()
            browser.close()
    finally:
        server.terminate()
        server.wait()


if __name__ == "__main__":
    main()
