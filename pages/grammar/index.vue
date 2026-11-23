<template>
  <StudyLayout title="语法学习" :show-back="false" :scroll-top="scrollTop" @load-more="loadMore">
    <view class="page grammar-page">
      <view class="hero-home grammar-home-hero"><view class="eyebrow">语法精讲</view><text class="grammar-hero-title">解析句子成分，<br/>掌握语法规则。</text><text class="grammar-hero-sub">从结构关系到实际用法，理解句子如何构成。</text><view class="hero-book grammar-book">文</view></view>
      <view class="filters grammar-filters"><text v-for="filter in filters" :key="filter" class="filter" :class="{on: selectedFilter === filter}" @tap="selectFilter(filter)">{{ filter }}</text></view>
      <view v-if="loading && !lessons.length" class="grammar-state">正在加载…</view>
      <view v-else-if="loadError && !lessons.length" class="grammar-state"><text>语法课程暂时无法加载</text><text class="grammar-retry" @tap="refreshLessons">重新加载　›</text></view>
      <view v-else-if="loaded && !lessons.length" class="grammar-state"><text>{{ selectedFilter === '全部' ? '暂无语法课程' : '该级别暂无语法课程' }}</text></view>
      <view v-else class="grammarlist"><view v-for="item in lessons" :key="item.id" class="gramrow" @tap="openGrammar(item)"><view class="gram-cover"><image v-if="item.coverUrl" class="gram-cover-image" :src="item.coverUrl" mode="aspectFill" /><view v-if="item.coverUrl" class="gram-cover-tint"></view><text v-else>{{ coverGlyph(item.title) }}</text></view><view class="gramrow-copy"><text class="gramrow-title">{{ item.title }}</text><text class="gramrow-sub">{{ item.level }}　·　讲解与练习</text></view><text class="arr">›</text></view></view>
      <view v-if="lessons.length && loading" class="grammar-more">正在加载…</view>
      <view v-else-if="lessons.length && loadError" class="grammar-more grammar-retry" @tap="retryLoad">加载失败，点击重试</view>
    </view>
  </StudyLayout>
</template>
<script setup>
import { computed, nextTick, ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import StudyLayout from '../../components/StudyLayout.vue'
import { readingApi } from '../../services/reading-api.js'
import { setReadingTabBarTheme } from '../../utils/reading-tabbar-theme.js'

const selectedFilter = ref('全部')
const grammarLevels = ref([])
const filters = computed(() => ['全部', ...grammarLevels.value])
const lessons = ref([])
const nextCursor = ref(null)
const scrollTop = ref(0)
const loading = ref(false)
const loaded = ref(false)
const loadError = ref('')
const failedRefresh = ref(false)
let requestVersion = 0
let levelsVersion = 0

onShow(() => {
  setReadingTabBarTheme(false, 'pages/grammar/index')
  refreshLevels()
  refreshLessons()
})
async function refreshLevels() {
  const version = ++levelsVersion
  try {
    const levelResult = await readingApi.grammarLevels()
    if (version !== levelsVersion) return
    grammarLevels.value = (levelResult.items || []).map(level => level.value)
    if (!filters.value.includes(selectedFilter.value)) { selectedFilter.value = '全部'; lessons.value = []; refreshLessons() }
  } catch (_) {}
}
function selectFilter(filter) {
  if (selectedFilter.value === filter) return
  selectedFilter.value = filter
  lessons.value = []
  loaded.value = false
  scrollTop.value = 1
  nextTick(() => { scrollTop.value = 0 })
  refreshLessons()
}
async function refreshLessons() {
  const version = ++requestVersion
  const level = selectedFilter.value === '全部' ? '' : selectedFilter.value
  loading.value = true
  loadError.value = ''
  failedRefresh.value = false
  try {
    const result = await readingApi.grammarLessons(null, level)
    if (version !== requestVersion) return
    lessons.value = result.items || []
    nextCursor.value = result.nextCursor || null
    loaded.value = true
  } catch (error) { if (version === requestVersion) { failedRefresh.value = true; loadError.value = error.message || '加载失败' } }
  finally { if (version === requestVersion) loading.value = false }
}
async function loadMore() {
  if (loading.value || loadError.value || !nextCursor.value) return
  const version = requestVersion
  const cursor = nextCursor.value
  const level = selectedFilter.value === '全部' ? '' : selectedFilter.value
  loading.value = true
  try {
    const result = await readingApi.grammarLessons(cursor, level)
    if (version !== requestVersion) return
    lessons.value = [...lessons.value, ...(result.items || [])]
    nextCursor.value = result.nextCursor || null
  } catch (error) { if (version === requestVersion) loadError.value = error.message || '加载失败' }
  finally { if (version === requestVersion) loading.value = false }
}
function retryLoad() { loadError.value = ''; if (failedRefresh.value || !nextCursor.value) refreshLessons(); else loadMore() }
function openGrammar(item) { uni.navigateTo({url:'/pages/grammar/detail?id=' + item.id}) }
function coverGlyph(title) { const first = [...String(title || '').trim()][0] || '文'; return /^[a-z]$/i.test(first) ? first.toUpperCase() : first }
</script>
<style scoped>
.grammar-state{min-height:300rpx;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:16rpx;color:#8795a8;font-size:25rpx}.grammar-more{padding:24rpx;text-align:center;color:#8795a8;font-size:23rpx}.grammar-retry{padding:10rpx;color:#3978ef}
</style>
