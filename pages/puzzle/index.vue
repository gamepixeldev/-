<template>
  <StudyLayout title="拼句练习" :show-back="false" :scroll-top="scrollTop" @load-more="loadMore">
    <template #action><text @tap="showGuide">ⓘ</text></template>
      <view class="page puzzle-page">
        <view class="hero-home puzzle-home-hero"><view class="eyebrow">句子训练</view><text class="puzzle-hero-title">从理解句意，<br/>到准确组织表达</text><text class="puzzle-hero-sub">通过句子重组，巩固语序、句型与语法。</text><view class="hero-book puzzle-book">拼</view></view>
        <view v-if="resumablePuzzle" class="puzzle-resume-card" @tap="startPuzzle(resumablePuzzle)"><view class="puzzle-resume-top"><text>继续上次练习</text><text>{{ resumablePuzzle.cursor }} / {{ resumablePuzzle.sentenceCount }} 句</text></view><text class="puzzle-resume-title">{{ resumablePuzzle.title }}</text><view class="puzzle-resume-bottom"><view class="puzzle-resume-track"><view :style="{width: resumablePuzzle.cursor / resumablePuzzle.sentenceCount * 100 + '%'}"></view></view><text>继续　›</text></view></view>
        <view class="section-head puzzle-list-head"><text class="section-title">拼句练习</text><text v-if="setsLoaded" class="section-note">{{ visiblePuzzleSets.length }} 篇</text></view>
        <view class="puzzle-filters"><text v-for="filter in puzzleFilters" :key="filter.id" class="puzzle-filter" :class="{on:puzzleFilter === filter.id}" @tap="selectFilter(filter.id)">{{ filter.label }}</text></view>
        <view v-if="!setsLoaded && !puzzleSets.length" class="state-skeleton"><view class="skeleton-line medium"></view><view class="skeleton-line short"></view></view>
        <view v-else-if="setsError && !puzzleSets.length" class="study-empty-state"><text class="study-empty-title">拼句内容暂时没加载出来</text><text class="study-empty-copy">{{ setsError }}</text><text class="study-empty-action" @tap="loadPuzzleSets">重新加载　›</text></view>
        <view v-else-if="setsLoaded && !visiblePuzzleSets.length" class="study-empty-state"><text class="study-empty-icon">拼</text><text class="study-empty-title">这里还没有练习</text><text class="study-empty-copy">换个分类看看吧。</text></view>
        <view v-for="set in pagedPuzzleSets" :key="set.id" class="card puzzle-source-card"><view class="puzzle-source" @tap="startPuzzle(set)"><view class="puzzle-cover"><image v-if="set.coverUrl" class="puzzle-cover-image" :src="set.coverUrl" mode="aspectFill" /><view v-if="set.coverUrl" class="puzzle-cover-tint"></view><text v-else>{{ coverGlyph(set.title) }}</text></view><view class="puzzle-source-copy"><text class="card-title">{{ set.title }}</text><text class="card-sub">{{ set.subtitle }}　·　{{ set.sentenceCount }} 句</text><text v-if="progressFor(set).cursor || progressFor(set).completed" class="puzzle-set-status">{{ progressFor(set).completed ? '已完成' : '已完成 ' + progressFor(set).cursor + ' / ' + set.sentenceCount + ' 句' }}</text></view><text class="arr">›</text></view><view v-if="progressFor(set).cursor || progressFor(set).completed" class="puzzle-card-bottom"><view class="puzzle-card-track"><view :style="{width: (progressFor(set).completed ? 100 : progressFor(set).cursor / set.sentenceCount * 100) + '%'}"></view></view><text class="puzzle-set-restart" @tap.stop="startPuzzle(set,true)">从头开始</text></view></view>
        <view v-if="pagedPuzzleSets.length < visiblePuzzleSets.length" class="puzzle-load-state" @tap="loadMore">加载更多　›</view>
      </view>
  </StudyLayout>
</template>

