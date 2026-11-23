<template>
  <StudyLayout title="去学英语鸭" :show-back="false" :scroll-into-view="guideAnchor">
    <template #leading><view class="home-account-entry" aria-label="我的" @tap="go('/pages/account/index')"><image v-if="currentUser?.avatarUrl" :src="currentUser.avatarUrl" class="home-account-avatar" mode="aspectFill" /><view v-else class="home-account-guest"><view class="guest-head"></view><view class="guest-shoulders"></view></view><view v-if="feedbackUnreadCount" class="home-feedback-badge"></view></view></template>
    <view class="page home-page"><view class="hero"><view class="hero-copy"><text class="eyebrow">语法 · 精读 · 词汇 · 句子训练</text><text class="hero-title">理解规则，学以致用</text><text class="hero-sub">循序深入，也可单项学习。</text></view><view class="book-art"><text>读</text><text class="book-mark">READ</text></view><view class="hero-orb"></view></view>
      <view id="guide-modules" class="section-head"><text class="section-title">学习模块</text></view><view class="module-grid"><view class="module-card module-green" @tap="go('/pages/grammar/index')"><text class="module-icon">文</text><text class="module-name">语法学习</text><text class="module-desc">语法讲解 · 练习</text><text class="module-arrow">›</text></view><view class="module-card module-blue" @tap="go('/pages/reading/index')"><text class="module-icon">▤</text><text class="module-name">精读</text><text class="module-desc">文章阅读 · 重点词 · 阅读理解</text><text class="module-arrow">›</text></view><view class="module-card module-gold" @tap="go('/pages/vocab/index')"><text class="module-icon">Aa</text><text class="module-name">单词学习</text><text class="module-desc">释义 · 例句 · 拼写</text><text class="module-arrow">›</text></view><view class="module-card module-purple" @tap="go('/pages/puzzle/index')"><text class="module-icon">拼</text><text class="module-name">拼句</text><text class="module-desc">根据中文排列英文单词</text><text class="module-arrow">›</text></view></view>
      <view class="section-head"><text class="section-title">今天读点什么</text><text class="inline-link" @tap="go('/pages/reading/index')">全部文章　›</text></view><view v-if="featuredArticle" class="card recent-card" @tap="go('/pages/reading/article?id=' + encodeURIComponent(featuredArticle.id))"><view class="art-thumb art-blue"><image v-if="featuredArticle.coverUrl" class="article-cover-image" :src="featuredArticle.coverUrl" mode="aspectFill" /><text v-else>{{ readingVisual(featuredArticle).icon }}</text></view><view class="recent-copy"><text class="card-title">{{ featuredArticle.title }}</text><text class="card-sub">{{ featuredArticle.translation }} · {{ featuredArticle.rightsTypeLabel || '精读文章' }}</text><view class="tag-row"><text class="tag">{{ featuredArticle.level }}</text><text class="tag">约 {{ featuredArticle.minutes }} 分钟</text></view></view><text class="chevron">›</text></view><view v-else class="card recent-card" @tap="go('/pages/reading/index')"><text class="card-sub">去精读看看　›</text></view>
      <view class="section-head"><text class="section-title">最近学习</text><text class="inline-link" @tap="go('/pages/recent/index')">查看全部　›</text></view><view v-if="homeRecentItems.length" v-for="item in homeRecentItems.slice(0,3)" :key="item.key" class="card recent-line" @tap="openRecentItem(item)"><view v-if="hasCoverCard(item)" class="recent-cover" :class="'recent-cover-'+item.type"><image v-if="item.coverUrl" :src="item.coverUrl" mode="aspectFill" /><text v-else>{{ coverGlyph(item) }}</text></view><view v-else class="mini-icon" :class="recentTone(item.type)">{{ recentIcon(item.type) }}</view><view class="recent-copy"><text class="card-title">{{ item.title }}</text><text class="card-sub">{{ item.subtitle }}</text></view><text class="chevron">›</text></view><view v-else class="card recent-empty"><text class="card-title">暂无学习记录</text></view>
    </view>
    <template #overlay><WelcomeGuide ref="welcomeGuide" @close="finishGuide" @step-change="locateGuideTarget" /></template>
  </StudyLayout>
