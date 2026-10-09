const storageKey = 'readEnglishAuthSession'
const skippedProfileKey = 'readEnglishSkippedProfileUsers'
const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000').replace(/\/$/, '')

export function getAuthSession() {
  try {
    const session = uni.getStorageSync(storageKey)
    if (session?.expiresAt && Date.parse(session.expiresAt) <= Date.now()) {
      uni.removeStorageSync(storageKey)
      return null
    }
    return session && typeof session.token === 'string' && session.token && session.user?.id ? session : null
  } catch (_) { return null }
}

export function getCurrentUser() { return getAuthSession()?.user || null }

function requestWithToken(path, method, token, data) {
  return new Promise((resolve, reject) => {
    uni.request({
      url: apiBaseUrl + '/api/v1/' + path,
      method,
      header: { Accept: 'application/json', 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      data,
      success(response) { resolve(response) },
      fail() { reject(new Error('网络连接失败')) }
    })
  })
}

function saveCurrentUser(user) {
  const session = getAuthSession()
  if (!session || !user?.id) return null
  uni.setStorageSync(storageKey, { ...session, user })
  uni.$emit('readEnglishAuthUpdate', user)
  return user
}

export function needsProfile(user) { return !user?.name || user.name === '微信用户' }

export function displayUserName(user) {
  if (!user) return ''
  return needsProfile(user) ? `用户 ${Number(user.id) + 10000}` : user.name
}

export function shouldPromptForProfile(user) {
  if (!user) return false
  if (!needsProfile(user)) return false
  try { return !uni.getStorageSync(skippedProfileKey)?.[user.id] } catch (_) { return true }
}

export function markProfileSkipped(user) {
  if (!user?.id) return
  try {
    const skipped = uni.getStorageSync(skippedProfileKey) || {}
    uni.setStorageSync(skippedProfileKey, { ...skipped, [user.id]: true })
  } catch (_) {}
}

export async function updateNickname(name) {
  const session = getAuthSession()
  if (!session) throw new Error('请先登录')
  const response = await requestWithToken('auth/profile', 'PATCH', session.token, { name })
  if (response.statusCode !== 200 || !response.data?.user) throw new Error(response.data?.error?.message || '昵称保存失败')
  const user = saveCurrentUser(response.data.user)
  if (!user) return null
  try {
    const skipped = uni.getStorageSync(skippedProfileKey) || {}
    if (skipped[user.id]) {
      delete skipped[user.id]
      uni.setStorageSync(skippedProfileKey, skipped)
    }
  } catch (_) {}
  return user
}

export async function uploadAvatar(filePath) {
  const session = getAuthSession()
  if (!session) throw new Error('请先登录')
  const response = await new Promise((resolve, reject) => {
    uni.uploadFile({
      url: apiBaseUrl + '/api/v1/auth/avatar',
      filePath,
      name: 'avatar',
      header: { Accept: 'application/json', Authorization: 'Bearer ' + session.token },
      success: resolve,
      fail: () => reject(new Error('头像上传失败，请检查网络'))
    })
  })
  let data
  try { data = JSON.parse(response.data) } catch (_) { throw new Error('头像上传失败，请重试') }
  if (response.statusCode !== 200 || !data?.user) throw new Error(data?.error?.message || '头像上传失败，请重试')
  return saveCurrentUser(data.user)
}

export async function refreshCurrentUser() {
  const session = getAuthSession()
  if (!session) return null
  const response = await requestWithToken('auth/me', 'GET', session.token)
  if (response.statusCode === 401) { logoutLocal(); return null }
  if (response.statusCode !== 200 || !response.data?.user?.id) throw new Error('账号信息暂时无法获取')
  return saveCurrentUser(response.data.user)
}

function exchangeWechatCode(code) {
  return new Promise((resolve, reject) => {
    uni.request({
      url: apiBaseUrl + '/api/v1/auth/wechat',
      method: 'POST',
      header: { Accept: 'application/json', 'Content-Type': 'application/json' },
      data: { code },
      success(response) {
        if (response.statusCode === 404) { reject(new Error('登录服务暂未开放')); return }
        if (response.statusCode < 200 || response.statusCode >= 300) {
          reject(new Error(response.data?.error?.message || response.data?.message || '登录失败，请稍后再试'))
          return
        }
        const session = response.data
        if (!session?.token || !session?.user?.id) { reject(new Error('登录数据不完整，请稍后再试')); return }
        resolve(session)
      },
      fail() { reject(new Error('网络连接失败，请检查网络后重试')) }
    })
  })
}

export async function loginWithWechat() {
  // #ifdef MP-WEIXIN
  const result = await new Promise((resolve, reject) => {
    uni.login({ provider: 'weixin', success: resolve, fail: () => reject(new Error('微信登录未完成，请重试')) })
  })
  if (!result?.code) throw new Error('未获取到微信登录凭证，请重试')
  const session = await exchangeWechatCode(result.code)
  uni.setStorageSync(storageKey, session)
  uni.$emit('readEnglishAuthUpdate', session.user)
  return session.user
  // #endif
  // #ifndef MP-WEIXIN
  throw new Error('请在微信小程序中使用微信登录')
  // #endif
}

export function logoutLocal() {
  try { uni.removeStorageSync(storageKey) } catch (_) {}
  uni.$emit('readEnglishAuthUpdate', null)
}

export async function logout() {
  const session = getAuthSession()
  if (session) {
    try { await requestWithToken('auth/logout', 'POST', session.token) } catch (_) {}
  }
  logoutLocal()
}
