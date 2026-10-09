import { startPuzzleSession } from '../puzzle/puzzle-session.js'

export function openRecentItem(item) {
  if (item.type === 'puzzle') { startPuzzleSession(item.index); return }
  // 开发期旧记录保存的是 slug；API 已改用整数 ID，避免跳转到无效详情。
  if (item.type === 'apiArticle' && !/^\d+$/.test(String(item.articleId))) {
    uni.switchTab({url:'/pages/reading/index'})
    return
  }
  const paths = {
    article:'/pages/reading/article?item=' + item.index,
    apiArticle:'/pages/reading/article?id=' + encodeURIComponent(item.articleId),
    externalArticle:item.chapterId ? '/pages/reading/chapter?seriesId=' + encodeURIComponent(item.seriesId) + '&chapterId=' + encodeURIComponent(item.chapterId) : '/pages/reading/chapter?item=' + item.seriesIndex + '&chapter=' + item.chapterIndex,
    apiWord:'/pages/vocab/detail?item=0&apiWordId='+encodeURIComponent(item.wordId)+'&readonly=1',
    word:'/pages/vocab/detail?item=' + item.index + '&readonly=1',
    grammar:'/pages/grammar/detail?item=' + item.index
  }
  if (item.type === 'apiGrammar') { uni.switchTab({url:'/pages/grammar/index'}); return }
  if (item.type === 'apiPuzzle') { uni.switchTab({url:'/pages/puzzle/index'}); return }
  if (paths[item.type]) uni.navigateTo({url:paths[item.type]})
}

export function recentIcon(type) { return ({article:'▤',apiArticle:'▤',externalArticle:'▤',word:'Aa',apiWord:'Aa',grammar:'文',apiGrammar:'文',puzzle:'拼',apiPuzzle:'拼'})[type] || '•' }
export function recentTone(type) { return ({article:'blue',apiArticle:'blue',word:'mint',apiWord:'mint',grammar:'lilac',apiGrammar:'lilac',puzzle:'gold',apiPuzzle:'gold'})[type] || 'blue' }
