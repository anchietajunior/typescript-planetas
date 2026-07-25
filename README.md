<h1 align="center">🚀 Expedição Espacial</h1>

<p align="center">
  <strong>Um passeio pelo sistema solar para uma criança de 6 anos que ainda não sabe ler.</strong><br>
  Quatro teclas, onze astros que falam em voz alta, e um passaporte que lembra onde você já esteve.
</p>

<p align="center">
  <img src="docs/capturas/4-festa.jpg" alt="A expedição completa: passaporte cheio e confete na tela" width="100%">
</p>

---

## O que é isso

Meu filho tem 6 anos, adora planeta e não lê ainda. Todo joguinho de sistema solar que
achei pedia leitura, menu, cadastro, ou tinha anúncio no meio. Então fizemos o nosso.

A regra que guiou o projeto inteiro: **se precisa de um adulto pra explicar, está errado.**
Ele senta, clica no foguete e descobre o resto sozinho.

- 🕹️ **Quatro teclas.** `↑` acelera, `←` `→` viram, `espaço` cumprimenta. Só isso.
- 🗣️ **Os astros falam.** Chegou perto e cumprimentou, o planeta se apresenta em voz alta
  — cada um com um timbre próprio. Nada pra ler.
- 📖 **Passaporte com carimbos.** Cada astro conhecido vira uma bolinha colorida no alto da
  tela. Fecha o navegador, volta amanhã, os carimbos continuam lá.
- 🎉 **Tem final.** Conheceu os onze? Confete, parabéns e "agora todos nós somos seus amigos".

## Como se joga

<table>
<tr>
<td width="50%"><img src="docs/capturas/1-inicio.jpg" alt="Tela inicial com um foguete flutuando" width="100%"></td>
<td width="50%"><img src="docs/capturas/2-sistema-solar.jpg" alt="O sistema solar visto de cima, com a nave saindo da Terra" width="100%"></td>
</tr>
<tr>
<td><strong>1.</strong> Clica no foguete. Ele pisca e flutua justamente pra ninguém precisar
perguntar como começa.</td>
<td><strong>2.</strong> Você aparece do lado de casa. Perto o bastante pra ver a Terra, longe
o bastante pra ter que acelerar um tiquinho e descobrir que a seta faz alguma coisa.</td>
</tr>
<tr>
<td colspan="2"><img src="docs/capturas/3-conversa.jpg" alt="A nave perto da Terra, com o balão de fala aberto" width="100%"></td>
</tr>
<tr>
<td colspan="2"><strong>3.</strong> Chegou perto, o astro ganha um anel e um balãozinho.
Aperta espaço e ele fala. Primeira conversa vale carimbo — as seguintes rendem uma
curiosidade nova, porque cada astro tem várias falas.</td>
</tr>
</table>

## Rodando

```bash
npm install
npm run dev      # http://localhost:5173
```

| Comando | O que faz |
|---|---|
| `npm run dev` | Sobe o servidor de desenvolvimento |
| `npm test` | Roda os 64 testes (sem browser, sem jsdom, ~300ms) |
| `npm run build` | Checa os tipos e gera o `dist/` |
| `npm run checar-hexagono` | Falha se alguém sujar o domínio |

Zerar o passaporte, no console do navegador:

```js
localStorage.removeItem('expedicao-espacial:passaporte')
```

## Mexendo no conteúdo sem tocar em código

Tudo que os astros são e dizem mora em [`conteudo/astros.json`](conteudo/astros.json).
Dá pra corrigir uma distância, reescrever uma fala ou inventar um astro novo sem abrir
um arquivo `.ts`:

```json
"Marte": {
  "tipo": "planeta",
  "orbita": { "raio": 800, "periodo": 183, "fase": 1.2 },
  "raio": 12,
  "raioDeConversa": 68,
  "distanciaDaTerraKm": 78300000,
  "falas": [
    "Oi! Eu sou Marte, o planeta vermelho. Sabe por quê? Minha areia é toda enferrujada!",
    "Eu tenho o maior vulcão de todos, o Monte Olimpo. Ele é três vezes mais alto que o Everest!",
    "De carro, você levaria {anosDeCarro} anos pra chegar em mim. Melhor vir de foguete!"
  ]
}
```

As lacunas se preenchem sozinhas a partir do `distanciaDaTerraKm`:

| Lacuna | Vira |
|---|---|
| `{anosDeCarro}` | quantos anos de viagem a 100 km/h |
| `{diasDeCarro}` | o mesmo em dias, pra Lua que é pertinho |
| `{distancia}` | `"setenta e oito milhões de quilômetros"`, por extenso |

