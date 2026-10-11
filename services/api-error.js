export function publicApiErrorMessage(statusCode) {
  if (statusCode === 401) return '登录状态已失效，请重新登录'
  if (statusCode === 403) return '暂时无法进行此操作'
  if (statusCode === 404) return '暂时没有找到相关内容'
  if (statusCode === 422) return '提交内容有误，请检查后重试'
  if (statusCode === 429) return '操作太频繁，请稍后再试'
  if (statusCode >= 500) return '服务暂时不可用，请稍后重试'
  return '请求未能完成，请稍后重试'
}

export function logApiFailure({ method, url, statusCode, detail }) {
  // Keep diagnostics in the developer console; never put URLs or server internals in page copy.
  console.error('[API request failed]', { method, url, statusCode, detail })
}
