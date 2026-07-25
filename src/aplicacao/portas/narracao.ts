/**
 * PORTA DE SAÍDA. Como o jogo fala com o Miguel.
 *
 * Repare que ela pede o texto E QUEM está falando — mas não pede o timbre.
 * Quem é Júpiter é fato do domínio; que Júpiter fale grosso e devagar é
 * aparência, e essa escolha mora inteira no adaptador. Se a porta recebesse
 * um `pitch`, a camada de aplicação precisaria saber a voz de cada astro, e
 * uma decisão de apresentação teria subido um andar sem precisar.
 *
 * `falar` INTERROMPE o que estiver sendo dito. É de propósito: criança aperta
 * o botão sem parar, e enfileirar as falas faria ela esperar meio minuto de
 * narração acumulada antes de ouvir a que acabou de pedir.
 */
export interface PortaDeNarracao {
  falar(texto: string, astro: string): void
}
