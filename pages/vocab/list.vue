<template>
  <StudyLayout v-if="ready" :title="isScoped ? '本文重点词汇' : '我的收藏'">
    <view class="page"><view class="intro-block"><text class="eyebrow">{{ isScoped ? 'ARTICLE WORDS' : 'SAVED WORDS' }}</text><text class="large-title">{{ isScoped ? articleTitle + ' · 重点词汇' : '我的收藏' }}</text></view><view v-if="apiLoading" class="card word-empty"><text class="card-title">正在加载词汇…</text></view><view v-else-if="apiError" class="card word-empty"><text class="card-title">词汇加载失败</text><text class="card-sub">{{ apiError }}</text><text class="inline-link" @tap="loadWords">重试　›</text></view><view v-else-if="visibleWords.length" class="word-list"><view v-for="word in visibleWords" :key="word.wordId" class="card word-row" @tap="openWord(word)"><view><text class="word-main">{{ word.word }}</text><text class="word-sub">{{ word.pos }}　{{ word.meaning }}</text></view><text v-if="learnedWordIds.includes(Number(word.wordId))" class="row-learned">已学完</text><text v-if="favoriteWordIds.includes(Number(word.wordId))" class="row-favorite">★</text><text class="chevron">›</text></view></view><view v-else class="card word-empty"><text class="card-title">{{ readingId ? '暂无重点词汇' : '暂无收藏' }}</text><text v-if="!readingId" class="inline-link" @tap="back">返回今日单词　›</text></view></view>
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
const articleIndex = ref(-1)
const source = ref('article')
const seriesIndex = ref(0)
const chapterIndex = ref(0)
const readingId = ref('')
const apiArticle = ref(null)
const apiWords = ref([])
const apiError = ref('')
const apiLoading = ref(false)
onLoad(options => {
  articleIndex.value = options.article === undefined ? -1 : Number(options.article)
  source.value = options.source || 'article'
  seriesIndex.value = Number(options.series || 0)
  chapterIndex.value = Number(options.chapter || 0)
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
  if (readingId.value) { const ids=apiWords.value.map(item=>item.wordId).join(','); uni.navigateTo({url:'/pages/vocab/detail?item=0&readingId='+encodeURIComponent(readingId.value)+'&apiWordId='+encodeURIComponent(word.wordId)+'&apiWordIds='+encodeURIComponent(ids)+'&apiWordPosition='+apiWords.value.findIndex(item=>Number(item.wordId)===Number(word.wordId))}); return }
  if (word.wordId) { uni.navigateTo({url:'/pages/vocab/detail?item=0&apiWordId='+encodeURIComponent(word.wordId)+'&readonly=1'}); return }
}
function back() { uni.navigateBack({fail:() => uni.switchTab({url:'/pages/vocab/index'})}) }
</script>
