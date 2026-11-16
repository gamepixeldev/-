<template>
  <StudyLayout title="精读" :show-back="false" :theme-class="shelf === 'mag' ? 'external-theme' : ''" @load-more="loadMore">
    <view class="page reading-page">
      <view class="tabs"><view class="design-tab" :class="{on:shelf === 'easy'}" @tap="shelf='easy'">轻松阅读</view><view class="design-tab" :class="{on:shelf === 'mag'}" @tap="shelf='mag'">外刊</view></view>
      <view v-if="shelf === 'easy'">
        <view class="filters"><text v-for="option in filterOptions" :key="option" class="filter" :class="{on:filter === option}" @tap="setFilter(option)">{{ option }}</text></view>
        <view v-if="loading && !apiArticles.length" class="reading-state reading-state-loading"><view class="reading-loader"><view></view><view></view><view></view></view><text>正在加载</text></view>
        <view v-else-if="loadError && !apiArticles.length" class="reading-state reading-state-message"><view class="reading-state-icon">!</view><text class="reading-state-title">文章暂时无法加载</text><text class="reading-state-action" @tap="reload">重新加载</text></view>
        <view v-else-if="!filteredArticles.length" class="reading-state reading-state-message"><view class="reading-state-icon reading-book-icon"><view></view><view></view></view><text class="reading-state-title">{{ filter === '全部' ? '暂时没有文章' : `暂无${filter}文章` }}</text><text v-if="filter !== '全部'" class="reading-state-action" @tap="setFilter('全部')">查看全部文章</text></view>
        <view v-else class="article-list"><view v-for="article in filteredArticles" :key="article.id" class="article" @tap="openArticle(article)"><view class="art" :class="readingVisual(article).theme"><image v-if="article.coverUrl" class="article-cover-image" :src="article.coverUrl" mode="aspectFill" /><text v-else>{{ readingVisual(article).icon }}</text></view><view class="article-info"><text class="design-article-title">{{ article.translation }}</text><text class="design-article-desc">{{ article.title }}</text><view class="tags"><text class="tag">{{ article.rightsTypeLabel || '精读文章' }}</text><text class="tag">{{ article.level }}</text><text class="tag">约 {{ article.minutes }} 分钟</text></view></view><text class="arr">›</text></view></view>
        <view v-if="loading && apiArticles.length" class="reading-more-loading"><view class="reading-loader"><view></view><view></view><view></view></view></view>
      </view>
      <view v-else class="shelf external-shelf">
        <view v-if="seriesLoading&&!apiSeries.length" class="reading-state reading-state-loading"><view class="reading-loader"><view></view><view></view><view></view></view><text>正在加载</text></view>
        <view v-else-if="seriesError&&!apiSeries.length" class="reading-state reading-state-message"><view class="reading-state-icon">!</view><text class="reading-state-title">外刊暂时无法加载</text><text class="reading-state-action" @tap="loadSeries(true)">重新加载</text></view>
        <view v-else-if="!apiSeries.length" class="reading-state reading-state-message"><view class="reading-state-icon reading-book-icon"><view></view><view></view></view><text class="reading-state-title">暂时没有外刊小说</text></view>
        <view v-for="(series,i) in apiSeries" :key="series.id" class="mag external-book" @tap="openSeries(series)">
          <view class="mag-cover" :class="series.theme"><image v-if="series.coverUrl" class="external-cover-image" :src="series.coverUrl" mode="aspectFill"/><template v-else><view class="cover-sun"></view><view class="cover-hill hill-back"></view><view class="cover-hill hill-front"></view><view class="cover-art">{{ series.icon }}</view><text class="cover-title">{{ series.title }}</text></template><text class="cover-label">{{ series.level || '外刊' }} · {{ series.chapterCount || 0 }} 章</text></view>
          <text class="mag-name">{{ series.translation || series.title }}</text><text class="mag-note">{{ series.description }}</text><text v-if="series.author" class="external-author">{{ series.author }}</text>
        </view>
        <view v-if="seriesLoading&&apiSeries.length" class="reading-more-loading"><view class="reading-loader"><view></view><view></view><view></view></view></view>
      </view>
    </view>
  </StudyLayout>
</template>
<script setup>
import { computed, ref, watch } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import StudyLayout from '../../components/StudyLayout.vue'
import { readingApi } from '../../services/reading-api.js'
import { readingVisual } from '../../features/reading/reading-visual.js'
import { setReadingTabBarTheme } from '../../utils/reading-tabbar-theme.js'

const shelf = ref('easy')
const filter = ref('全部')
const readingLevels = ref([])
const filterOptions = computed(() => ['全部', ...readingLevels.value])
const apiArticles = ref([])
const apiSeries = ref([])
const nextCursor = ref(null)
const seriesCursor = ref(null)
const loading = ref(false)
const seriesLoading = ref(false)
const loadError = ref('')
const seriesError = ref('')
const filteredArticles = computed(() => apiArticles.value)
let requestVersion = 0
let seriesVersion = 0
let levelsVersion = 0

