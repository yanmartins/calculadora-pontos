# Memórias do projeto — Calculadora de Pontos

Contexto acumulado do desenvolvimento: decisões, regras de negócio, integrações e combinados. É a referência para
quem (pessoa ou IA) for mexer no projeto. Sem dados pessoais, tokens ou dados reais de ponto.

## O que é

App pessoal para acompanhar o ponto: batidas do dia, metas de saída, banco de horas, projeção para zerar o saldo,
calendário do período (feriados, abonos, férias, atestados) e o espelho do Ícarus (sistema de ponto da empresa).

## Entrega e build

- Desde 2026-11-19 a entrega é **um único HTML**: `npm run build` gera `dist/calculadora-pontos.html`, que abre por
  `file://`. PWA (manifest + service worker) foi removido; o app desregistra o SW antigo. Não reintroduzir arquivos
  extras na entrega.
- Fonte em `src/`:
  - `src/html/`: parciais;
  - `src/js/`: fatias de um mesmo escopo, concatenadas **em ordem alfabética** dentro de uma IIFE (por isso o prefixo
    numérico: `00-tema.js`, `01-regras.js`…). Funções declaradas são visíveis entre arquivos;
  - `src/styles/`: importados em ordem alfabética.
- `extras/abrir-app.*` servem o `dist/` em `localhost:8000` (os dados antigos ficam nessa origem; não mudar a porta) e
  abrem uma janela de app. Em `file://` não há notificações.
- Ícones: Material Symbols reduzido à lista de `src/fonts/icones.txt` → ícone novo precisa entrar lá e rodar
  `npm run fonts`. Nos temas Aero os ícones são desenhos autorais (`scripts/icones-aero.mjs`, `npm run icons-aero`, `22-icones-aero.js`): vetores em três quartos, com espessura e sombreado macio, convertidos em bitmaps de 16, 24, 32 e 48 px. O pixel aparente é de propósito: cada lugar usa a grade do seu tamanho exato (`19c-aero-icones.css`); não usar tamanhos intermediários, que borram. Na branch `feature/aero-frutiger`, a interface Aero virou painel branco brilhante com cabeçalho em gel, teclas de gel, menu com ícones de 48 px e mostradores (a referência é página web da época, não sistema operacional: sem moldura de janela): tudo em `19d-aero-frutiger.css` (apagar o arquivo volta ao visual anterior). O pacote do Windows XP saiu em 23/12/2026; não voltar a usar ícones da Microsoft.
- `npm run mock`: servidor que imita a API do Ícarus para testes.

## Atualização automática e publicação

- **Push na `master` publica**: o workflow `Publicar` (`.github/workflows/publicar.yml`) builda e envia ao GitHub
  Pages; o app consulta `versao.json` e oferece a atualização. Por isso, só fazer push na master quando for para todos
  receberem.
- A versão é o horário do último commit (`git log -1 --format=%ct`). As notas do diálogo "Nova versão disponível" são
  os **títulos dos commits** (sem merges) mais novos que a versão de quem abre, até 8. Escrever títulos pensando em
  quem usa o app.
- Ao atualizar, o HTML novo fica no IndexedDB (`calc-app`) e o loader do `<head>` o usa se for mais novo que o próprio
  arquivo (`?original` ignora a cópia). Um dist local com versão mais antiga que a cópia salva não aparece: é preciso
  commit novo (ou ajustar o carimbo de versão do dist só para teste local).

## Regras de jornada (por data)

- Até 30/11/2026: jornada 8h48 com abono de 48 min/dia; tolerância 8h38–8h58.
- **Desde 01/12/2026: 40h semanais** → jornada 8h, hora extra a partir de 8h, tolerância ±10 min (7h50–8h10 vale 8h),
  limite diário 10h (2h extras, CLT art. 59). Regras dependem da data do dia (`regra(ds)` / `regraDia(ds)`).
- Período do banco: dia 26 a 25. O saldo final do dia 25 vai para a folha (positivo = hora extra paga, negativo = falta).
- Limite de saldo negativo da PLR assumido em −1 jornada (−8h).
- Sem almoço o dia vai até 6h (intervalo obrigatório acima disso, CLT art. 71).
- Abonos da empresa (`ABONOS_EMPRESA` em `01-regras.js`): 18/12/2026 festa de fim de ano, 4h abonadas e sem hora
  extra no dia. Abono de Natal por ano (24/12 em 2026; padrão 26/12).
