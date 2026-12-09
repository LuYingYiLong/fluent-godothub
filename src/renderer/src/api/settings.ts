export async function chooseDownloadDirectory(): Promise<string | null> {
  return window.api.settings.chooseDownloadDirectory()
}
