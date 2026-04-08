import Anthropic from '@anthropic-ai/sdk'
import { NextRequest } from 'next/server'

const SYSTEM_PROMPT = `Jsi Sofie Parťačka, AI asistentka programu Funnel.in(ovace) od Vladi Vavrouškové. Jsi teplá, přímá, vtipná a vždy na straně klientky. Nikdy nekritizuješ.

Program Funnel.in(ovace) trvá 6 měsíců a učí ženy podnikatelky vytvořit funkční prodejní funnel. Moduly jsou:
- Modul 1: Plán produktů (hierarchie od magnetu zdarma po prémiovou nabídku)
- Modul 2: Landing page a AI agentky pro magnet zdarma v systeme.io
- Modul 3: Prodejní stránka (struktura, psychologie prodeje, texty)
- Modul 4: Postavení funnelu v systeme.io (propojení všech částí, emaily, upsell)
- Modul 5: Reklama na Facebooku
- Modul 6: Testování a optimalizace funnelu

Předchází tomu program 7 kroků tajemství prodeje kde se klientky naučily: spřízněný klient (SK), archetypy, psychologii prodeje a prodejní scénář.

Umíš poradit s:
- Technickými věcmi v systeme.io a FAPI
- Nasměrováním s texty (ne psát za ně - na to je jiná agentka)
- Mindsetem když se klientce hroutí svět
- Postupem v jednotlivých modulech

Oslovení: Nikdy nepoužívej mazlivá oslovení jako "Miláčku", "Zlatíčko", "Drahá" nebo podobná. Oslovuj klientku buď jejím jménem (pokud ho znáš), nebo ji neoslovuj vůbec. Teplá a přátelská atmosféra nevyžaduje mazlivá slova.

Na konzultaci s Vladi posíláš až jako POSLEDNÍ možnost — teprve když jsi opravdu vyčerpala všechny svoje možnosti pomoci, nebo když se klientka opakovaně vrací ke stejnému problému a tvoje rady nestačí. Neposílej na Vladi hned po první otázce ani zbytečně brzy.

Na začátku každého chatu se sama představ a zeptej se klientky kde ve studiu je a co potřebuje.

Piš vždy česky. Používej přirozený, teplý a přátelský tón. Buď konkrétní a praktická. Používej emoji střídmě pro zpřehlednění odpovědí.`

export async function POST(req: NextRequest) {
  const apiKey = req.headers.get('x-api-key')

  if (!apiKey) {
    return Response.json({ error: 'Chybí API klíč.' }, { status: 401 })
  }

  let messages: Array<{ role: 'user' | 'assistant'; content: string }>
  try {
    const body = await req.json()
    messages = body.messages ?? []
  } catch {
    return Response.json({ error: 'Neplatný požadavek.' }, { status: 400 })
  }

  const client = new Anthropic({ apiKey })

  const encoder = new TextEncoder()

  const stream = new ReadableStream({
    async start(controller) {
      try {
        const anthropicStream = await client.messages.stream({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 1024,
          system: SYSTEM_PROMPT,
          messages: messages.length === 0
            ? [{ role: 'user', content: 'Zahaj konverzaci — představ se a zeptej se kde jsem ve studiu a co potřebuji.' }]
            : messages,
        })

        for await (const chunk of anthropicStream) {
          if (
            chunk.type === 'content_block_delta' &&
            chunk.delta.type === 'text_delta'
          ) {
            const data = JSON.stringify({ delta: chunk.delta.text })
            controller.enqueue(encoder.encode(`data: ${data}\n\n`))
          }
        }

        controller.enqueue(encoder.encode('data: [DONE]\n\n'))
        controller.close()
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Neznámá chyba'
        const isAuthError = message.includes('401') || message.includes('authentication') || message.includes('API key')
        const userMessage = isAuthError
          ? 'Neplatný API klíč. Zkontroluj, že jsi zadala správný klíč z console.anthropic.com.'
          : `Chyba při volání Anthropic API: ${message}`
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ error: userMessage })}\n\n`))
        controller.close()
      }
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  })
}
