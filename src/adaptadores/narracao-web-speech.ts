import type { PortaDeNarracao } from '../aplicacao/portas/narracao'
import { APARENCIAS } from './catalogo'

/**
 * Safari às vezes simplesmente nunca dispara `voiceschanged`. Sem essa
 * desistência, `iniciar()` ficaria pendurado pra sempre e o jogo nunca
 * abriria — falha silenciosa, a pior de depurar.
 */
const ESPERA_MAXIMA_PELAS_VOZES = 2000

const TIMBRE_PADRAO = { altura: 1, ritmo: 0.95 }

/**
 * Fala em português usando a Web Speech API — nativa do browser, sem
 * biblioteca e sem um único arquivo de áudio.
 *
 * O truque mais barato do projeto está aqui: dois números por astro. Júpiter
 * fala grosso e devagar, Mercúrio agudo e correndo, o Sol grande e calmo.
 * Custa duas linhas no JSON e é provavelmente o que vai fazer ele rir e voltar.
 *
 * Todas as feiuras do mundo real também moram aqui: voz que carrega
 * assíncrona, browser que bloqueia áudio antes do primeiro clique, timbre.
 * A Expedicao não sabe que nada disso existe — ela só anuncia que um astro
 * cumprimentou.
 */
export class NarracaoWebSpeech implements PortaDeNarracao {
  private constructor(
    private readonly sintetizador: SpeechSynthesis,
    private readonly vozEmPortugues: SpeechSynthesisVoice | null,
  ) {}

  static async pronta(
    sintetizador: SpeechSynthesis = window.speechSynthesis,
  ): Promise<NarracaoWebSpeech> {
    return new NarracaoWebSpeech(sintetizador, escolherPortugues(await carregarVozes(sintetizador)))
  }

  falar(texto: string, astro: string): void {
    // Interrompe o que estiver falando. Criança aperta o botão sem parar;
    // enfileirar faria ela esperar meio minuto de narração acumulada.
    this.sintetizador.cancel()

    const timbre = APARENCIAS[astro]?.voz ?? TIMBRE_PADRAO
    const fala = new SpeechSynthesisUtterance(texto)
    fala.lang = 'pt-BR'
    if (this.vozEmPortugues) fala.voice = this.vozEmPortugues
    fala.pitch = timbre.altura
    fala.rate = timbre.ritmo
    this.sintetizador.speak(fala)
  }
}

/**
 * A pegadinha clássica: `getVoices()` volta VAZIO na primeira chamada, porque
 * as vozes carregam assíncronas. Quem não sabe disso perde uma hora achando
 * que o áudio está quebrado.
 */
function carregarVozes(sintetizador: SpeechSynthesis): Promise<SpeechSynthesisVoice[]> {
  const jaCarregadas = sintetizador.getVoices()
  if (jaCarregadas.length > 0) return Promise.resolve(jaCarregadas)

  return new Promise((resolver) => {
    const terminar = () => {
      clearTimeout(desistencia)
      sintetizador.removeEventListener('voiceschanged', terminar)
      resolver(sintetizador.getVoices())
    }
    const desistencia = setTimeout(terminar, ESPERA_MAXIMA_PELAS_VOZES)
    sintetizador.addEventListener('voiceschanged', terminar)
  })
}

/**
 * Prefere pt-BR instalada na máquina (funciona offline e começa na hora),
 * depois qualquer português, e por fim desiste e devolve `null` — aí o
 * browser usa a voz padrão dele. O jogo nunca fica mudo.
 */
function escolherPortugues(vozes: readonly SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  const normalizar = (lingua: string) => lingua.replace('_', '-').toLowerCase()
  const emPortugues = vozes.filter((voz) => normalizar(voz.lang).startsWith('pt'))
  const brasileiras = emPortugues.filter((voz) => normalizar(voz.lang).startsWith('pt-br'))

  const candidatas = brasileiras.length > 0 ? brasileiras : emPortugues
  return candidatas.find((voz) => voz.localService) ?? candidatas[0] ?? null
}
