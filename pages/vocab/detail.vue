<template>
  <StudyLayout v-if="ready && apiWord" ref="studyLayoutRef" title="单词详解" theme-class="word-paper-theme">
    <view class="page word-detail-page" :class="{ 'has-fixed-action': !readOnly || searchEntry }"><view class="word-hero"><view class="word-hero-top"><view class="word-source"><text class="eyebrow">{{ dailyStudy ? '今日单词' : readingId ? '本文重点词汇' : '单词详解' }}</text><text v-if="apiWordIds.length" class="word-source-progress">{{ apiWordPosition + 1 }}/{{ apiWordIds.length }}</text></view><text class="favorite-toggle" :class="{active:isFavorite}" @tap="toggleFavorite">{{ isFavorite ? '★' : '☆' }}</text></view><text class="word-display">{{ currentWord.word }}</text><view class="pronounce-row"><text class="pronunciation">{{ currentWord.ipa }}</text></view><view v-if="apiWord.audioAsset" class="audio-controls"><view v-if="apiWord.audioAsset" class="audio-play" :class="{playing:audioPlaying}" role="button" aria-label="播放单词发音" @tap.stop="playAudio()"><text class="audio-symbol">{{ audioPlaying ? "Ⅱ" : "▶" }}</text></view><view v-if="apiWord.audioAsset && speeds.length > 1" class="speed-options"><text v-for="speed in speeds" :key="speed" :class="{selected:audioSpeed===speed}" @tap="selectSpeed(speed)">{{ speed === 1 ? "正常" : speed + "×" }}</text></view></view><view class="word-badges"><text v-if="!currentWord.senses?.length" class="tag">{{ currentWord.pos }}</text><text v-if="currentWord.frequency" class="tag">{{ currentWord.frequency }}</text><text v-if="dailyStudy && isLearned && !isTodayDone" class="tag prior-learned-tag">曾学过 · 今日待练</text><text v-else-if="isLearned" class="tag learned-tag">✓ 已学完</text></view><view v-if="currentWord.senses?.length" class="word-senses"><view v-for="(sense,index) in currentWord.senses" :key="index" class="word-sense"><text class="sense-pos">{{ sense.partOfSpeech || '释义' }}</text><text class="meaning">{{ sense.meaning }}</text></view></view><text v-else class="meaning">{{ currentWord.meaning }}</text></view><view v-if="versionOptions.length" class="version-picker"><text>{{ versionName }}</text><text v-if="versionOptions.length > 1" @tap="chooseVersion">切换版本 ›</text></view><view v-if="content.type === 'officialAccount'" class="card source-card"><text class="detail-label">公众号文章</text><text class="card-title">{{ content.title || '查看关联的公众号文章' }}</text><text class="card-sub">{{ content.summary || '词汇详解内容来自关联的公众号文章。' }}</text><button class="source-button" @tap="openOfficialArticle(content)">阅读公众号原文</button></view><StructuredWordDetail v-else-if="content.type === 'structured'" :sections="content.sections || []" @scroll-to-section="scrollToSection" /><rich-text v-else class="word-detail-content" :nodes="content.html" /><view class="detail-feedback"><FeedbackEntry target-type="word" :target-id="apiWord.id" :target-title="currentWord.word" /></view></view>
    <template v-if="!readOnly || searchEntry" #fixed-action>
      <view class="word-detail-fixed-action">
        <button class="primary-button" @tap="beginSpelling">{{ Number(apiWord.questionCount) ? '下一步 · 配套练习' : '下一步 · 拼写练习' }}</button>
      </view>
    </template>
  </StudyLayout>
  <StudyLayout v-else title="单词详解"><view class="page"><view class="card word-empty"><text class="card-title">{{ loadError || '正在加载单词…' }}</text></view></view></StudyLayout>
</template>
<script setup>
import { computed, ref, watch, onBeforeUnmount } from 'vue'
import { onLoad, onShow, onHide } from '@dcloudio/uni-app'
import StudyLayout from '../../components/StudyLayout.vue'
import FeedbackEntry from '../../components/FeedbackEntry.vue'
import StructuredWordDetail from '../../components/vocab/StructuredWordDetail.vue'
import { openOfficialArticle } from '../../utils/open-official-article.js'
import { consumePendingWord, parseWordIds } from '../../features/vocab/word-route.js'
import { readingApi } from '../../services/reading-api.js'
import { cachedVocabularyBook } from '../../services/vocabulary-book.js'
import { currentStudyProgress, refreshStudyProgress, requireStudyLogin, setWordFavoriteOnServer } from '../../services/study-progress-api.js'
defineOptions({ inheritAttrs: false })
const speeds = computed(() => [1, 0.75, 0.5].filter(speed => speed === 1 || apiWord.value?.audioVariants?.[String(speed)]))
const audioSpeed = ref(1)
function selectSpeed(speed) { audioSpeed.value = speed; playAudio(true) }
const audioPlaying = ref(false)
let audioContext = null
function stopAudio() {
  if (audioContext) { audioContext.stop(); audioContext.destroy(); audioContext = null }
  audioPlaying.value = false
}
function playAudio(restart = false) {
  if (audioPlaying.value && !restart) { stopAudio(); return }
  const url = audioSpeed.value === 1 ? apiWord.value?.audioAsset : apiWord.value?.audioVariants?.[String(audioSpeed.value)]
  if (!url) return
  stopAudio()
  const context = uni.createInnerAudioContext()
  audioContext = context
  context.src = url
  context.onPlay(() => { if (audioContext === context) audioPlaying.value = true })
  context.onEnded(() => { if (audioContext === context) stopAudio() })
  context.onError(() => {
    if (audioContext !== context) return
    stopAudio()
    uni.showToast({title:'发音暂时无法播放',icon:'none'})
  })
  context.play()
}
onHide(stopAudio)
onBeforeUnmount(stopAudio)
const ready = ref(false)
const studyLayoutRef = ref(null)
const loadError = ref('')
const readOnly = ref(false)
const searchEntry = ref(false)
const dailyStudy = ref(false)
const studyDate = ref('')
const planId = ref('')
const apiWord = ref(null)
watch(() => apiWord.value?.id, () => { stopAudio(); audioSpeed.value = 1 })
const readingId = ref('')
const apiWordIds = ref([])
const apiWordPosition = ref(0)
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
function scrollToSection(position) {
  studyLayoutRef.value?.scrollToViewportTop(position)
}
</script>

