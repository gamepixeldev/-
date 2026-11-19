import { getAuthSession } from './auth.js'
import { API_BASE_URL } from '../config/api.js'
import { logApiFailure, publicApiErrorMessage } from './api-error.js'

const feedbackAccessKey = 'readEnglishFeedbackAccessKeys'
const visitorKeyStorage = 'readEnglishVisitorKey'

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

function getVisitorKey() {
  try {
    let key = uni.getStorageSync(visitorKeyStorage)
    if (typeof key === 'string' && key.length >= 16) return key
    key = 'wx-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2)
    uni.setStorageSync(visitorKeyStorage, key)
    return key
  } catch (_) { return '' }
}

function request(path, method = 'GET', data, options = {}) {
  return new Promise((resolve, reject) => {
    const session = getAuthSession()
    uni.request({
      url: API_BASE_URL + '/api/v1' + path,
      method,
      data,
      header: {
        Accept: 'application/json',
        ...(session?.token ? { Authorization: 'Bearer ' + session.token } : {}),
        ...(options.trackView ? { 'X-Visitor-Key': getVisitorKey() } : {})
      },
      success(response) {
        if (response.statusCode >= 200 && response.statusCode < 300) resolve(response.data)
        else {
          const detail = response.data?.error?.message || response.data?.message || Object.values(response.data?.errors || {})[0]?.[0] || ''
          logApiFailure({ method, url: API_BASE_URL + '/api/v1' + path, statusCode: response.statusCode, detail })
          reject(new Error(publicApiErrorMessage(response.statusCode)))
        }
      },
      fail(error) {
        logApiFailure({ method, url: API_BASE_URL + '/api/v1' + path, detail: error.errMsg || 'network failure' })
        reject(new Error('网络连接失败，请检查网络后重试'))
      }
    })
  })
}

export const readingApi = {
  levels() { return request('/reading-levels') },
  articles(cursor, level = '') {
    const query = '?kind=article&limit=20' + (level ? '&level=' + encodeURIComponent(level) : '') + (cursor ? '&cursor=' + encodeURIComponent(cursor) : '')
    return request('/reading-items' + query)
  },
  article(id) { return request('/reading-items/' + encodeURIComponent(id), 'GET', undefined, {trackView:true}) },
  series(cursor) { return request('/series?limit=20' + (cursor ? '&cursor=' + encodeURIComponent(cursor) : '')) },
  seriesDetail(id) { return request('/series/' + encodeURIComponent(id), 'GET', undefined, {trackView:true}) },
  words(id) { return request('/reading-items/' + encodeURIComponent(id) + '/words') },
  grammar(id) { return request('/reading-items/' + encodeURIComponent(id) + '/grammar-analysis', 'GET', undefined, {trackView:true}) },
  questions(id) { return request('/reading-items/' + encodeURIComponent(id) + '/questions') },
  word(id, options = {}) {
    const params = []
    if (options.planId) params.push('planId=' + encodeURIComponent(options.planId))
    else if (options.bookId) params.push('bookId=' + encodeURIComponent(options.bookId))
    if (options.readingId) params.push('readingId=' + encodeURIComponent(options.readingId))
    if (options.versionLevelId !== undefined) params.push('versionLevelId=' + encodeURIComponent(options.versionLevelId))
    return request('/words/' + encodeURIComponent(id) + (params.length ? '?' + params.join('&') : ''), 'GET', undefined, {trackView: options.trackView !== false})
  },
  wordQuestion(id, levelId) { return request('/words/' + encodeURIComponent(id) + '/question?levelId=' + encodeURIComponent(levelId)) },
  wordQuestions(id) { return request('/words/' + encodeURIComponent(id) + '/questions') },
  searchWords(query = '', page = 1, levelId = 0) { return request('/words?q=' + encodeURIComponent(query) + '&page=' + page + (levelId ? '&levelId=' + encodeURIComponent(levelId) : '')) },
  vocabularyLevels() { return request('/vocabulary-levels') },
  vocabularyBooks() { return request('/vocabulary-books') },
  bookWords(query = '', page = 1, bookId = 0) { return request('/words?q=' + encodeURIComponent(query) + '&page=' + page + (bookId ? '&bookId=' + encodeURIComponent(bookId) : '')) },
  dailyBookWords(bookId = 0) { return request('/daily-words/today' + (bookId ? '?bookId=' + encodeURIComponent(bookId) : '')) },
  dailyWords(levelId = 0) { return request('/daily-words/today' + (levelId ? '?levelId=' + encodeURIComponent(levelId) : '')) },
  grammarLevels() { return request('/grammar-levels') },
  grammarLessons(cursor, level = '') { return request('/grammar-lessons?limit=20' + (level ? '&level=' + encodeURIComponent(level) : '') + (cursor ? '&cursor=' + encodeURIComponent(cursor) : '')) },
  grammarLesson(id) { return request('/grammar-lessons/' + encodeURIComponent(id), 'GET', undefined, {trackView:true}) },
  grammarQuestions(id) { return request('/grammar-lessons/' + encodeURIComponent(id) + '/questions') },
  puzzleSets(cursor) { return request('/puzzle-sets?limit=50' + (cursor ? '&cursor=' + encodeURIComponent(cursor) : '')) },
  puzzleSet(id) { return request('/puzzle-sets/' + encodeURIComponent(id), 'GET', undefined, {trackView:true}) },
  checkPuzzleSentence(id, tokenIds) { return request('/puzzle-sentences/' + encodeURIComponent(id) + '/check', 'POST', {tokenIds}) },
  rewardedHintConfig() {
    return request(getAuthSession()?.token ? '/me/rewarded-hint-config' : '/rewarded-hint-config')
  },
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
