const encoder = new TextEncoder()

export function createSSEResponse(
  generator: AsyncGenerator<unknown>
): Response {
  let heartbeatTimer: ReturnType<typeof setInterval> | null = null

  const stream = new ReadableStream({
    async start(controller) {
      heartbeatTimer = setInterval(() => {
        try {
          controller.enqueue(encoder.encode('event: ping\ndata: {}\n\n'))
        } catch {
          // Stream closed
        }
      }, 15000)

      try {
        for await (const data of generator) {
          const event = `data: ${JSON.stringify(data)}\n\n`
          controller.enqueue(encoder.encode(event))
        }
      } catch (err) {
        const errorEvent = `data: ${JSON.stringify({ type: 'error', message: String(err) })}\n\n`
        controller.enqueue(encoder.encode(errorEvent))
      } finally {
        if (heartbeatTimer) clearInterval(heartbeatTimer)
        controller.close()
      }
    },
    cancel() {
      if (heartbeatTimer) clearInterval(heartbeatTimer)
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  })
}
