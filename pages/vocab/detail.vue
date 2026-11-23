<template>
  <StudyLayout v-if="ready && apiWord" title="单词详解" :scroll-top="scrollTop">
    <view class="page word-detail-page" :class="{'has-fixed-action': !readOnly}"><view class="word-hero"><view class="word-hero-top"><view class="word-source"><text class="eyebrow">{{ dailyStudy ? '今日单词' : readingId ? '本文重点词汇' : '单词详解' }}</text><text v-if="apiWordIds.length" class="word-source-progress">{{ apiWordPosition + 1 }}/{{ apiWordIds.length }}</text></view><text class="favorite-toggle" :class="{active:isFavorite}" @tap="toggleFavorite">{{ isFavorite ? '★' : '☆' }}</text></view><text class="word-display">{{ currentWord.word }}</text><view class="pronounce-row"><text class="pronunciation">{{ currentWord.ipa }}</text></view><view class="word-badges"><text v-if="!currentWord.senses?.length" class="tag">{{ currentWord.pos }}</text><text v-if="currentWord.frequency" class="tag">{{ currentWord.frequency }}</text><text v-if="dailyStudy && isLearned && !isTodayDone" class="tag prior-learned-tag">曾学过 · 今日待练</text><text v-else-if="isLearned" class="tag learned-tag">✓ 已学完</text></view><view v-if="currentWord.senses?.length" class="word-senses"><view v-for="(sense,index) in currentWord.senses" :key="index" class="word-sense"><text class="sense-pos">{{ sense.partOfSpeech || '释义' }}</text><text class="meaning">{{ sense.meaning }}</text></view></view><text v-else class="meaning">{{ currentWord.meaning }}</text></view><view v-if="versionOptions.length" class="version-picker"><text>{{ versionName }}</text><text v-if="versionOptions.length > 1" @tap="chooseVersion">切换版本 ›</text></view><view v-if="content.type === 'officialAccount'" class="card source-card"><text class="detail-label">公众号文章</text><text class="card-title">{{ content.title || '查看关联的公众号文章' }}</text><text class="card-sub">{{ content.summary || '词汇详解内容来自关联的公众号文章。' }}</text><button class="source-button" @tap="openOfficialArticle(content)">阅读公众号原文</button></view><StructuredWordDetail v-else-if="content.type === 'structured'" :sections="content.sections || []" @select-section="scrollToSection" /><rich-text v-else class="word-detail-content" :nodes="content.html" /><view class="detail-feedback"><FeedbackEntry target-type="word" :target-id="apiWord.id" :target-title="currentWord.word" /></view></view>
    <template v-if="!readOnly || searchEntry" #fixed-action><view class="fixed-word-action"><button class="primary-button" @tap="beginSpelling">{{ Number(apiWord.questionCount) ? '下一步 · 配套练习' : '下一步 · 拼写练习' }}</button></view></template>
  </StudyLayout>
  <StudyLayout v-else title="单词详解"><view class="page"><view class="card word-empty"><text class="card-title">{{ loadError || '正在加载单词…' }}</text></view></view></StudyLayout>