<style scoped>
 .audio-controls{display:flex;align-items:center;flex-wrap:wrap;gap:12rpx;margin:12rpx 0 16rpx}
.speed-options{display:flex;gap:8rpx;align-items:center;flex-wrap:wrap}
.speed-options text{padding:7rpx 14rpx;border-radius:16rpx;color:#927963;font-size:22rpx;background:#f4e9d4;white-space:nowrap;flex-shrink:0;line-height:1.4}
.speed-options text.selected{background:#e9edcf;color:#667143;font-weight:650}
.pronounce-row{display:block;min-width:0}
.pronunciation{display:block;white-space:normal;overflow-wrap:anywhere;line-height:1.6}
.audio-play{display:flex;align-items:center;justify-content:center;width:54rpx;height:54rpx;flex-shrink:0;border:1rpx solid #d9bd83;border-radius:50%;background:#fff8e8;color:#866037}
.audio-play.playing{background:#e9edcf;color:#667143}
.audio-symbol{font-size:22rpx;line-height:1}

.version-picker{display:flex;align-items:center;justify-content:space-between;margin:22rpx 2rpx 20rpx;padding:14rpx 18rpx;border:1rpx solid #e6d7bb;border-radius:16rpx;background:#fffaf0;color:#866d53;font-size:23rpx}.version-picker text:last-child{padding:8rpx 12rpx;border-radius:12rpx;background:#edf0d4;color:#73502f;font-weight:650}
:global(.word-paper-theme){background:#f6efdf!important}
:global(.word-paper-theme .status-spacer),:global(.word-paper-theme .topbar){background:#f6efdf!important}
:global(.word-paper-theme .topbar){border-bottom-color:#e5d6b8!important}
:global(.word-paper-theme .top-title),:global(.word-paper-theme .back-arrow){color:#663b24!important}
:global(.word-paper-theme .top-action){color:#896344!important}
:global(.word-paper-theme .page-scroll){background:#f8f3e8!important}
.word-detail-page{background:#f8f3e8}
.word-detail-page.has-fixed-action{padding-bottom:40rpx!important}
.word-detail-page .word-hero{border:2rpx solid #d7b871!important;border-radius:26rpx!important;background:linear-gradient(145deg,#fffaf0 0%,#f6e9cf 100%)!important;box-shadow:0 7rpx 0 #eadbbd,0 13rpx 24rpx rgba(104,67,37,.08)}
.word-detail-page .eyebrow{color:#9a7452}
.word-detail-page .word-display{color:#663b24}
.word-detail-page .pronunciation{color:#987c66}
.word-detail-page .word-source-progress{background:#edf0d4;color:#72502e}
.word-detail-page .favorite-toggle{background:#fffdf6;color:#9c886f}
.word-detail-page .favorite-toggle.active{background:#f6e5b4;color:#a97825}
.word-detail-page .sense-pos{background:#e9edcf;color:#6f7542}
.word-detail-page .meaning{color:#70482f}
.word-detail-page .tag{background:#f1e8d7;color:#8a6c4e}
.word-detail-page .prior-learned-tag{background:#f7e8c7;color:#8e6c32}
.word-detail-page .learned-tag{background:#e9efd6;color:#667143}
.word-detail-page .word-detail-content{color:#644933}
.word-detail-page .source-card{border:1rpx solid #e4d3b1;background:#fffaf0;box-shadow:0 6rpx 16rpx rgba(104,67,37,.06)}
.word-detail-page .source-button{background:#c4ce75;color:#653b24}
:global(.word-paper-theme .detail-feedback .feedback-entry){color:#927962}
.word-detail-fixed-action{flex:none;padding:16rpx 30rpx calc(18rpx + env(safe-area-inset-bottom));border-top:1rpx solid #e4d4b4;background:#f8f3e8f5}
.word-detail-fixed-action .primary-button{height:88rpx;line-height:88rpx;background:#c4ce75;color:#653b24;box-shadow:0 7rpx 16rpx rgba(137,148,65,.22)}
</style>
