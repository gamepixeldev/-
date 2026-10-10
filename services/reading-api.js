import { getAuthSession } from './auth.js'
import { API_BASE_URL } from '../config/api.js'

const feedbackAccessKey = 'readEnglishFeedbackAccessKeys'

function savedFeedbackAccessKeys() {
  try {
    const keys = uni.getStorageSync(feedbackAccessKey)
    return Array.isArray(keys) ? keys : []
  } catch (_) { return [] }
}

function saveFeedbackAccessKey(key) {
  if (!key) return
  const keys = savedFeedbackAccessKeys()
  if (!keys.includes(key)) uni.setStorageSync(feedbackAccessKey, [...keys, key])
}

function request(path, method = 'GET', data) {
  return new Promise((resolve, reject) => {
    uni.request({
      url: API_BASE_URL + '/api/v1' + path,
      method,
      data,
      header: { Accept: 'application/json', ...(getAuthSession()?.token ? { Authorization: 'Bearer ' + getAuthSession().token } : {}) },
      success(response) {
        if (response.statusCode >= 200 && response.statusCode < 300) resolve(response.data)
        else reject(new Error(response.data?.error?.message || response.data?.message || Object.values(response.data?.errors || {})[0]?.[0] || `请求失败（${response.statusCode}）`))
      },
      fail(error) { reject(new Error(error.errMsg || '网络连接失败')) }
    })
  })
}

export const readingApi = {
  levels() { return request('/reading-levels') },
  articles(cursor, level = '') {
    const query = '?kind=article&limit=20' + (level ? '&level=' + encodeURIComponent(level) : '') + (cursor ? '&cursor=' + encodeURIComponent(cursor) : '')
    return request('/reading-items' + query)
  },
  article(id) { return request('/reading-items/' + encodeURIComponent(id)) },
  series(cursor) { return request('/series?limit=20' + (cursor ? '&cursor=' + encodeURIComponent(cursor) : '')) },
  seriesDetail(id) { return request('/series/' + encodeURIComponent(id)) },
  words(id) { return request('/reading-items/' + encodeURIComponent(id) + '/words') },
  grammar(id) { return request('/reading-items/' + encodeURIComponent(id) + '/grammar-analysis') },
  questions(id) { return request('/reading-items/' + encodeURIComponent(id) + '/questions') },
  word(id) { return request('/words/' + encodeURIComponent(id)) },
  dailyWords() { return request('/daily-words/today') },
  grammarLevels() { return request('/grammar-levels') },
  grammarLessons(cursor) { return request('/grammar-lessons?limit=50' + (cursor ? '&cursor=' + encodeURIComponent(cursor) : '')) },
  grammarLesson(id) { return request('/grammar-lessons/' + encodeURIComponent(id)) },
  grammarQuestions(id) { return request('/grammar-lessons/' + encodeURIComponent(id) + '/questions') },
  puzzleSets(cursor) { return request('/puzzle-sets?limit=50' + (cursor ? '&cursor=' + encodeURIComponent(cursor) : '')) },
  puzzleSet(id) { return request('/puzzle-sets/' + encodeURIComponent(id)) },
  checkPuzzleSentence(id, tokenIds) { return request('/puzzle-sentences/' + encodeURIComponent(id) + '/check', 'POST', {tokenIds}) },
  puzzleHint(id) { return request('/puzzle-sentences/' + encodeURIComponent(id) + '/hint') },
  async submitFeedback(payload) {
    const result = await request('/feedback', 'POST', payload)
    saveFeedbackAccessKey(result.accessToken)
    return result
  },
  feedbackHistory(page = 1, markSeen = false) {
    return request('/feedback/mine', 'POST', { accessTokens: savedFeedbackAccessKeys(), page, markSeen })
  },
  feedbackDetail(id) {
    return request('/feedback/' + encodeURIComponent(id) + '/mine', 'POST', { accessTokens: savedFeedbackAccessKeys() })
  }
}
