<template>
  <StudyLayout v-if="ready" :title="isScoped ? '本文重点词汇' : '我的收藏'" theme-class="word-paper-theme">
    <view class="page vocab-list-page"><view class="intro-block"><text class="eyebrow">{{ isScoped ? 'ARTICLE WORDS' : 'SAVED WORDS' }}</text><text class="large-title">{{ isScoped ? articleTitle + ' · 重点词汇' : '我的收藏' }}</text></view><view v-if="apiLoading" class="state-skeleton"><view class="skeleton-line medium"></view><view class="skeleton-line short"></view></view><view v-else-if="apiError" class="study-empty-state"><text class="study-empty-title">词汇加载失败</text><text class="study-empty-copy">{{ apiError }}</text><text class="study-empty-action" @tap="loadWords">重新加载　›</text></view><view v-else-if="visibleWords.length" class="word-list"><view v-for="word in visibleWords" :key="word.wordId" class="card word-row" @tap="openWord(word)"><view><text class="word-main">{{ word.word }}</text><text class="word-sub">{{ word.pos }}　{{ word.meaning }}</text></view><text v-if="learnedWordIds.includes(Number(word.wordId))" class="row-learned">已学完</text><text v-if="favoriteWordIds.includes(Number(word.wordId))" class="row-favorite">★</text><text class="chevron">›</text></view></view><view v-else class="study-empty-state"><text class="study-empty-icon">{{ readingId ? 'Aa' : '☆' }}</text><text class="study-empty-title">{{ readingId ? '暂无重点词汇' : '还没有收藏单词' }}</text><text class="study-empty-copy">{{ readingId ? '这篇文章暂未添加重点词汇。' : '遇到想反复看的单词，点亮详情页的星星。' }}</text><text v-if="!readingId" class="study-empty-action" @tap="back">返回今日单词　›</text></view></view>
  </StudyLayout>
</template>
<script setup>
import { computed, ref } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import StudyLayout from '../../components/StudyLayout.vue'
import { readingApi } from '../../services/reading-api.js'
import { currentStudyProgress, refreshStudyProgress } from '../../services/study-progress-api.js'
defineOptions({ inheritAttrs: false })
const ready = ref(false)
const readingId = ref('')
const apiArticle = ref(null)
const apiWords = ref([])
const apiError = ref('')
const apiLoading = ref(false)
onLoad(options => {
  readingId.value = options.readingId || ''
  ready.value = true
  if (readingId.value) loadWords()
})
async function loadWords() {
  apiError.value = ''
  apiLoading.value = true
  try {
    const [article, result] = await Promise.all([readingApi.article(readingId.value), readingApi.words(readingId.value)])
    apiArticle.value = article
    apiWords.value = (result.items || []).map(word => ({...word,word:word.headword,pos:word.partOfSpeech}))
  } catch (failure) { apiError.value = failure.message }
  finally { apiLoading.value = false }
}
const isScoped = computed(() => Boolean(readingId.value))
const favoriteWordIds = ref(currentStudyProgress()?.favoriteWordIds || [])
const learnedWordIds = ref(currentStudyProgress()?.wordIds || [])
const favoriteApiWords = ref([])
const visibleWords = computed(() => readingId.value ? apiWords.value : favoriteApiWords.value)
const articleTitle = computed(() => apiArticle.value?.translation || apiArticle.value?.title || '')
onShow(() => {
  const sync = data => {
    favoriteWordIds.value = data?.favoriteWordIds || []
    learnedWordIds.value = data?.wordIds || []
    favoriteApiWords.value = (data?.favoriteWordIds || []).map(id => data?.wordSummariesById?.[id]).filter(Boolean).map(word => ({...word,wordId:word.id,word:word.headword,pos:word.partOfSpeech}))
  }
  sync(currentStudyProgress())
  refreshStudyProgress().then(sync).catch(() => {})
})
function openWord(word) {
  if (readingId.value) { const ids=apiWords.value.map(item=>item.wordId).join(','); uni.navigateTo({url:'/pages/vocab/detail?readingId='+encodeURIComponent(readingId.value)+'&apiWordId='+encodeURIComponent(word.wordId)+'&apiWordIds='+encodeURIComponent(ids)+'&apiWordPosition='+apiWords.value.findIndex(item=>Number(item.wordId)===Number(word.wordId))}); return }
  if (word.wordId) { uni.navigateTo({url:'/pages/vocab/detail?apiWordId='+encodeURIComponent(word.wordId)+'&readonly=1'}); return }
}
function back() { uni.navigateBack({fail:() => uni.switchTab({url:'/pages/vocab/index'})}) }
</script>
<style scoped>
.vocab-list-page{background:#f8f3e8;min-height:100%;padding-bottom:40rpx}
.vocab-list-page .eyebrow{color:#9a7452}
.vocab-list-page .large-title{color:#663b24}
.vocab-list-page .word-row{border:1rpx solid #eadfc7;background:#fffdf8;box-shadow:0 5rpx 14rpx rgba(104,67,37,.05)}
.vocab-list-page .word-main{color:#68452e}
.vocab-list-page .word-sub{color:#927963}
.vocab-list-page .chevron{color:#a98966}
.vocab-list-page .row-favorite{color:#a97825}
.vocab-list-page .study-empty-state{border-color:#eadfc7;background:linear-gradient(150deg,#fffdf8,#f7eedc);box-shadow:0 8rpx 20rpx rgba(104,67,37,.05)}
.vocab-list-page .study-empty-icon{background:#f0e5cd;color:#98744f}
.vocab-list-page .study-empty-title{color:#68452e}
.vocab-list-page .study-empty-copy{color:#927963}
.vocab-list-page .study-empty-action{background:#edf0d4;color:#70502e}
</style>