- Como o Ícarus conta (confirmado com o RH em 12/2026):
  - HE1 = até 2h extras; HE2 = o que passa de 2h (acima de 10h no dia) — entra no banco **1 para 1**; é só um
    marcador de que o limite legal foi ultrapassado;
  - HE3 = trabalho no DSR (sábado/domingo) — entra **em dobro**;
  - a tolerância vale para o dia com abono: trabalhado + abono dentro de 7h50–8h10 conta 8h (ex.: 3h54 + abono de
    4h → dia completo, saldo sobe 4h06).
- **O saldo do Ícarus é a fonte da verdade**; as regras locais servem para projeções, metas e inconsistências.

## Integração com o Ícarus

- API em `https://backendicarus.pontoicarus.com.br`, chamada direto do navegador (CORS liberado). Spec Swagger em
  `/v2/api-docs`.
- Login: `POST /usuario/logar` → JWT; header `Authorization: Bearer <token>`. Token em `localStorage['icarus-auth']`
  (a senha não é guardada).
- Batidas e saldo: `POST /ponto/consultarRegistrosPonto` (`idColaborador`, `dataInicio`, `dataFim`) → por dia:
  batidas, `saldoBanco` (acumulado), minutos normais/extras/faltantes, marca de abono/ajuste.
- Abonos/atestados só com GET: `GET /solicitacao/buscarAjustesPorData/{id}/{data}` (data no formato `Oct 21 2026`) e
  `GET /abonoPonto/{idAjusteAbono}` (traz o motivo).
- Aniversariantes: `POST /pessoa/pesquisa/{page}` (paginação fixa em 10). Há opção para desligar (LGPD).
- **Bater ponto** existe (`POST /ponto/bater`), mas não está na API pública: foi implementado e **revertido a pedido**.
  Não reintroduzir sem pedido explícito. O botão do app só abre o site do Ícarus.
- Nunca usar credenciais reais em testes automatizados; testar com dados sintéticos ou com o mock.

## Funcionalidades que conferem o Ícarus

- **Ícarus calculou diferente das batidas** (`espIcarusDiff` em `19-espelho-inconsistencias.js`): compara a soma das
  batidas com normais + extras do Ícarus em dias fechados (ignora tolerância, batidas ímpares, abono, falta e dias de
  abono da empresa; no fim de semana só acusa quando contou a menos). Mostra inconsistência no Espelho, chip vermelho
  piscando na bolha do topo e corrige o saldo do card Banco.
- **Abono ainda não lançado pelo RH** (`abonoNaoLancado`): para abonos (do usuário e da empresa) em dias que já estão
  no saldo, se o espelho não tem marca de abono e ainda há faltante, soma o que o saldo vai subir.
- **Card Banco** = saldo do Ícarus + correções acima; a pílula "Ícarus −X:XX" mostra o valor original. Digitar o saldo
  à mão desliga a correção (`saldoIcarusOrig = null`).

## Design

- Base em **Material Design 3 Expressive** (desde 2026-07): esquemas gerados com `@material/material-color-utilities`
  (semente teal `#2DD4BF`), superfícies tonais sem borda, cantos grandes, numerais grandes, nav com indicador pill.
  Verde/vermelho reservados para o sinal do saldo.
- Gráficos próprios em SVG (`07b-graficos.js`), sem biblioteca; o usuário gosta de ver os gráficos enchendo (animar,
  não aparecer pronto).
- Testar sempre em ~1900px, ~900px e ~390px. ≥1200px os cards `.lg-half` ficam em duas colunas.
- Temas:
  - Material claro/escuro, alto contraste como opção separada, cor de destaque;
  - **Frutiger Aero** (vidro, cenário animado em DOM, ícones autorais em bitmap);
  - na branch `feature/configuracoes`: estilo (Material / Frutiger Aero) separado do modo (claro / escuro / sistema),
    com Aero escuro;
  - temas 3D em WebGL (branches abaixo).

## Temas 3D (WebGL)

- Renderizador em `22c-praia-gl.js`:
  - lotes com textura e cor por vértice (luz já calculada nos vértices), névoa;
  - céu pela hora real (amanhecer, dia, pôr do sol, noite com lua e janelas acesas);
  - sol com brilho de lente e reflexo na água;
  - objetos animados, uma câmera por aba com transição, parallax do mouse;
  - o anel (ou orbe) que reage às batidas e ganha companheiros conforme o banco de horas.
- Pós-processamento opcional (`op.pos`): glow, profundidade de campo e reflexo espelhado do lago.
- `22d-tema-praia.js` liga o cenário conforme `data-cena` e respeita FPS do Aero, janela escondida e "reduzir movimento".
- **Resort 3D** (`feature/tema-resort`, `22e-resort-cena.js`): resort autoral "Maresia" gerado por código — ilhas,
  lagoa, hotel em degraus, piscina, farol, cabanas, golfinhos, gaivotas, barco, bandeiras. Nenhum arquivo externo.
