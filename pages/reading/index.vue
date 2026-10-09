<template>
  <StudyLayout title="精读" :show-back="false" :theme-class="shelf === 'mag' ? 'external-theme' : ''" @load-more="loadMore">
    <view class="page reading-page">
      <view class="tabs"><view class="design-tab" :class="{on:shelf === 'easy'}" @tap="shelf='easy'">轻松阅读</view><view class="design-tab" :class="{on:shelf === 'mag'}" @tap="shelf='mag'">外刊</view></view>
      <view v-if="shelf === 'easy'">
        <view class="filters"><text v-for="option in filterOptions" :key="option" class="filter" :class="{on:filter === option}" @tap="setFilter(option)">{{ option }}</text></view>
        <view v-if="loading && !apiArticles.length" class="card word-empty"><text class="card-title">正在加载文章…</text></view>
        <view v-else-if="loadError && !apiArticles.length" class="card word-empty"><text class="card-title">文章加载失败</text><text class="card-sub">{{ loadError }}</text><text class="inline-link" @tap="reload">重试　›</text></view>
        <view v-else-if="!filteredArticles.length" class="card word-empty"><text class="card-title">暂无文章</text></view>
        <view v-else class="article-list"><view v-for="article in filteredArticles" :key="article.id" class="article" @tap="openArticle(article)"><view class="art" :class="readingVisual(article).theme"><image v-if="article.coverUrl" class="article-cover-image" :src="article.coverUrl" mode="aspectFill" /><text v-else>{{ readingVisual(article).icon }}</text></view><view class="article-info"><text class="design-article-title">{{ article.translation }}</text><text class="design-article-desc">{{ article.title }}</text><view class="tags"><text class="tag">{{ article.rightsTypeLabel || '精读文章' }}</text><text class="tag">{{ article.level }}</text><text class="tag">约 {{ article.minutes }} 分钟</text></view></view><text class="arr">›</text></view></view>
        <view v-if="loading && apiArticles.length" class="card word-empty"><text class="card-sub">正在加载更多…</text></view>
      </view>
      <view v-else class="shelf external-shelf"><view class="external-intro"><text class="eyebrow">READING COLLECTION</text><text class="external-heading">外刊小说</text></view><view v-if="seriesLoading&&!apiSeries.length" class="card word-empty"><text class="card-title">正在加载外刊…</text></view><view v-else-if="seriesError&&!apiSeries.length" class="card word-empty"><text class="card-title">外刊加载失败</text><text class="card-sub">{{seriesError}}</text><text class="inline-link" @tap="loadSeries(true)">重试　›</text></view><view v-else-if="!apiSeries.length" class="card word-empty"><text class="card-title">暂无外刊小说</text></view><view v-for="(series,i) in apiSeries" :key="series.id" class="mag external-book" @tap="openSeries(series)"><view class="mag-cover" :class="series.theme"><image v-if="series.coverUrl" class="external-cover-image" :src="series.coverUrl" mode="aspectFill"/><template v-else><view class="cover-sun"></view><view class="cover-hill hill-back"></view><view class="cover-hill hill-front"></view><view class="cover-art">{{ series.icon }}</view><text class="cover-kicker">READING COLLECTION</text><text class="cover-title">{{ series.title }}</text></template><text class="cover-label">{{ series.level || '外刊' }} · {{ series.chapterCount || 0 }} 章</text></view><text class="mag-name">{{ series.translation || series.title }}</text><text class="mag-note">{{ series.description }}</text><text class="external-author">{{ series.author || '' }}</text></view><view v-if="seriesLoading&&apiSeries.length" class="card word-empty"><text class="card-sub">正在加载更多…</text></view></view>
    </view>
  </StudyLayout>
</template>
<script setup>
import { computed, ref, watch } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import StudyLayout from '../../components/StudyLayout.vue'
import { readingApi } from '../../services/reading-api.js'
import { readingVisual } from '../../features/reading/reading-visual.js'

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

onLoad(async () => {
  try {
    const result = await readingApi.levels()
    readingLevels.value = (result.items || []).map(item => item.value)
  } catch (error) {
    loadError.value = error.message
  }
  reload()
})
function reload() { requestVersion++; apiArticles.value = []; nextCursor.value = null; loadError.value = ''; loading.value = false; loadMore(true) }
function setFilter(option) { if (filter.value === option) return; filter.value = option; reload() }
async function loadSeries(reset = false) {
  if (seriesLoading.value) return
  if (reset) { apiSeries.value = []; seriesCursor.value = null }
  if (!reset && !seriesCursor.value && apiSeries.value.length) return
  seriesLoading.value = true; seriesError.value = ''
  try { const result = await readingApi.series(seriesCursor.value); const themes=['theme-blue','theme-gold','theme-green','theme-purple']; apiSeries.value = [...apiSeries.value, ...(result.items || []).map((item,index)=>({...item,theme:themes[(apiSeries.value.length+index)%themes.length],icon:'✦'}))]; seriesCursor.value = result.nextCursor || null }
  catch (error) { seriesError.value = error.message }
  finally { seriesLoading.value = false }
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
watch(shelf, value => { if (value === 'mag' && apiSeries.value.length === 0) loadSeries() })
</script>
