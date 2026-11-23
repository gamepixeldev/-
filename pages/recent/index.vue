<template>
  <StudyLayout title="最近学习" :scroll-top="scrollTop" @load-more="loadMore">
    <view class="page recent-page"><view class="intro-block"><text class="eyebrow">YOUR LEARNING</text><text class="large-title">最近学习</text></view><view class="recent-category-tabs"><view v-for="category in categories" :key="category.id" class="recent-category" :class="{active:selectedCategory===category.id}" @tap="selectCategory(category.id)"><text>{{ category.label }}</text><text class="recent-count">{{ category.items.length }}</text></view></view><view v-if="visibleItems.length" class="recent-section"><view v-for="item in pagedItems" :key="item.key" class="card recent-entry" @tap="openItem(item)"><view v-if="hasCoverCard(item)" class="recent-cover" :class="'recent-cover-'+item.type"><image v-if="item.coverUrl" :src="item.coverUrl" mode="aspectFill" /><text v-else>{{ coverGlyph(item) }}</text></view><view v-else class="mini-icon" :class="recentTone(item.type)">{{ recentIcon(item.type) }}</view><view class="recent-copy"><text class="card-title">{{ item.title }}</text><text class="card-sub">{{ subtitle(item) }}</text><view v-if="item.type==='apiPuzzle'" class="puzzle-progress-track"><view class="puzzle-progress-fill" :style="{width:progressPercent(item)+'%'}"></view></view></view><text v-if="item.type!=='apiPuzzle'" class="chevron">›</text><view v-else class="puzzle-recent-actions"><text class="resume-puzzle" @tap.stop="openItem(item)">{{ item.puzzleCompleted ? '再练一次' : '继续' }}</text><text class="restart-puzzle" @tap.stop="restartPuzzle(item)">从头开始</text></view></view><text class="clear-history" @tap="clearRecent">清空最近学习记录</text></view><view v-else class="recent-empty"><view class="empty-illustration"><view class="empty-book">▤</view><view class="empty-spark spark-one">✦</view><view class="empty-spark spark-two">✧</view><view class="empty-orbit"></view></view><text class="empty-title">{{ emptyTitle }}</text><button class="empty-action" @tap="browseCategory">去{{ categoryLabel }}看看 <text>›</text></button></view></view>
  </StudyLayout>
</template>
<script setup>
import { computed, ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import StudyLayout from '../../components/StudyLayout.vue'
import { clearRecentOnServer, currentStudyProgress, refreshStudyProgress, savePuzzleOnServer, serverRecentItems } from '../../services/study-progress-api.js'
import { getAuthSession } from '../../services/auth.js'
import { openRecentItem, recentIcon, recentTone } from '../../features/recent/recent-navigation.js'

const recentItems = ref(serverRecentItems())
const learnedWordIds = ref(currentStudyProgress()?.wordIds || [])
const selectedCategory = ref('reading')
const pageSize = ref(10)
const scrollTop = ref(0)
const categories = computed(() => [
  {id:'reading',label:'精读',items:recentItems.value.filter(item => ['apiArticle','externalArticle'].includes(item.type))},
  {id:'grammar',label:'语法',items:recentItems.value.filter(item => item.type === 'apiGrammar')},
  {id:'word',label:'单词',items:recentItems.value.filter(item => item.type === 'apiWord' && learnedWordIds.value.includes(Number(item.wordId)))},
  {id:'puzzle',label:'拼句',items:recentItems.value.filter(item => item.type === 'apiPuzzle')}
])
const visibleItems = computed(() => categories.value.find(category => category.id === selectedCategory.value)?.items || [])
const pagedItems = computed(() => visibleItems.value.slice(0,pageSize.value))
const categoryLabel = computed(() => categories.value.find(category => category.id === selectedCategory.value)?.label || '学习')
const emptyTitle = computed(() => ({reading:'还没有精读记录',grammar:'还没有语法学习记录',word:'还没有单词学习记录',puzzle:'还没有拼句进度'})[selectedCategory.value])

onShow(() => {
  recentItems.value = serverRecentItems()
  learnedWordIds.value = currentStudyProgress()?.wordIds || []
  if (!getAuthSession()) return
  refreshStudyProgress().then(data => { recentItems.value = serverRecentItems(data); learnedWordIds.value = data?.wordIds || [] }).catch(error => uni.showToast({title:error.message || '记录加载失败',icon:'none'}))
})
function selectCategory(category) { selectedCategory.value = category; pageSize.value = 10; scrollTop.value = 1; setTimeout(() => { scrollTop.value = 0 }, 0) }
function loadMore() { if (pageSize.value < visibleItems.value.length) pageSize.value += 10 }
function subtitle(item) {
  if (item.type === 'apiWord') return '已学完 · ' + item.subtitle
  if (item.type !== 'apiPuzzle') return item.subtitle
  const total = item.puzzleTotal || 0
  return item.puzzleCompleted ? '已完成 · ' + total + ' 句' : '已完成 ' + (item.puzzleCursor || 0) + ' / ' + total + ' 句'
}
function hasCoverCard(item) { return ['apiArticle','externalArticle','apiGrammar','apiPuzzle'].includes(item.type) }
function coverGlyph(item) {
  const first = [...String(item.title || '').trim()][0] || '学'
  return /^[a-z]$/i.test(first) ? first.toUpperCase() : first
}
function progressPercent(item) { const total = item.puzzleTotal || 1; return Math.max(0,Math.min(100,item.puzzleCompleted ? 100 : (item.puzzleCursor || 0) / total * 100)) }
async function openItem(item) {
  if (item.type !== 'apiPuzzle') { openRecentItem(item); return }
  try {
    if (item.puzzleCompleted) await savePuzzleOnServer(item.puzzleSetId, 0, true)
    const cursor = item.puzzleCompleted ? 0 : Math.min(item.puzzleCursor, item.puzzleTotal - 1)
    uni.navigateTo({url:'/pages/puzzle/play?id=' + item.puzzleSetId + '&sentence=' + Math.max(0,cursor)})
  } catch (error) { uni.showToast({title:error.message || '无法打开练习',icon:'none'}) }
}
async function restartPuzzle(item) {
  uni.showModal({
    title: '从头开始练习？',
    content: '当前拼句进度将会清零。',
    confirmText: '从头开始',
    cancelText: '取消',
    success: async result => {
      if (!result.confirm) return
      try { await savePuzzleOnServer(item.puzzleSetId, 0, true); uni.navigateTo({url:'/pages/puzzle/play?id=' + item.puzzleSetId + '&sentence=0'}) }
      catch (error) { uni.showToast({title:error.message || '重置失败',icon:'none'}) }
    }
  })
}
async function clearRecent() {
  if (!getAuthSession()) return
  try { await clearRecentOnServer(); recentItems.value = serverRecentItems(currentStudyProgress()) }
  catch (error) { uni.showToast({title:error.message || '清空失败',icon:'none'}) }
}
function browseCategory() { const route = ({reading:'/pages/reading/index',grammar:'/pages/grammar/index',word:'/pages/vocab/index',puzzle:'/pages/puzzle/index'})[selectedCategory.value]; uni.switchTab({url:route}) }
</script>
