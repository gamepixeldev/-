import { API_BASE_URL } from '../config/api.js'
import { getAuthSession } from './auth.js'
const guestKey = 'readEnglishVocabularyLevelGuest'
const userKey = id => 'readEnglishVocabularyLevelUser:' + id
function read(key) { try { return Number(uni.getStorageSync(key)) || 0 } catch (_) { return 0 } }
function write(key, value) { try { uni.setStorageSync(key, Number(value) || 0) } catch (_) {} }
function request(method, data) {
  const session = getAuthSession()
  if (!session) return Promise.reject(new Error('请先登录'))
  return new Promise((resolve, reject) => uni.request({
    url: API_BASE_URL + '/api/v1/me/vocabulary-preference', method, data,
    header: { Accept: 'application/json', 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.token },
    success: res => res.statusCode >= 200 && res.statusCode < 300 ? resolve(res.data) : reject(new Error('学习范围暂时无法保存，请重试')),
    fail: () => reject(new Error('网络连接失败，请重试'))
  }))
}
export function cachedVocabularyLevel() { const session = getAuthSession(); return read(session ? userKey(session.user.id) : guestKey) }
export async function refreshVocabularyLevel() {
  const session = getAuthSession()
  if (!session) return read(guestKey)
  const result = await request('GET')
  if (getAuthSession()?.user?.id !== session.user.id) return 0
  let level = Number(result.levelId) || 0
  const guest = read(guestKey)
  if (!level && guest) { const saved = await request('PUT', { levelId: guest }); level = Number(saved.levelId) || 0 }
  if (getAuthSession()?.user?.id !== session.user.id) return 0
  write(userKey(session.user.id), level)
  if (guest) try { uni.removeStorageSync(guestKey) } catch (_) {}
  return level
}
export async function setVocabularyLevel(levelId) {
  const session = getAuthSession()
  if (session) {
    const result = await request('PUT', { levelId: Number(levelId) })
    if (getAuthSession()?.user?.id !== session.user.id) throw new Error('账号已切换，请重试')
    write(userKey(session.user.id), result.levelId)
  } else write(guestKey, levelId)
  return Number(levelId)
}