</template>
<script setup>
import { computed, nextTick, ref } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import StudyLayout from '../../components/StudyLayout.vue'
import FeedbackEntry from '../../components/FeedbackEntry.vue'
import StructuredWordDetail from '../../components/vocab/StructuredWordDetail.vue'
import { openOfficialArticle } from '../../utils/open-official-article.js'
import { consumePendingWord, parseWordIds } from '../../features/vocab/word-route.js'
import { readingApi } from '../../services/reading-api.js'
import { cachedVocabularyBook } from '../../services/vocabulary-book.js'
import { currentStudyProgress, refreshStudyProgress, requireStudyLogin, setWordFavoriteOnServer } from '../../services/study-progress-api.js'
defineOptions({ inheritAttrs: false })
const ready = ref(false)
const loadError = ref('')
const readOnly = ref(false)
const searchEntry = ref(false)
const dailyStudy = ref(false)
const studyDate = ref('')
const planId = ref('')
const apiWord = ref(null)
const readingId = ref('')
const apiWordIds = ref([])
const apiWordPosition = ref(0)
const scrollTop = ref(0)
onLoad(options => {
  searchEntry.value = options.from === 'search'
  readOnly.value = options.readonly === '1' && !searchEntry.value
  dailyStudy.value = options.study === 'daily'
  studyDate.value = options.day || ''
  planId.value = options.planId || ''
  if (!options.apiWordId) { uni.switchTab({url:'/pages/vocab/index'}); return }
  readingId.value = options.readingId || ''
  apiWordIds.value = parseWordIds(options.apiWordIds)
  apiWordPosition.value = Math.max(0, Number(options.apiWordPosition || 0))
  const next = consumePendingWord()
  if (next && String(next.word.id) === String(options.apiWordId)) {
    apiWord.value = next.word
    ready.value = true
  } else {
    readingApi.word(options.apiWordId, {planId: planId.value, bookId: cachedVocabularyBook(), readingId: readingId.value}).then(word => { apiWord.value = word; ready.value = true })
      .catch(error => { loadError.value = error.message || '词条内容加载失败' })
  }
})
const currentWord = computed(() => ({word:apiWord.value?.headword || '',ipa:apiWord.value?.ipa || '',pos:apiWord.value?.partOfSpeech || '',meaning:apiWord.value?.meaning || '',senses:apiWord.value?.senses || [],frequency:apiWord.value?.frequencyLabel || ''}))
const content = computed(() => apiWord.value?.contentSource || {type:'richtext',html:''})
const versionOptions = computed(() => [...(apiWord.value?.hasCommonDetail ? [{levelId:0,name:'通用版'}] : []), ...(apiWord.value?.detailVersions || []).map(item => ({...item,name:item.name+'版'}))])
const versionName = computed(() => versionOptions.value.find(item => Number(item.levelId) === Number(apiWord.value?.detailVersionLevelId))?.name || '通用版')
let switchingVersion = false
function chooseVersion() {
  if (switchingVersion) return
  uni.showActionSheet({itemList:versionOptions.value.map(item=>item.name),success:async result=>{
    const item=versionOptions.value[result.tapIndex]; if (!item || switchingVersion) return
    switchingVersion=true
    try { apiWord.value=await readingApi.word(apiWord.value.id,{versionLevelId:item.levelId,trackView:false}) }
    catch (_) { uni.showToast({title:'版本加载失败，请重试',icon:'none'}) }
    finally { switchingVersion=false }
  }})
}
const favoriteApiIds = ref(currentStudyProgress()?.favoriteWordIds || [])
const learnedApiIds = ref(currentStudyProgress()?.wordIds || [])
const dailyApiIds = ref([])
const isFavorite = computed(() => Boolean(apiWord.value && favoriteApiIds.value.includes(Number(apiWord.value.id))))
const isLearned = computed(() => Boolean(apiWord.value && learnedApiIds.value.includes(Number(apiWord.value.id))))
const isTodayDone = computed(() => Boolean(apiWord.value && dailyApiIds.value.includes(Number(apiWord.value.id))))
onShow(() => {
  refreshStudyProgress().then(data => { favoriteApiIds.value = data?.favoriteWordIds || []; learnedApiIds.value = data?.wordIds || []; dailyApiIds.value = planId.value ? data?.dailyWordIdsByPlan?.[planId.value] || [] : data?.dailyWordIdsByDate?.[studyDate.value] || [] }).catch(() => {})
})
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
}
function beginSpelling() { if (!requireStudyLogin(beginSpelling)) return; const query='from=worddetail&readingId='+encodeURIComponent(readingId.value)+'&apiWordId='+encodeURIComponent(apiWord.value.id)+'&apiWordIds='+encodeURIComponent(apiWordIds.value.join(','))+'&apiWordPosition='+apiWordPosition.value+(dailyStudy.value?'&study=daily&day='+encodeURIComponent(studyDate.value)+'&planId='+encodeURIComponent(planId.value):''); const hasQuestion=Number(apiWord.value.questionCount)>0; const path=hasQuestion?'/pages/vocab/question?'+query+'&levelId='+encodeURIComponent(apiWord.value.detailVersionLevelId || 0):'/pages/vocab/spell?'+query; uni.redirectTo({url:path,fail:()=>uni.showToast({title:'页面切换失败，请重试',icon:'none'})}) }
function scrollToSection(sectionKey) {
  const targetId = '#word-section-' + sectionKey
  const query = uni.createSelectorQuery()
  query.select(targetId).boundingClientRect()
  query.select('#study-scroll-container').boundingClientRect()
  query.select('#study-scroll-container').scrollOffset()
  query.exec(([targetRect, containerRect, scrollOffset]) => {
    if (!targetRect || !containerRect) return
    const currentTop = Number(scrollOffset?.scrollTop) || 0
    const nextTop = Math.max(0, currentTop + targetRect.top - containerRect.top - 10)
    if (Math.abs(nextTop - scrollTop.value) < 1) {
      scrollTop.value = nextTop > 0 ? nextTop - 1 : 1
      nextTick(() => { scrollTop.value = nextTop })
      return
    }
    scrollTop.value = nextTop
  })
}
</script>

<style scoped>
.version-picker{display:flex;align-items:center;justify-content:space-between;margin:24rpx 0;color:#8495aa;font-size:24rpx}.version-picker text:last-child{color:#3978ef;padding:10rpx}
</style>
