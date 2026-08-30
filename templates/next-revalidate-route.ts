import { createHmac, timingSafeEqual } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  const body = await request.text()
  const secret = process.env.REVALIDATION_SECRET?.trim()

  if (!secret && process.env.NODE_ENV === 'production') {
    return NextResponse.json({ error: 'Revalidation is not configured.' }, { status: 503 })
  }

  const expected = createHmac('sha256', secret || 'development-revalidation-secret').update(body).digest()
  const received = Buffer.from(request.headers.get('x-agency-signature') ?? '', 'hex')
  if (received.length !== expected.length || !timingSafeEqual(received, expected)) {
    return NextResponse.json({ error: 'Invalid webhook signature.' }, { status: 403 })
  }

  revalidatePath('/')
  return NextResponse.json({ revalidated: true })
}