Regra prática que veio da prática: no máximo duas frases curtas por fala. Criança de 6
anos não espera narração longa, e o Chrome corta fala acima de ~15 segundos.

Corrigiu o número de km, a frase se corrige junto. O JSON também separa **fatos**
(`dominio`) de **aparência** (`aparencia`: cor, imagem, timbre de voz) — o domínio não
sabe que Marte é vermelho, e não deveria mesmo saber.

## Por dentro: arquitetura hexagonal de verdade

Este projeto também é um exercício sério de **ports & adapters** com DDD. Não tem
framework, não tem biblioteca de estado, não tem dependência de runtime nenhuma — só
TypeScript, Vite e Vitest.

```
src/
├── dominio/       As regras. Não sabe que existe navegador, canvas ou voz.
│   ├── expedicao.ts    ← agregado raiz, a única porta de entrada
│   ├── astro.ts        ← órbitas (a Lua gira em volta da Terra, sem caso especial)
│   ├── nave.ts         ← física do voo e os botões de ajuste
│   ├── passaporte.ts   ← quem já foi carimbado
│   └── valores.ts      ← Posicao, Direcao, Velocidade, Distancia, Duracao
│
├── aplicacao/     A coreografia. Nenhuma regra de negócio.
│   ├── jogo.ts         ← comandos → domínio → eventos → tela, voz e disco
│   └── portas/         ← os contratos: desenho, narração, relógio, comandos, progresso
│
├── adaptadores/   O mundo de fora, plugado nas portas.
│   ├── desenho-canvas.ts        (canvas 2D)
│   ├── narracao-web-speech.ts   (Web Speech API)
│   ├── progresso-localstorage.ts
│   ├── relogio-raf.ts           (requestAnimationFrame)
│   ├── teclado.ts               (tecla → intenção)
│   └── catalogo.ts              (JSON → objetos de domínio)
│
└── main.ts        O composition root. O único arquivo que conhece todo mundo.
```

**A invariante que mais ensina neste projeto** vive em `Expedicao.conversarCom`: quem
decide se dá pra conversar é o domínio, não a interface. A tentação natural é o canvas
medir a distância e só então mandar falar — e é assim que a regra escapa do hexágono e
passa a existir em dois lugares.

A fronteira não é só documentação, é executável:

```bash
npm run checar-hexagono
```

Um `grep` que falha se alguém dentro de `src/dominio/` importar de fora da pasta ou
encostar em `window`, `document`, `localStorage`, `fetch` e companhia.

O resultado prático: **64 testes que rodam em ~300ms**, sem browser e sem jsdom. Até o
adaptador de teclado é testável, porque ele pede uma `FonteDeTeclas` mínima em vez de
pedir a `window` inteira.

```bash
npm test
# Test Files  5 passed (5)
#      Tests  64 passed (64)
#   Duration  310ms
```

## Detalhes que só aparecem sentando junto

Hardware e criança não são o ideal do papel. Boa parte do código existe por causa de
coisa que só apareceu testando com ele do lado — e está comentada no lugar onde importa:

- A **tela do foguete** não é enfeite: o Chrome se recusa a falar antes do primeiro
  clique. Sem ela, a primeira fala sumiria sem erro nenhum no console.
- Segurar o espaço tem que cumprimentar **uma** vez, não sessenta por segundo — senão
  cada fala interrompe a anterior e o astro fica gaguejando.
- O espaço de verdade não tem atrito, e a nave nunca pararia. Pra uma criança de 6 anos
  isso é frustrante, não realista: a nave plana até parar em ~2 segundos.
- Existe uma **bolha invisível** na borda do sistema. Uma criança que segura a seta por
  dez segundos acaba num vazio absoluto, sem nenhuma referência, e não vai saber girar
  180 graus pra voltar — vai só largar o jogo.
- A festa **espera 9 segundos** antes do parabéns, senão ele cortaria no meio a fala do
  último planeta — justo o que fechou a coleção.
- As distâncias na tela são comprimidas de propósito. Em escala real, Netuno estaria a 40
  minutos de voo e Júpiter não caberia no monitor. A distância verdadeira aparece na fala,
  que é onde ela ensina alguma coisa.

## Créditos

As fotos dos astros são da **NASA** e estão em domínio público — tiradas por sondas de
verdade, o que é uma coisa boa de contar pra uma criança. Fontes e IDs originais em
[`public/imagens/astros/CREDITOS.md`](public/imagens/astros/CREDITOS.md).