</template>
<script setup>
import { computed, getCurrentInstance, nextTick, onUnmounted, ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import StudyLayout from '../../components/StudyLayout.vue'
import { refreshStudyProgress, serverRecentItems } from '../../services/study-progress-api.js'
import { openRecentItem, recentIcon, recentTone } from '../../features/recent/recent-navigation.js'
import { readingApi } from '../../services/reading-api.js'
import { readingVisual } from '../../features/reading/reading-visual.js'
import { getCurrentUser } from '../../services/auth.js'
import { setReadingTabBarTheme } from '../../utils/reading-tabbar-theme.js'
import WelcomeGuide from '../../components/WelcomeGuide.vue'

const recentItems = ref(serverRecentItems())
const featuredArticle = ref(null)
const currentUser = ref(getCurrentUser())
const welcomeGuide = ref(null)
const guideAnchor = ref('')
const pageInstance = getCurrentInstance()
let guideQueryVersion = 0
function locateGuideTarget(step) {
  const version = ++guideQueryVersion
  const selector = ['.module-green', '.module-blue', '.module-gold', '.module-purple'][step]
  const queryTarget = (attempt = 0) => {
    if (version !== guideQueryVersion) return
    try {
      const size = uni.getWindowInfo ? uni.getWindowInfo() : { windowWidth: 375, windowHeight: 667 }
      uni.createSelectorQuery().in(pageInstance.proxy).select(selector).boundingClientRect(rect => {
        if (version !== guideQueryVersion) return
        if ((!rect || rect.bottom <= 0 || rect.top >= size.windowHeight) && attempt < 3) {
          setTimeout(() => queryTarget(attempt + 1), 120)
          return
        }
        welcomeGuide.value?.setTarget(rect, size)
      }).exec()
    } catch (_) { welcomeGuide.value?.setTarget(null, null) }
  }
  setTimeout(() => queryTarget(), 180)
}
function finishGuide() { guideQueryVersion++; guideAnchor.value = ''; try { uni.setStorageSync('readEnglishGuideSeen', true) } catch (_) {} }
function showGuideIfNeeded() {
  try {
    const requested = uni.getStorageSync('readEnglishGuideRequested')
    if (requested) uni.removeStorageSync('readEnglishGuideRequested')
    if (requested || (!uni.getStorageSync('readEnglishGuideSeen') && !getCurrentUser())) { guideAnchor.value = 'guide-modules'; nextTick(() => welcomeGuide.value?.open()) }
  } catch (_) {}
}
const feedbackUnreadCount = ref(0)
const homeRecentItems = computed(() => recentItems.value)
function hasCoverCard(item) { return ['apiArticle','externalArticle','apiGrammar','apiPuzzle'].includes(item.type) }
function coverGlyph(item) { const first = [...String(item.title || '').trim()][0] || '学'; return /^[a-z]$/i.test(first) ? first.toUpperCase() : first }
function syncFeedbackUnreadCount(count) { feedbackUnreadCount.value = Number(count) || 0 }
onShow(() => { setReadingTabBarTheme(false, 'pages/index/index'); showGuideIfNeeded(); const nextUser = getCurrentUser(); if (JSON.stringify(currentUser.value) !== JSON.stringify(nextUser)) currentUser.value = nextUser; recentItems.value = serverRecentItems(); readingApi.feedbackHistory(1, false).then(result => syncFeedbackUnreadCount(result.unreadCount)).catch(() => {}); if (currentUser.value) refreshStudyProgress().then(data => { recentItems.value = serverRecentItems(data) }).catch(() => {}); readingApi.articles().then(result => { featuredArticle.value = result.items?.[0] || null }).catch(() => { featuredArticle.value = null }) })
uni.$on('readEnglishFeedbackUpdate', syncFeedbackUnreadCount)
onUnmounted(() => uni.$off('readEnglishFeedbackUpdate', syncFeedbackUnreadCount))
const tabPaths = new Set(['/pages/reading/index','/pages/grammar/index','/pages/vocab/index','/pages/puzzle/index'])
function go(url) { if (tabPaths.has(url)) uni.switchTab({url}); else uni.navigateTo({url}) }
</script>
<style scoped>
.home-account-entry { width: 70rpx; height: 70rpx; position: relative; overflow: visible; }
.home-account-avatar { width: 100%; height: 100%; border: 2rpx solid #dbe6f5; border-radius: 50%; background: #edf4ff; }
.home-feedback-badge { position:absolute; top:0; right:0; z-index:3; width:18rpx; height:18rpx; border:3rpx solid #f8faff; border-radius:50%; background:#e65d5d; }
.home-account-guest { width: 100%; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3rpx; }
.guest-head { width: 17rpx; height: 17rpx; border-radius: 50%; background: #3978ef; }
.guest-shoulders { width: 35rpx; height: 16rpx; border-radius: 18rpx 18rpx 8rpx 8rpx; background: #3978ef; }
.home-page .module-card.module-gold{border:0;background:linear-gradient(145deg,#fffaf0 0%,#f4e7ca 100%);box-shadow:none}
.home-page .module-card.module-gold .module-icon,.home-page .module-card.module-gold .module-name{color:#663b24}
.home-page .module-card.module-gold .module-desc{color:#927963}
.home-page .module-card.module-gold .module-arrow{color:#a2875d}
</style>
