import { adapt } from '../../../server/http.ts'

export function POST(request: Request): Promise<Response> {
  return adapt(request)
}
