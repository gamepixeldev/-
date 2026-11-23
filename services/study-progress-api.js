import { getAuthSession, logoutLocal } from './auth.js'
import { API_BASE_URL } from '../config/api.js'
import { logApiFailure, publicApiErrorMessage } from './api-error.js'

let snapshot = null
let snapshotUserId = null
let pendingAction = null

export function currentStudyProgress() {
  const userId = getAuthSession()?.user?.id
  return userId && userId === snapshotUserId ? snapshot : null
}

export function clearStudyProgress() {
  snapshot = null
  snapshotUserId = null
  pendingAction = null
  uni.$emit('readEnglishStudyProgressUpdate')
}

export function cancelPendingStudyAction() { pendingAction = null }

export function resumePendingStudyAction() {
  const action = pendingAction
  pendingAction = null
  if (action) setTimeout(() => action(), 250)
}

export function requireStudyLogin(action) {
  if (getAuthSession()) return true
  pendingAction = action
  uni.navigateTo({ url: '/pages/account/login' })
  return false
}

function request(path, method = 'GET', data) {
  const session = getAuthSession()
  if (!session) return Promise.reject(new Error('请先登录'))
  return new Promise((resolve, reject) => {
    uni.request({
      url: API_BASE_URL + '/api/v1/me/' + path,
      method,
      data,
      header: { Accept: 'application/json', 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.token },
      success(response) {
        if (response.statusCode === 401) {
          clearStudyProgress()
          logoutLocal()
          reject(new Error('登录已过期，请重新登录'))
        } else if (response.statusCode >= 200 && response.statusCode < 300) resolve(response.data)
        else {
          const detail = response.data?.error?.message || response.data?.message || ''
          logApiFailure({ method, url: API_BASE_URL + '/api/v1/me/' + path, statusCode: response.statusCode, detail })
          reject(new Error(publicApiErrorMessage(response.statusCode)))
        }
      },
      fail(error) {
        logApiFailure({ method, url: API_BASE_URL + '/api/v1/me/' + path, detail: error.errMsg || 'network failure' })
        reject(new Error('网络连接失败，进度尚未保存'))
      }
    })
  })
}
export async function refreshStudyProgress() {
  const session = getAuthSession()
  if (!session) { clearStudyProgress(); return null }
  const userId = session.user.id
  const data = await request('study-progress')
  if (getAuthSession()?.user?.id === userId) {
    snapshot = data
    snapshotUserId = userId
    uni.$emit('readEnglishStudyProgressUpdate', data)
  }
  return data
}

export async function completeReadingOnServer(readingItemId) {
  const result = await request('reading-completions', 'POST', { readingItemId: Number(readingItemId) })
  await refreshStudyProgress()
  return result
}

export async function completeWordOnServer(payload) {
  const result = await request('word-learning-events', 'POST', payload)
  await refreshStudyProgress()
  return result
}

export function answerWordQuestion(wordId, payload) {
  return request('words/' + encodeURIComponent(wordId) + '/question-answer', 'POST', payload)
}

export async function setWordFavoriteOnServer(wordId, favorite) {
  const result = await request('word-favorites/' + encodeURIComponent(wordId), favorite ? 'PUT' : 'DELETE')
  await refreshStudyProgress()
  return result
}

export async function recordGrammarOnServer(lessonId) {
  const result = await request('grammar-activity/' + encodeURIComponent(lessonId), 'POST')
  await refreshStudyProgress()
  return result
}

export function practiceStatus(kind, contentId, page = 1) {
  return request('practice-attempts?kind=' + encodeURIComponent(kind) + '&contentId=' + encodeURIComponent(contentId) + '&page=' + page)
}

export function startPractice(kind, contentId, restart = false) {
  return request('practice-attempts', 'POST', { kind, contentId: Number(contentId), restart })
}

export function submitPracticeAnswer(attemptId, questionId, answer) {
  return request('practice-attempts/' + encodeURIComponent(attemptId) + '/answers', 'POST', { questionId: Number(questionId), answer })
}

export function practiceAttempt(attemptId) {
  return request('practice-attempts/' + encodeURIComponent(attemptId))
}

export async function savePuzzleOnServer(setId, cursorNext, reset = false) {
  const result = await request('puzzle-progress/' + encodeURIComponent(setId), 'PUT', { cursorNext, reset })
  await refreshStudyProgress()
  return result
}

export async function clearRecentOnServer() {
  await request('recent-activity', 'DELETE')
  await refreshStudyProgress()
}

export function serverRecentItems(data = currentStudyProgress()) {
  return (data?.recent || []).map(row => {
    const id = Number(row.targetId)
    const base = { key: row.category + ':' + id, index: id, title: row.title || '已下架内容', subtitle: row.subtitle || '', coverUrl: row.coverUrl || '', time: Date.parse(row.lastActiveAt) || 0 }
    if (row.category === 'reading' && row.readingKind === 'chapter') return { ...base, type: 'externalArticle', seriesId: row.seriesId, chapterId: id }
    if (row.category === 'reading') return { ...base, type: 'apiArticle', articleId: id }
    if (row.category === 'word') return { ...base, type: 'apiWord', wordId: id, word: row.title }
    if (row.category === 'grammar') return { ...base, type: 'apiGrammar', grammarId: id }
    return { ...base, type: 'apiPuzzle', puzzleSetId: id, puzzleTotal: row.puzzleTotal || 0, puzzleCursor: data?.puzzles?.[id]?.cursor || 0, puzzleCompleted: Boolean(data?.puzzles?.[id]?.completed) }
  })
}
