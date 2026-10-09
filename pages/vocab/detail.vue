<template>
  <StudyLayout v-if="ready && apiWord" title="单词详解" :scroll-top="scrollTop">
    <view class="page word-detail-page"><view class="word-hero"><view class="word-hero-top"><view class="word-source"><text class="eyebrow">{{ dailyStudy ? '今日单词' : readingId ? '本文重点词汇' : scope.isScoped ? scope.isExternal ? '本章重点词汇' : '本文重点词汇' : '单词详解' }}</text><text v-if="dailyStudy || scope.isScoped || readingId" class="word-source-progress">{{ readingId ? apiWordPosition + 1 : position + 1 }}/{{ readingId ? apiWordIds.length : studyIndexes.length }}</text></view><text class="favorite-toggle" :class="{active:isFavorite}" @tap="toggleFavorite">{{ isFavorite ? '★' : '☆' }}</text></view><text class="word-display">{{ currentWord.word }}</text><view class="pronounce-row"><text class="pronunciation">{{ currentWord.ipa }}</text></view><view class="word-badges"><text v-if="!currentWord.senses?.length" class="tag">{{ currentWord.pos }}</text><text class="tag">{{ currentWord.frequency }}</text><text v-if="dailyStudy && isLearned && !isTodayDone" class="tag prior-learned-tag">曾学过 · 今日待练</text><text v-else-if="isLearned" class="tag learned-tag">✓ 已学完</text></view><view v-if="currentWord.senses?.length" class="word-senses"><view v-for="(sense,index) in currentWord.senses" :key="index" class="word-sense"><text class="sense-pos">{{ sense.partOfSpeech || '释义' }}</text><text class="meaning">{{ sense.meaning }}</text></view></view><text v-else class="meaning">{{ currentWord.meaning }}</text></view><view v-if="content.type === 'officialAccount'" class="card source-card"><text class="detail-label">公众号文章</text><text class="card-title">{{ content.title || '查看关联的公众号文章' }}</text><text class="card-sub">{{ content.summary || '词汇详解内容来自关联的公众号文章。' }}</text><button class="source-button" @tap="openOfficialArticle(content)">阅读公众号原文</button></view><rich-text v-else class="word-detail-content" :nodes="content.html" /></view>
    <template v-if="!readOnly" #fixed-action><view class="fixed-word-action"><button class="primary-button" @tap="beginSpelling">下一步 · 拼写练习</button></view></template>
  </StudyLayout>
  <StudyLayout v-else title="单词详解"><view class="page"><view class="card word-empty"><text class="card-title">{{ loadError || '正在加载单词…' }}</text></view></view></StudyLayout>