async function refreshLevels() {
  const version = ++levelsVersion
  try {
    const result = await readingApi.levels()
    if (version !== levelsVersion) return
    readingLevels.value = (result.items || []).map(item => item.value)
  } catch (_) {}
}
function reload() { requestVersion++; apiArticles.value = []; nextCursor.value = null; loadError.value = ''; loading.value = false; loadMore(true) }
function setFilter(option) { if (filter.value === option) return; filter.value = option; reload() }
async function refreshArticles() {
  const version = ++requestVersion
  const level = filter.value === '全部' ? '' : filter.value
  const previousCount = apiArticles.value.length
  const items = []
  let cursor = null
  loading.value = true
  loadError.value = ''
  try {
    do {
      const result = await readingApi.articles(cursor, level)
      if (version !== requestVersion) return
      items.push(...(result.items || []))
      cursor = result.nextCursor || null
    } while (cursor && items.length < previousCount)
    apiArticles.value = items
    nextCursor.value = cursor
  } catch (error) { if (version === requestVersion) loadError.value = error.message }
  finally { if (version === requestVersion) loading.value = false }
}
async function refreshSeries() {
  const version = ++seriesVersion
  const previousCount = apiSeries.value.length
  const items = []
  let cursor = null
  seriesLoading.value = true
  seriesError.value = ''
  try {
    do {
      const result = await readingApi.series(cursor)
      if (version !== seriesVersion) return
      items.push(...(result.items || []))
      cursor = result.nextCursor || null
    } while (cursor && items.length < previousCount)
    const themes = ['theme-blue', 'theme-gold', 'theme-green', 'theme-purple']
    apiSeries.value = items.map((item,index) => ({...item,theme:themes[index % themes.length],icon:'✦'}))
    seriesCursor.value = cursor
  } catch (error) { if (version === seriesVersion) seriesError.value = error.message }
  finally { if (version === seriesVersion) seriesLoading.value = false }
}
async function loadSeries(reset = false) {
  if (seriesLoading.value) return
  const version = ++seriesVersion
  if (reset) { apiSeries.value = []; seriesCursor.value = null }
  if (!reset && !seriesCursor.value && apiSeries.value.length) return
  seriesLoading.value = true; seriesError.value = ''
  try { const result = await readingApi.series(seriesCursor.value); if (version !== seriesVersion) return; const themes=['theme-blue','theme-gold','theme-green','theme-purple']; apiSeries.value = [...apiSeries.value, ...(result.items || []).map((item,index)=>({...item,theme:themes[(apiSeries.value.length+index)%themes.length],icon:'✦'}))]; seriesCursor.value = result.nextCursor || null }
  catch (error) { if (version === seriesVersion) seriesError.value = error.message }
  finally { if (version === seriesVersion) seriesLoading.value = false }
}
async function loadMore(initial = false) {
  if (shelf.value === 'mag') { await loadSeries(initial); return }
  if (loading.value || (!initial && !nextCursor.value)) return
  const version = requestVersion
  loading.value = true
  loadError.value = ''
  try {
    const result = await readingApi.articles(nextCursor.value,filter.value === '全部' ? '' : filter.value)
    if (version !== requestVersion) return
    apiArticles.value = [...apiArticles.value, ...(result.items || [])]
    nextCursor.value = result.nextCursor || null
  } catch (error) { if (version === requestVersion) loadError.value = error.message }
  finally { if (version === requestVersion) loading.value = false }
}
function openArticle(article) { uni.navigateTo({url:'/pages/reading/article?id=' + encodeURIComponent(article.id)}) }
function openSeries(series) { uni.navigateTo({url:'/pages/reading/series?id=' + encodeURIComponent(series.id)}) }
watch(shelf, value => { setReadingTabBarTheme(value === 'mag', 'pages/reading/index'); if (value === 'mag') refreshSeries(); else refreshArticles() })
onShow(() => { setReadingTabBarTheme(shelf.value === 'mag', 'pages/reading/index'); refreshLevels(); if (shelf.value === 'mag') refreshSeries(); else refreshArticles() })
</script>

<style scoped>
.reading-state{min-height:300rpx;margin:34rpx 0 12rpx;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14rpx;color:#8795a8;font-size:23rpx}
.reading-state-message{min-height:380rpx}
.reading-state-icon{width:76rpx;height:76rpx;margin-bottom:5rpx;border-radius:50%;display:flex;align-items:center;justify-content:center;background:#eaf2ff;color:#7393bd;font-size:33rpx;font-weight:700}
.reading-book-icon{position:relative;gap:3rpx;background:#eaf2ff}
.reading-book-icon view{width:19rpx;height:29rpx;border:3rpx solid #7393bd;background:#f8fbff}
.reading-book-icon view:first-child{border-radius:5rpx 1rpx 1rpx 5rpx;transform:skewY(7deg)}
.reading-book-icon view:last-child{border-radius:1rpx 5rpx 5rpx 1rpx;transform:skewY(-7deg)}
.reading-state-title{color:#566981;font-size:26rpx;font-weight:600}
.reading-state-action{margin-top:5rpx;padding:11rpx 18rpx;color:#3978ef;font-size:23rpx}
.reading-loader{height:18rpx;display:flex;align-items:center;gap:9rpx}
.reading-loader view{width:10rpx;height:10rpx;border-radius:50%;background:#93acd0;animation:reading-pulse 1s ease-in-out infinite}
.reading-loader view:nth-child(2){animation-delay:.15s}.reading-loader view:nth-child(3){animation-delay:.3s}
.reading-more-loading{height:70rpx;display:flex;align-items:center;justify-content:center}
@keyframes reading-pulse{0%,60%,100%{opacity:.35;transform:scale(.8)}30%{opacity:1;transform:scale(1.15)}}
</style>
