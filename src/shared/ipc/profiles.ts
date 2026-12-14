import type {
  AuthorWorksOptions,
  AuthorWorksResponse,
  PublicUserIdentifier,
  PublicUserResponse
} from '../godothub/public'

export interface ProfilesApi {
  getUser(identifier: PublicUserIdentifier): Promise<PublicUserResponse>
  getAuthorWorks(options: AuthorWorksOptions): Promise<AuthorWorksResponse>
}