- **Frutiger Aero 3D** (`feature/tema-aero-3d`, `22f-aero-cena.js`): morros, lago transparente com reflexo e peixes,
  bolhas, aurora, turbinas eólicas, árvores brasileiras (sem pinheiros), rio, cachoeira, domo, ponte, cidade
  de vidro no horizonte, globo de vidro, flores e folhas com orvalho. Texturas pintadas pixel a pixel com
  ruído fractal ladrilhável. A câmera desvia do relevo e da água.
  Paleta do Aero 3D: verde, azul-céu e branco mandam; cor quente só em pequenos pontos. Brilho sai da própria
  superfície do objeto, nunca de um disco ou bolha colado por cima.
- **Layout do Material** (`19-material.css` + `08b-material-topo.js`, a partir de 840px): barra lateral, topo com a hora de sair
  (`renderTopo`), batidas numa fileira alinhada, anel grande e ícones em formas do Expressive.
- **Gráfico da Projeção** (`projEscada` em `09-projecao.js`, `chEscada` em `07b-graficos.js`, `13b-escada.css`): escada até o alvo,
  com a resposta em texto grande; corpo da coluna = o que resta, ponta = o que o dia mudou. Acima de 24 dias úteis vira versão densa.
- **Tabela da Projeção** (`13c-plano.css`): valor calculado aparece liso, valor mudado por você fica preenchido (`.meu`). Só grava se o valor
  mudou (`projSai`), e o foco volta ao campo certo depois de redesenhar (`data-f="data|campo"`). Dias de folga seguidos viram uma linha só.
- **Movimento do Material** (`21-material-movimento.css`): formas em `clip-path: polygon` com 120 pontos cada (`--p-*`), por isso uma
  se transforma na outra; mola em `--mola`. Cada animação responde ao mouse ou ao estado do dia; nada em loop com a tela parada.
  Canto em repouso sempre em px (de 9999px a mudança de forma não aparece).
- **Layout único** (desde 23/12/2026): todos os temas têm a mesma disposição: hora de sair em destaque, relógio numa forma, abas e
  ações numa barra à esquerda. Material em `19-material.css`; Aero clássico, Resort e Aero 3D em `19b-aero-layout.css` (vidro e gel).
  Horários em gel e esfera do Panorama (`17c-tema-praia.css`) também valem para os três Aero; o vidro dos cards é de cada um.
  Não encadear filtros de sombra em elementos grandes: sobram restos na tela. A linha do dia do Registro saiu: o anel já mostra isso.
- **Liquid Glass (Apple) e Fluent 2 (Microsoft)** foram feitos e removidos em 23/12/2026: o Yan não gostou de nenhum. Não refazer sem ele pedir.
- **Configurações e Conta** (`paineis.html`, `08c-paineis.js`, `20-paineis.css`): painéis por cima da tela, estilo menu de TV
  (lista de seções; escolher uma troca a tela dentro do painel), não são abas. Os botões ficam no fim do menu lateral (bater ponto no topo dele) (`posicionaAcoes`). Nos temas com cenário os cards somem com o painel aberto, para ver a mudança ao vivo.
- **Cena calma no Aero 3D** (23/12/2026, o Yan achou poluída perto do clássico): a câmera olha acima do horizonte (`mira`, em graus, por aba),
  gramado macio sem folhas nítidas, névoa curta (`nevoa`/`nevoaFim`), brilhos fracos (`brilhos`), poucas nuvens baixas e uma faixa de luz só de dia.
  Cada hora cheia trabalhada é uma borboleta (`BOR` em `22f`), com o voo de sempre, rente à grama (o Yan não quis nem seguindo a câmera, nem mais alto), nos gramados que a câmera de cada aba mostra: cada hora põe uma em cada aba. Se `mira` ou `tomadas` mudarem, refazer os lugares: é para dar vida ao ambiente, não para contar; não há outras. Losangos e gemas foram feitos e removidos: o Yan não quis. As plantas seguem as `tomadas`; mudar a vista é em `mira`.
- **Noite do Aero 3D** (`22g-galaxia.js`): galáxia espiral, via láctea e estrelas, montadas só quando anoitece.
- **Cor do tema nos 3D**: não é filtro. Cada malha diz o que troca de cor em `cor: { de, piso, alvo, f }` e o shader (`tinge`,
  em `22c`) pinta o material antes da luz; as cores ficam em `CORES` (`22d`). Verde-água é o padrão = cores originais.