<script setup>
import { computed, nextTick, ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { readingApi } from '../../services/reading-api.js'
import { currentStudyProgress, refreshStudyProgress, requireStudyLogin, savePuzzleOnServer, serverRecentItems } from '../../services/study-progress-api.js'
import StudyLayout from '../../components/StudyLayout.vue'
import { setReadingTabBarTheme } from '../../utils/reading-tabbar-theme.js'

const puzzleFilters = [{id:'all',label:'全部'},{id:'independent',label:'独立练习'},{id:'article',label:'精读配套'}]
const puzzleFilter = ref('all')
const pageSize = ref(6)
const scrollTop = ref(0)
const puzzleSets = ref([])
const setsLoaded = ref(false)
const setsError = ref('')
const progress = ref(currentStudyProgress()?.puzzles || {})
const recentItems = ref(serverRecentItems())
const visiblePuzzleSets = computed(() => puzzleSets.value.filter(set => puzzleFilter.value === 'all' || (puzzleFilter.value === 'article' ? Boolean(set.sourceReadingItemId) : !set.sourceReadingItemId)))
const pagedPuzzleSets = computed(() => visiblePuzzleSets.value.slice(0,pageSize.value))
const resumablePuzzle = computed(() => puzzleSets.value.map(set => ({...set,...progressFor(set)})).filter(set => set.cursor > 0 && set.cursor < set.sentenceCount && !set.completed).sort((a,b) => b.updatedAt - a.updatedAt)[0] || null)

onShow(async () => {
  setReadingTabBarTheme(false, 'pages/puzzle/index')
  loadPuzzleSets()
  refreshStudyProgress().then(data => { progress.value = data?.puzzles || {}; recentItems.value = serverRecentItems(data) }).catch(() => {})
})
async function loadPuzzleSets() {
  setsError.value = ''
  try {
    const items = []; let cursor = null
    do { const page = await readingApi.puzzleSets(cursor); items.push(...(page.items || [])); cursor = page.nextCursor || null } while (cursor)
    puzzleSets.value = items
  } catch (error) { setsError.value = error.message || '请检查网络后重试' }
  finally { setsLoaded.value = true }
}
function progressFor(set) {
  const saved = progress.value[set.id] || {}
  const recentTime = recentItems.value.find(item => item.type === 'apiPuzzle' && item.puzzleSetId === set.id)?.time || 0
  return {cursor:Math.min(saved.cursor || 0,set.sentenceCount),completed:Boolean(saved.completed),updatedAt:Date.parse(saved.updatedAt) || recentTime}
}
function selectFilter(filter) { puzzleFilter.value = filter; pageSize.value = 6; scrollTop.value = 1; nextTick(() => { scrollTop.value = 0 }) }
function loadMore() { if (pageSize.value < visiblePuzzleSets.value.length) pageSize.value += 6 }
async function startPuzzle(set, fromStart = false) {
  if (!requireStudyLogin(() => startPuzzle(set, fromStart))) return
  if (fromStart) {
    uni.showModal({
      title: '从头开始练习？',
      content: '当前拼句进度将会清零。',
      confirmText: '从头开始',
      cancelText: '取消',
      success: result => { if (result.confirm) launchPuzzle(set, true) }
    })
    return
  }
  launchPuzzle(set, false)
}
async function launchPuzzle(set, fromStart) {
  try {
    progress.value = currentStudyProgress()?.puzzles || progress.value
    if (fromStart || progressFor(set).completed) await savePuzzleOnServer(set.id, 0, true)
    const cursor = fromStart ? 0 : Math.min(progressFor(set).cursor, set.sentenceCount - 1)
    progress.value = currentStudyProgress()?.puzzles || progress.value
    uni.navigateTo({url:'/pages/puzzle/play?id=' + set.id + '&sentence=' + Math.max(0,cursor)})
  } catch (error) { uni.showToast({title:error.message || '无法开始练习',icon:'none'}) }
}
function showGuide() { uni.showModal({title:'拼句练习',content:'根据中文意思，点选词块组成英文句子。每完成一句会自动保存进度；想重新练习，可在练习列表点击「从头开始」。',showCancel:false,confirmText:'知道了'}) }
function coverGlyph(title) { const first = [...String(title || '').trim()][0] || '拼'; return /^[a-z]$/i.test(first) ? first.toUpperCase() : first }
</script>
