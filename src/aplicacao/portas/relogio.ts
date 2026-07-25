import type { Duracao } from '../../dominio/valores'

/**
 * PORTA DE SAÍDA. De onde vem o tempo.
 *
 * É a porta que mais paga o próprio custo: com um relógio falso, a suíte de
 * testes roda 300 quadros de expedição em milissegundos, sem browser e sem
 * esperar nada. Sem ela, testar o jogo exigiria abrir uma janela.
 */
export interface PortaDeRelogio {
  aCadaQuadro(passo: (tempo: Duracao) => void): void
  parar(): void
}
