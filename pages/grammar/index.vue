<template>
  <StudyLayout title="语法学习" :show-back="false">
    <view class="page grammar-page">
      <view class="hero-home grammar-home-hero"><view class="eyebrow">GRAMMAR NOTES</view><text class="grammar-hero-title">理解规则，<br/>再把句子说清楚。</text><view class="hero-book grammar-book">文</view></view>
      <view class="filters grammar-filters"><text v-for="filter in filters" :key="filter" class="filter" :class="{on: selectedFilter === filter}" @tap="selectedFilter=filter">{{ filter }}</text></view>
      <view class="grammarlist"><view v-for="item in visibleGrammar" :key="item.id" class="gramrow" @tap="openGrammar(item)"><view class="gram-cover"><image v-if="item.coverUrl" class="gram-cover-image" :src="item.coverUrl" mode="aspectFill" /><view v-if="item.coverUrl" class="gram-cover-tint"></view><text v-else>{{ coverGlyph(item.title) }}</text></view><view class="gramrow-copy"><text class="gramrow-title">{{ item.title }}</text><text class="gramrow-sub">{{ item.level }}　·　讲解与练习</text></view><text class="arr">›</text></view></view>
    </view>
  </StudyLayout>
</template>
<script setup>
import { computed, ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import StudyLayout from '../../components/StudyLayout.vue'
import { readingApi } from '../../services/reading-api.js'
import { setReadingTabBarTheme } from '../../utils/reading-tabbar-theme.js'

const selectedFilter = ref('全部')
const grammarLevels = ref([])
const filters = computed(() => ['全部', ...grammarLevels.value])
const lessons = ref([])
const visibleGrammar = computed(() => lessons.value.filter(item => selectedFilter.value === '全部' || item.level === selectedFilter.value))
onShow(async () => {
  setReadingTabBarTheme(false, 'pages/grammar/index')
  try {
    const levelResult = await readingApi.grammarLevels().catch(() => ({items:[]}))
    grammarLevels.value = (levelResult.items || []).map(level => level.value)
    if (!filters.value.includes(selectedFilter.value)) selectedFilter.value = '全部'
    const items = []
    let cursor = null
    do { const page = await readingApi.grammarLessons(cursor); items.push(...(page.items || [])); cursor = page.nextCursor || null } while (cursor)
    lessons.value = items
  } catch (error) { uni.showToast({title:error.message || '语法加载失败',icon:'none'}) }
})
function openGrammar(item) { uni.navigateTo({url:'/pages/grammar/detail?id=' + item.id}) }
function coverGlyph(title) { const first = [...String(title || '').trim()][0] || '文'; return /^[a-z]$/i.test(first) ? first.toUpperCase() : first }
</script>
