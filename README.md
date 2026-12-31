# garimpo (versão online)

Esta é a branch **`site`**, a versão publicada em **https://batatinhafcbatatinha-pixel.github.io/garimpo-tech/**.

- **Coleta:** o GitHub Actions coleta as ofertas uma vez por dia, às 09:00 (horário de Brasília). O workflow fica na branch `main`, porque o GitHub só dispara agendamentos a partir da branch principal, e publica o conteúdo desta branch.
- **Atualizar:** não há botão nem seletor de intervalo. O F5 sempre traz a última coleta.
- **Versão local:** quem quiser escolher o intervalo da coleta e ver as ofertas na hora deve usar a branch `main`, rodando no próprio PC. Lá a Pichau e a Terabyte também funcionam por completo.

Ofertas de **informática com 50% de desconto ou mais**, cupons incluídos: CPU, GPU, monitores, TVs, notebooks, SSD, RAM, placas-mãe, fontes, gabinetes, coolers, videogames, controles, teclados, mouses e fones. Só aparecem produtos novos de marcas boas. Placa-mãe mostra quantos slots PCIe x16 tem (dá pra usar mais de uma placa de vídeo?), de que geração (PCIe 3.0/4.0/5.0) e quantos slots M.2 NVMe; processador e placa de vídeo também mostram a geração PCIe. Há cinco visões:

- **50%+ OFF:** desconto comprovado.
- **Radar de cupons:** posts de Telegram e Promobit sem preço "de".
- **Usados:** OLX e Enjoei, só em bom estado, de vendedor bem avaliado e bem abaixo do preço de novo (veja abaixo).
- **Cupons de loja:** cupons gerais das lojas.
- **Assinaturas:** promoções de jogos (Game Pass, EA Play, GTA+ da Rockstar), IA (ChatGPT, Claude, Gemini), software (Microsoft 365, Adobe, Canva) e streaming (Netflix, Spotify e outros) do Telegram e do Promobit nos últimos 7 dias, com preço por mês ou ano, duração, desconto e cupom. Planos de internet ou de celular "com Netflix incluso" ficam de fora.

**Fontes:** KaBuM (API), Amazon, Pato Loco, Terabyte (em parte), Promobit e os canais públicos do Telegram @pcdofafapromo, @ofertasbenevides, @ofertasdecomputador, @EconoMister, @LinksBrazil, @gamerdasofertas e @linguicapromocoes. A Pichau bloqueia os servidores do GitHub. Mercado Livre, Shopee e Magalu chegam pelo Telegram e pelo Promobit. Usados: Enjoei (busca pública); a OLX só funciona na versão local, porque bloqueia os servidores do GitHub.

**Expirados:** a cada coleta são apagados os itens encerrados: ofertas que o Promobit deixou de aprovar, posts do Telegram marcados como "esgotado", cupons esgotados e ofertas relâmpago do KaBuM que passaram do horário.

**Validade:** toda oferta tem prazo (`scraper/fresh.mjs`), e a página esconde sozinha o que vencer entre uma coleta e outra. Post do Telegram ou Promobit vale 72 h a partir da data do post (24 h no radar). Oferta de loja sai com 36 h sem o preço ser visto de novo ou com 15 dias no mesmo preço, porque aí já é o preço normal; só volta se cair mais de 3%. Usado sai com 36 h sem o anúncio ser visto de novo e, no Enjoei, assim que é vendido. Antes de publicar, `scraper/check.mjs` confere o arquivo e barra a publicação se achar oferta velha. Antes de publicar, a coleta abre os posts com link do Mercado Livre, da Amazon e do KaBuM (`scraper/links.mjs`) e tira o que esgotou ou ficou 15% mais caro (60% se o post tem cupom).

**TVs:** só LG, Samsung, Sony e TCL. Cada uma mostra (e filtra por) tamanho, resolução (HD, Full HD, 4K, 8K), taxa de atualização em Hz, tipo de tela (OLED, QD-OLED, Neo QLED, QNED, QLED, Mini LED, NanoCell, LED) e sistema (Google TV, Tizen, webOS…), quando o título traz essas informações.

**Histórico de preços:** a cada coleta o Garimpo guarda o menor preço do dia de cada modelo, juntando todas as lojas. Da KaBuM entra todo produto lido, não só as ofertas. Ele fica publicado junto com o site (`data/history.json`, 90 dias). O desconto anunciado é conferido contra a mediana dos 30 dias antes de a oferta aparecer:

- Se o desconto real fica abaixo de 50%, a oferta some da lista 50%+.
- Posts do Radar com histórico sobem para a 50%+ se chegarem a 50% de desconto real, e saem de tudo se não chegarem.

Enquanto o histórico de um modelo é curto, entra o do Zoom (o Buscapé fica de reserva), com no máximo 40 modelos por coleta. Com menos de 7 dias de dados, vale o preço "de" da loja, então confira sempre na página antes de comprar.

**Usados:** só aparece o que custa até 70% do preço de novo no histórico (todas as lojas, 30 dias) e não passa da mediana dos outros usados do mesmo modelo. Quando o "novo" do histórico é de marketplace com preço inflado (mais de 2,5× a mediana dos usados) ou não existe, a comparação é com os outros usados: até 80% da mediana deles. Preço muito abaixo dos outros usados é descartado como suspeito. Saem também os anúncios com defeito, avaria, "para peças", mineração ou "leia a descrição" no título ou na descrição, e os de vendedor com nota abaixo de 4,5 (no Enjoei, também com menos de 3 avaliações ou menos de 5 vendas; sem avaliação fica de fora). O frete por CEP em cada oferta existe só na versão local (branch `main`).
