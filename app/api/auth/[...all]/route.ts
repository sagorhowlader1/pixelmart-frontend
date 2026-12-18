import { toNextJsHandler } from "better-auth/next-js";

import { getAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  return toNextJsHandler(getAuth()).GET(request);
}

export async function POST(request: Request): Promise<Response> {
  return toNextJsHandler(getAuth()).POST(request);
}

export async function PUT(request: Request): Promise<Response> {
  return toNextJsHandler(getAuth()).PUT(request);
}

export async function PATCH(request: Request): Promise<Response> {
  return toNextJsHandler(getAuth()).PATCH(request);
}

export async function DELETE(request: Request): Promise<Response> {
  return toNextJsHandler(getAuth()).DELETE(request);
}
