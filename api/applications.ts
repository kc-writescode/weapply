import { adapt } from '../server/http.ts'

export function GET(request: Request): Promise<Response> {
  return adapt(request)
}

export function POST(request: Request): Promise<Response> {
  return adapt(request)
}
