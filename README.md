# Relógio

Um relógio que ocupa a janela inteira, em dezesseis estilos desenhados em detalhe:
analógicos com o mecanismo à mostra, digitais de várias épocas e estilos artísticos.
Mostra sempre a hora do sistema.

Não tem build nem dependências: é HTML, CSS e JavaScript (módulos ES) com desenho em
Canvas 2D, preparado para telas de alta densidade.

## Como abrir

Os módulos precisam ser servidos por HTTP (não funcionam abrindo o arquivo direto):

```sh
python3 -m http.server 8000
# e abra http://localhost:8000
```

Qualquer servidor estático serve (GitHub Pages, Netlify, `npx serve`…).

## Controles

O seletor de estilo é discreto: os dois botões no canto inferior direito só aparecem
quando o mouse se mexe ou a tela é tocada, e somem sozinhos depois de alguns segundos
(o cursor também).

| Ação | Como |
| --- | --- |
| Escolher estilo | botão com o relógio, ou tecla **E** |
| Estilo seguinte / anterior | **→** / **←** (ou **↓** / **↑**), ou deslizar o dedo |
| Tela cheia | botão do canto, ou tecla **F** |
| Fechar o seletor | **Esc** ou clicar fora |
| 12 h / 24 h | opção no seletor (vale para os estilos digitais) |

O estilo escolhido fica salvo no navegador e também no endereço (`#nixie`,
`#astrolabio`…), então dá para guardar um favorito ou compartilhar um link direto.
Em tela cheia, a tela não apaga sozinha (quando o navegador permite).

## Estilos

**Analógicos**

- **Esqueleto** — movimento mecânico vazado: barrilete, trem de engrenagens com as
  relações reais, escape de âncora suíça e balanço batendo 18 000 vezes por hora,
  pontes com Côtes de Genève, perlage, rubis e parafusos azulados.
- **Regulador** — relógio de parede em caixa de nogueira, com mostrador de regulador
  e, por uma abertura, o escape Graham: a roda de escape avança meio dente a cada
  oscilação do pêndulo de grelha, que passa pelo centro a cada segundo. O peso desce
  ao longo da semana.
- **Guilhochê** — relógio de pulso clássico: mostrador guilhochado em roseta, ponteiros
  Breguet azulados, data e fase da lua real.
- **Astrolábio** — relógio astronômico: projeção do céu para a sua latitude (estimada
  pelo fuso horário), com céu diurno, crepúsculos e horas desiguais; a rete com a
  eclíptica e as estrelas gira no tempo sideral; o ponteiro dourado leva o Sol e o
  prateado leva a Lua, com sua fase. Na vertical ganha um disco de calendário.
- **Bauhaus** — relógio de parede reduzido ao essencial.

**Digitais**

- **Nixie** — tubos de catodo frio com neon, catodos empilhados e malha.
- **Palhetas** — painel de palhetas que viram uma a uma, com dia e mês.
- **Fluorescente** — mostrador VFD com anunciadores, filamentos e acrílico fumê.
- **Cristal líquido** — relógio digital de resina, com luz de fundo ao clicar.
- **Matriz de LED** — letreiro de LEDs com a data correndo.
- **Palavras** — a hora escrita por extenso numa grade de letras.

**Artísticos**

- **Dadá** — colagem de recortes, bilhetes, carimbos e engrenagens; números em
  "carta de sequestro"; o arranjo se refaz a cada hora (ou com um clique).
- **Surreal** — um relógio de bolso derretido sobre um bloco de pedra, numa planície
  ao entardecer, com a Lua na fase do dia.
- **Neoplástico** — composição De Stijl que se redivide a cada hora e se recolore a
  cada minuto; os segundos crescem numa barra azul.
- **Art déco** — relógio de mesa em ônix e ouro, com mostrador sunburst.
- **Pop** — despertador em quadrinhos com retícula; "TIC!" e "TAC!" a cada segundo,
  a hora por extenso num balão e as campainhas tocando na hora cheia.

## Para testar

Dois parâmetros no endereço ajudam a ver um estilo em outra hora:

- `?t=10:09:30` fixa o relógio nesse horário (também aceita data ISO, como
  `?t=2026-12-24T23:59:50`) e continua contando a partir dele;
- `?speed=60` acelera o tempo (60× aqui: um minuto por segundo).

Exemplo: `http://localhost:8000/?t=11:59:55#pop`.

## Créditos

A colagem do estilo Dadá reaproveita e adapta o código de pintura e os recortes do
jogo [dada-chess](https://github.com/andersonfaller/dada-chess) (`js/lib/paint.js`,
`js/lib/rng.js` e `js/lib/collage.js`).
