import { NextResponse } from 'next/server';
import { getStacks, authGuard } from '@/lib/mcp/controllers';

export async function GET(request: Request) {
    const guarded = authGuard(request);
    if (guarded) return NextResponse.json(guarded.body, { status: guarded.status, headers: guarded.headers });
    const res = getStacks(request);
    // A 304 answer may not carry a body, and NextResponse.json would write one.
    if (res.status === 304) return new NextResponse(null, { status: 304, headers: res.headers });
    return NextResponse.json(res.body, { status: res.status, headers: res.headers });
}

export async function OPTIONS() {
    return new NextResponse(null, { headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, Authorization' } });
}
