import { savePuzzleOnServer } from '../../services/study-progress-api.js'

export async function openRecentItem(item) {
  if (item.type === 'apiPuzzle') {
    try {
      if (item.puzzleCompleted) await savePuzzleOnServer(item.puzzleSetId, 0, true)
      const cursor = item.puzzleCompleted ? 0 : Math.min(item.puzzleCursor || 0, (item.puzzleTotal || 1) - 1)
      uni.navigateTo({url:'/pages/puzzle/play?id='+encodeURIComponent(item.puzzleSetId)+'&sentence='+Math.max(0,cursor)})
    } catch (error) { uni.showToast({title:error.message || '无法打开练习',icon:'none'}) }
    return
  }
  if (item.type === 'externalArticle') {
    if (!item.seriesId || !item.chapterId) { uni.switchTab({url:'/pages/reading/index'}); return }
    uni.navigateTo({url:'/pages/reading/chapter?seriesId=' + encodeURIComponent(item.seriesId) + '&chapterId=' + encodeURIComponent(item.chapterId)})
    return
  }
  const paths = {
    apiArticle:'/pages/reading/article?id=' + encodeURIComponent(item.articleId),
    apiWord:'/pages/vocab/detail?apiWordId='+encodeURIComponent(item.wordId)+'&readonly=1',
  }
  if (item.type === 'apiGrammar') { uni.navigateTo({url:'/pages/grammar/detail?id='+encodeURIComponent(item.grammarId)}); return }
  if (paths[item.type]) uni.navigateTo({url:paths[item.type]})
}

export function recentIcon(type) { return ({apiArticle:'▤',externalArticle:'▤',apiWord:'Aa',apiGrammar:'文',apiPuzzle:'拼'})[type] || '•' }
export function recentTone(type) { return ({apiArticle:'blue',apiWord:'mint',apiGrammar:'lilac',apiPuzzle:'gold'})[type] || 'blue' }
