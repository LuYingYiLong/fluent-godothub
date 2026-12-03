import axios from 'axios'
import { workDetailsResponseSchema, type WorkDetailsResponse } from '@renderer/types/godothub'

export async function getWorkDetails(
  canonicalPath: string,
  locale: string = 'zh'
): Promise<WorkDetailsResponse> {
  const normalizedPath = canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`
  const { data } = await axios.get<unknown>(`/api/store/resolve${normalizedPath}/detail`, {
    params: { locale }
  })

  return workDetailsResponseSchema.parse(data)
}
