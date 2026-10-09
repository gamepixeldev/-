const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000').replace(/\/$/, '')

function request(path, method = 'GET', data) {
  return new Promise((resolve, reject) => {
    uni.request({
      url: apiBaseUrl + '/api/v1' + path,
      method,
      data,
      header: { Accept: 'application/json' },
      success(response) {
        if (response.statusCode >= 200 && response.statusCode < 300) resolve(response.data)
        else reject(new Error(response.data?.error?.message || `请求失败（${response.statusCode}）`))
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
  checkQuestion(id, answer) { return request('/reading-questions/' + encodeURIComponent(id) + '/check', 'POST', { answer }) },
  word(id) { return request('/words/' + encodeURIComponent(id)) },
  dailyWords() { return request('/daily-words/today') },
  grammarLessons(cursor) { return request('/grammar-lessons?limit=50' + (cursor ? '&cursor=' + encodeURIComponent(cursor) : '')) },
  grammarLesson(id) { return request('/grammar-lessons/' + encodeURIComponent(id)) },
  grammarQuestions(id) { return request('/grammar-lessons/' + encodeURIComponent(id) + '/questions') },
  checkGrammarQuestion(id, answer) { return request('/grammar-questions/' + encodeURIComponent(id) + '/check', 'POST', {answer}) },
  puzzleSets(cursor) { return request('/puzzle-sets?limit=50' + (cursor ? '&cursor=' + encodeURIComponent(cursor) : '')) },
  puzzleSet(id) { return request('/puzzle-sets/' + encodeURIComponent(id)) },
  checkPuzzleSentence(id, tokenIds) { return request('/puzzle-sentences/' + encodeURIComponent(id) + '/check', 'POST', {tokenIds}) },
  puzzleHint(id) { return request('/puzzle-sentences/' + encodeURIComponent(id) + '/hint') }
}
