/**
 * Eventos de domínio: fatos que aconteceram na expedição.
 *
 * Esta é a peça que faz o hexágono clicar. A Expedicao não fala, não desenha
 * e não salva — ela só anuncia o que aconteceu. Um `AstroCarimbado` é ouvido
 * por TRÊS adaptadores ao mesmo tempo: a narração, o desenho e a gravação em
 * disco. Nenhum deles sabe da existência dos outros, e o domínio não sabe da
 * existência de nenhum.
 *
 * A união discriminada por `tipo` dá exaustividade no switch: quando você
 * criar um evento novo, o TypeScript vai apontar todo lugar que ainda não
 * trata o caso. É de graça e evita esquecer um.
 */

export class AstroCumprimentou {
  readonly tipo = 'astro-cumprimentou'
  constructor(
    readonly astro: string,
    readonly fala: string,
  ) {}
}

/** Primeira conversa com aquele astro — o selo novo no caderninho. */
export class AstroCarimbado {
  readonly tipo = 'astro-carimbado'
  constructor(
    readonly astro: string,
    readonly carimbados: number,
    readonly total: number,
  ) {}
}

/** Conheceu todo mundo. É o único final que este jogo tem. */
export class ExpedicaoCompleta {
  readonly tipo = 'expedicao-completa'
  constructor(readonly total: number) {}
}

export type EventoDeDominio = AstroCumprimentou | AstroCarimbado | ExpedicaoCompleta
