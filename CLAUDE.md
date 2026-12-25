# AlemanParks

App pessoal de uma única viagem (Alemanha, primavera de 2027), usado num celular Android (Samsung, Chrome). Responder em português, com explicações simples e pouco técnicas.
No ar em https://jrocatelli.github.io/parques-alemanha/ (GitHub Pages, branch `main`, raiz). Todo push na `main` atualiza o app.

## Como mexer
- Editar `src/app.js` (lógica) e `src/index.template.html` (estrutura, CSS, ícones). **Nunca editar `index.html` à mão**: ele é gerado.
- Montar: `python3 src/build.py` (só biblioteca padrão). Gera `index.html` e `dist/artifact.html`.
- Testar: `python3 tests/test_fluxo.py`, `test_persistencia_e_relogio.py`, `test_mapa.py`, `test_ao_vivo.py` (Playwright + `/usr/bin/google-chrome`; ajustar o caminho se preciso). Imprimem o resultado; conferir `ERR []` e olhar as telas em `shots/`.
- Sem dependências nem framework: HTML, CSS e JS puros em um arquivo.

## Dados (`data/`)
- `sheet_{pl,hp,ep}.txt`: atrações e prioridades, vindas da planilha "Alemanha". `nome|prioridade 5..1|duração|área|descrição|nome no Queue-Times (= igual)|nome no OSM (~ aproximado)|tipo`.
- `fine.txt`: filas de 2026 no Queue-Times, coletadas à mão. `D|parque|MM/DD|lotação|horário`, depois `atração|36 caracteres` (15 min cada, 9h às 18h; base36 × 5 min; `-` fechada; `.` sem dado). Parques: pl 56, hp 25, ep 51.
- `map_*.json`, `tracks.json`: geometria do OpenStreetMap em metros relativos ao centro, y para baixo.
- Correções de posição, nomes curtos, conjuntos de dias e atrações fechadas ficam no topo de `src/build.py`.
- Créditos obrigatórios: link "Powered by Queue-Times.com" e © OpenStreetMap.

## Decisões da pessoa (manter)
- Visitas: Phantasialand ter 30/03/2027; Heide Park ter 06/04; Europa-Park seg 12/04 e ter 13/04 (dois dias, roteiro dividido).
- Médias: Phantasialand usa a semana da Páscoa. Heide Park e Europa-Park usam os dias depois da Páscoa; os dados de Páscoa deles **não podem ser apagados**, ficam como aba extra.
- Euro-Mir estará fechada: fora dos roteiros.
- Almoço de ~1 h perto das 14h e 10 min entre atrações. "Cheguei" e "Fui" recalculam o dia.
- Excluir atração do roteiro, com desfazer e repor. Gerar de novo não traz as excluídas.
- Gráfico com setas para ver cada dia, além da média.
- Tudo salvo no aparelho durante o dia; apagar fica escondido em Ajustes.
- Prioridades: Altíssima `!!!`, Alta `!`, Média `?`, Baixa `↓`, Não ir `–`.

## Visual
Minimalista, elegante, discreto: cantos retos, linhas finas, fonte Jost, fundo escuro, uma cor suave por parque. Cabeçalho só com o nome; parques trocam pela barra lateral. Mapa claro e apagado (trilhos quase invisíveis) para as atrações se destacarem. Pino: quadrado com o ícone, prioridade no canto superior esquerdo e fila no direito (verde abaixo de 75% da média ou até 10 min, amarelo, vermelho acima de 125%). Evitar brilho, degradê, cantos arredondados e excesso de informação.

## Como funciona
- Ao vivo: `api.themeparks.wiki` (`/live` a cada 5 min e `/schedule`). Funciona no GitHub Pages; no artefato do Claude é bloqueado.
- `sim()` simula o dia (caminhada, intervalo, abertura, fila, passeio, almoço); `optim()` procura a melhor ordem; `twoDays()` divide o Europa-Park.
- Estado em `localStorage` (`parques-alemanha-v1`) com segunda cópia em IndexedDB; ao abrir vale a mais recente. Não mudar a chave sem migrar.
- `sw.js`: página pela rede primeiro (4 s), senão a cópia salva. Trocar o nome do cache se mudar ícones ou manifesto.
- Com o parque aberto hoje (`/schedule`), ou no dia da visita, usa a hora real da Alemanha e as filas ao vivo; fora disso, modo ensaio. No dia da visita, `newDay()` limpa as marcas de teste (feitas, posição) e mantém o roteiro.

## APK Android (`android/`)
- Janela em tela cheia que abre o endereço do GitHub Pages: mudanças no app chegam sozinhas, **sem gerar APK novo**. Só refazer se mudar algo em `android/` (somar 1 em `android/versao`).
- Push em `android/**` monta e testa no GitHub Actions e guarda o APK **sem assinatura** no ramo `apk-build`. A assinatura é feita fora, com a chave `.keystore` que está só com a pessoa. Nunca pôr a chave no repositório (é público).
- Sem internet na primeira abertura usa a cópia do `index.html` dentro do APK. Botão voltar chama `window.__back`.

## Pendências
- Horários de 2027 do Phantasialand (estimado 9h–18h) e do Heide Park (estimado 10h–17h). O app os busca sozinho quando saírem.
- Heide Park fechado desde 31/10/2026: confirmar as filas ao vivo quando a temporada abrir.
