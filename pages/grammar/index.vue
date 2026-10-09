<template>
  <StudyLayout title="语法学习" :show-back="false">
    <view class="page grammar-page">
      <view class="hero-home grammar-home-hero"><view class="eyebrow">GRAMMAR NOTES</view><text class="grammar-hero-title">理解规则，<br/>再把句子说清楚。</text><view class="hero-book grammar-book">文</view></view>
      <view class="filters grammar-filters"><text v-for="filter in ['全部','基础','时态','句型']" :key="filter" class="filter" :class="{on: selectedFilter === filter}" @tap="selectedFilter=filter">{{ filter }}</text></view>
      <view class="grammarlist"><view v-for="(item,index) in visibleGrammar" :key="item.id" class="gramrow" @tap="openGrammar(item)"><view class="gramicon">{{ ['时','让','时','句'][index % 4] }}</view><view class="gramrow-copy"><text class="gramrow-title">{{ item.title }}</text><text class="gramrow-sub">{{ item.level }}　·　讲解与练习</text></view><text class="arr">›</text></view></view>
    </view>
  </StudyLayout>
</template>
<script setup>
import { computed, ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import StudyLayout from '../../components/StudyLayout.vue'
import { readingApi } from '../../services/reading-api.js'

const selectedFilter = ref('全部')
const lessons = ref([])
const visibleGrammar = computed(() => lessons.value.filter(item => selectedFilter.value === '全部' || (selectedFilter.value === '基础' ? item.level?.includes('基础') : selectedFilter.value === '时态' ? item.title.includes('时') || item.title.includes('过去') : item.title.includes('从句'))))
onShow(async () => {
  try {
    const items = []
    let cursor = null
    do { const page = await readingApi.grammarLessons(cursor); items.push(...(page.items || [])); cursor = page.nextCursor || null } while (cursor)
    lessons.value = items
  } catch (error) { uni.showToast({title:error.message || '语法加载失败',icon:'none'}) }
})
function openGrammar(item) { uni.navigateTo({url:'/pages/grammar/detail?id=' + item.id}) }
</script>