- **Interface do Aero 3D** (`17c-tema-praia.css`): cards de vidro fosco (`backdrop-filter` só com mouse; em `pointer: coarse` sai o desfoque e o leito fica mais cheio), texto azul-marinho, relógio branco com contorno azul. Horários em gel: verde = registrada, azul = próxima, vidro = as demais. O Panorama é uma esfera com água (`esferaSet` em `08-render.js`: `--re` raio, `--n` nível); só transform/opacity se mexem. No alto contraste, horários e esfera voltam ao desenho simples.
- Carregamento dos temas 3D: `praiaPrepara` pede os shaders (compilam em segundo plano) e `praiaCena` monta o mapa
  depois que o app já apareceu. Não consultar o WebGL depois de enviar o mapa (trava a página). Com um tema 3D ativo, o
  cenário do Aero clássico não abre WebGL nem pinta o gramado. Erros da cena saem no console como `[praia]`.
- **Praia 3D** (`feature/tema-praia`): **só local**. Usa um modelo de jogo em `local-assets/`, que fica **fora do git**
  (excluído em `.git/info/exclude`) e nunca deve ser publicado. Não versionar nem distribuir esses assets.
- **Praça 3D** (`feature/tema-praca`, desde 23/12/2026; ideia do Yan: praça com personagens inspirada no Wii, mas autoral, sem som): motor WebGL2 próprio e cenário em
  `22h`, moradores em `22i` (rosto em canvas, juntas em mola, comportamento), câmera por aba, "Ver a praça" e editor em `22j`, visual em `22-praca.css`.
  "Ver a praça" tem "Seguir" (22j, `seguir`): a câmera acompanha um morador; setas trocam, Esc solta.
  Presentes (`22k`, chave `calc-praca-pres`): um por dia de jornada completa (tolMin de regraDia, abono conta; hora extra não rende nada, de propósito), na fonte até abrir; dias com o app fechado vêm do espelho.
  Itens em `PRACA_ITENS` (22i): bola, pipa, violão e sorvete. Cada morador tem dois interesses; reage com adora, gosta ou acha curioso, nunca mal. Próximos itens combinados: bambolê, patinete, bolhas de sabão, livro, regador, câmera.
  `22b-praca-cards.css`: cards como canais (placa com linhas finas, moldura cinza, contorno azul que acende, botões em cápsula); fica fora no alto contraste.
  Usa os cards do Material em branco, encostados à esquerda, para a praça aparecer à direita. Moradores em `calc-praca` (até 12), criados em
  Configurações > Moradores, com o escolhido na frente da câmera. Eles andam, sentam, acenam e conversam; "Este sou eu" pula a cada batida e todos
  comemoram a jornada completa. O dia na praça (`22l`): no intervalo o morador "sou eu" come num banco com 1 ou 2 sorteados (até 3h de intervalo); na hora antes do almoço (mediana da 2ª batida no espelho, ou 12:00) a barriga ronca e na hora depois da volta ele fica de barriga cheia e lento; de 7h a 8h de trabalho (última hora da jornada) ele vai cansando, com a jornada cumprida fica exausto e, passando do limite do dia, dorme (só ele, nunca os outros); aniversário do card Aniversariantes põe mesa com bolo, e morador com o mesmo primeiro nome ganha chapéu. Sem amizades nem "melhores amigos" (decisão do Yan): os moradores podem ter nome de colegas, e um ranking entre eles constrangeria.
- Diretriz dos cenários: tudo gerado por código, poucos polígonos, texturas pequenas pintadas em canvas, estética de
  jogo 3D do fim dos anos 90/2000. Não recriar cenários, personagens ou arte de jogos existentes.

## Branches (12/2026)

- `master`: publicada. Alertas do Ícarus e saldo certo já publicados; "abonos não lançados" pode estar só local.
- `feature/configuracoes`: Configurações em seções com preferências (aparência, jornada e regras,
  notificações, Ícarus e privacidade, dados), `REGRA` dinâmico via `pref()`, temas estilo × modo. Ao trazer a master,
  conflitos típicos em `01-regras.js`, `08-render.js` e `09-projecao.js` (valores fixos → `REGRA.*`/`pref()`).
- `feature/tema-praia` (local), `feature/tema-resort` (no remoto), `feature/tema-aero-3d`.
- `fix/compatibilidade-safari`: só no remoto, não integrada.

## Combinados de trabalho

- Commit e push **só quando pedido**; push na master dispara atualização para todos.
- Fora dos commits: zips e pastas `v*_pontinhos`, `dist-master/`, `local-assets/`.
- Não publicar Artifacts; trabalho fica nos arquivos locais.
- Não enviar o projeto a serviços externos (ex.: SonarQube da empresa) sem aprovação.
- Testes visuais com Edge headless via CDP, com dados sintéticos e chamadas ao Ícarus/GitHub interceptadas.
- Mensagens de commit em português; títulos legíveis para quem usa o app (viram notas de atualização).
