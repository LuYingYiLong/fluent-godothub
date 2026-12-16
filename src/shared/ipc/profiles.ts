import type {
  AuthorWorksOptions,
  AuthorWorksResponse,
  PublicUserRatingsOptions,
  PublicUserRatingsResponse,
  PublicUserIdentifier,
  PublicUserResponse
} from '../godothub/public'

export interface ProfilesApi {
  getUser(identifier: PublicUserIdentifier): Promise<PublicUserResponse>
  getAuthorWorks(options: AuthorWorksOptions): Promise<AuthorWorksResponse>
  getUserRatings(options: PublicUserRatingsOptions): Promise<PublicUserRatingsResponse>
}
