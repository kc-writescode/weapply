import { handleApi } from './api.ts'

export function adapt(request: Request): Promise<Response> {
  return handleApi(request)
}