</template>
<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import StudyLayout from '../../components/StudyLayout.vue'
import { words, getWordContentSource } from '../index/learning-data.js'
import { localDayKey } from '../../config/daily-words.js'
import { scopedWords, studyWordIndexes, wordStudyQuery } from '../../features/vocab/word-scope.js'
import { openOfficialArticle } from '../../utils/open-official-article.js'
import { readingApi } from '../../services/reading-api.js'
import { currentStudyProgress, refreshStudyProgress, requireStudyLogin, setWordFavoriteOnServer } from '../../services/study-progress-api.js'
defineOptions({ inheritAttrs: false })
const ready = ref(false)
const loadError = ref('')
const item = ref(0)
const readOnly = ref(false)
const dailyStudy = ref(false)
const studyDate = ref('')
const source = ref('article')
const articleIndex = ref(-1)
const seriesIndex = ref(-1)
const chapterIndex = ref(0)
const apiWord = ref(null)
const readingId = ref('')
const apiWordIds = ref([])
const apiWordPosition = ref(0)
onLoad(options => {
  item.value = Number(options.item || 0)
  readOnly.value = options.readonly === '1'
  dailyStudy.value = options.study === 'daily'
  studyDate.value = options.day || ''
  source.value = options.source || 'article'
  articleIndex.value = options.article === undefined ? -1 : Number(options.article)
  seriesIndex.value = options.series === undefined ? -1 : Number(options.series)
  chapterIndex.value = Number(options.chapter || 0)
  if (options.apiWordId) { readingId.value=options.readingId||'';apiWordIds.value=(options.apiWordIds||'').split(',').filter(Boolean);apiWordPosition.value=Math.max(0,Number(options.apiWordPosition||0));Promise.all([readingApi.word(options.apiWordId),readingId.value?readingApi.words(readingId.value):Promise.resolve({items:[]})]).then(([word,result])=>{apiWord.value=word;if(!apiWordIds.value.length)apiWordIds.value=(result.items||[]).map(item=>String(item.wordId));ready.value=true}).catch(error=>{loadError.value=error.message||'词条内容加载失败'}) }
  else uni.switchTab({url:'/pages/vocab/index'})
})
const currentWord = computed(() => apiWord.value ? {...(words[item.value] || words[0]),word:apiWord.value.headword,ipa:apiWord.value.ipa,pos:apiWord.value.partOfSpeech,meaning:apiWord.value.meaning,senses:apiWord.value.senses||[],frequency:apiWord.value.frequencyLabel} : words[item.value] || words[0])
const content = computed(() => apiWord.value?.contentSource || getWordContentSource(currentWord.value))
const scope = computed(() => scopedWords(source.value,articleIndex.value,seriesIndex.value,chapterIndex.value))
const context = computed(() => ({dailyStudy:dailyStudy.value,studyDate:studyDate.value || localDayKey(),source:source.value,articleIndex:articleIndex.value,seriesIndex:seriesIndex.value,chapterIndex:chapterIndex.value}))
const studyIndexes = computed(() => studyWordIndexes(context.value))
const position = computed(() => studyIndexes.value.indexOf(item.value))
const favoriteApiIds = ref(currentStudyProgress()?.favoriteWordIds || [])
const learnedApiIds = ref(currentStudyProgress()?.wordIds || [])
const dailyApiIds = ref(currentStudyProgress()?.dailyWordIdsByDate?.[studyDate.value] || [])
const isFavorite = computed(() => Boolean(apiWord.value && favoriteApiIds.value.includes(Number(apiWord.value.id))))
const isLearned = computed(() => Boolean(apiWord.value && learnedApiIds.value.includes(Number(apiWord.value.id))))
const isTodayDone = computed(() => Boolean(apiWord.value && dailyApiIds.value.includes(Number(apiWord.value.id))))
const scrollTop = ref(0)
onShow(() => { refreshStudyProgress().then(data => { favoriteApiIds.value = data?.favoriteWordIds || []; learnedApiIds.value = data?.wordIds || []; dailyApiIds.value = data?.dailyWordIdsByDate?.[studyDate.value] || [] }).catch(() => {}) })
function syncNextWord({from,to}) { if (item.value !== from || readOnly.value) return; item.value = to; apiWord.value = null; scrollTop.value = 1; nextTick(() => { scrollTop.value = 0 }) }
onMounted(() => uni.$on('readEnglishAdvanceWord',syncNextWord))
onUnmounted(() => uni.$off('readEnglishAdvanceWord',syncNextWord))
async function toggleFavorite() {
  if (apiWord.value) {
    if (!requireStudyLogin(toggleFavorite)) return
    try {
      const next = !isFavorite.value
      await setWordFavoriteOnServer(apiWord.value.id, next)
      favoriteApiIds.value = currentStudyProgress()?.favoriteWordIds || []
    } catch (error) { uni.showToast({title:error.message || '收藏失败',icon:'none'}) }
    return
  }
  uni.showToast({title:'词条不可用',icon:'none'})
}
function beginSpelling() { const apiQuery=apiWord.value?'&readingId='+encodeURIComponent(readingId.value)+'&apiWordId='+encodeURIComponent(apiWord.value.id)+'&apiWordIds='+encodeURIComponent(apiWordIds.value.join(','))+'&apiWordPosition='+apiWordPosition.value+(dailyStudy.value?'&study=daily&day='+studyDate.value:''):'';uni.navigateTo({url:'/pages/vocab/spell?item=' + item.value + '&from=worddetail' + (apiQuery || wordStudyQuery(context.value))}) }
</script>
