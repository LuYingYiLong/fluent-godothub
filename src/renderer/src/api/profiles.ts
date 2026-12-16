import { useAppSettings } from '@renderer/composables/useAppSettings'
import type {
  AuthorWorksOptions,
  AuthorWorksResponse,
  PublicUserRatingsOptions,
  PublicUserRatingsResponse,
  PublicUserIdentifier,
  PublicUserResponse
} from '@shared/godothub/public'
import type { UserWorksOptions, UserWorksResponse } from '@shared/godothub/works'

export function getPublicUser(identifier: PublicUserIdentifier): Promise<PublicUserResponse> {
  return window.api.profiles.getUser(identifier)
}

export function getAuthorWorks(options: AuthorWorksOptions): Promise<AuthorWorksResponse> {
  const locale = options.locale ?? useAppSettings().godothubLocale.value
  return window.api.profiles.getAuthorWorks({ ...options, locale })
}

export function getPublicUserRatings(
  options: Omit<PublicUserRatingsOptions, 'locale'>
): Promise<PublicUserRatingsResponse> {
  const locale = useAppSettings().godothubLocale.value
  return window.api.profiles.getUserRatings({ ...options, locale })
}

export function getUserWorks(options: UserWorksOptions = {}): Promise<UserWorksResponse> {
  return window.api.work.getUserWorks(options)
}
