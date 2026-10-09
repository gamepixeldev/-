const obsoleteKeys = [
  'readEnglishRecent',
  'readEnglishReadingCompletion',
  'readEnglishWordCompletion',
  'readEnglishWordFavorites',
  'readEnglishPuzzleProgress'
]

export function clearLegacyLocalProgress() {
  try {
    const keys = uni.getStorageInfoSync()?.keys || []
    for (const key of keys) {
      if (obsoleteKeys.some(prefix => key === prefix || key.startsWith(prefix + ':user:')) || key.startsWith('readEnglishDailyWordProgress:')) {
        uni.removeStorageSync(key)
      }
    }
  } catch (_) {}
}
