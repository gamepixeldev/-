<template>
  <StudyLayout title="我的">
    <view class="page account-page">
      <view class="account-hero">
        <view class="account-avatar"><image v-if="user?.avatarUrl" :src="user.avatarUrl" mode="aspectFill" /><text v-else>{{ user ? '我' : '读' }}</text></view>
        <view class="account-identity"><text class="account-name">{{ user ? displayUserName(user) : '欢迎来到读句' }}</text><text class="account-subtitle">{{ user ? '今天也读一点英语' : '登录后开启你的学习空间' }}</text></view>
        <text class="account-hero-arrow" @tap="openLogin">{{ user ? '' : '›' }}</text>
      </view>

      <view v-if="!user" class="primary-button account-login-button" @tap="openLogin">微信登录</view>

      <view class="account-section-title">我的学习</view>
      <view class="account-menu">
        <view class="account-menu-row" @tap="go('/pages/recent/index')"><view class="account-menu-icon account-blue">▤</view><text>最近学习</text><text class="account-menu-meta">{{ recentCount ? recentCount + ' 条' : '' }}</text><text class="chevron">›</text></view>
        <view class="account-menu-row" @tap="go('/pages/vocab/list')"><view class="account-menu-icon account-gold">★</view><text>收藏单词</text><text class="account-menu-meta">{{ favoriteCount ? favoriteCount + ' 个' : '' }}</text><text class="chevron">›</text></view>
      </view>

      <view class="account-section-title">帮助与反馈</view>
      <view class="account-menu">
        <view class="account-menu-row" @tap="replayGuide"><view class="account-menu-icon account-blue">?</view><text>使用引导</text><text class="chevron">›</text></view>
        <view class="account-menu-row" @tap="go('/pages/feedback/index')"><view class="account-menu-icon account-green">✎</view><text>意见反馈</text><text class="chevron">›</text></view>
        <view class="account-menu-row" @tap="go('/pages/feedback/history')"><view class="account-menu-icon account-blue">▤</view><text>反馈记录</text><text v-if="feedbackUnreadCount" class="feedback-unread-badge">{{ feedbackUnreadCount > 99 ? '99+' : feedbackUnreadCount }}</text><text class="chevron">›</text></view>
      </view>

      <view class="account-section-title">账号</view>
      <view class="account-menu">
        <view v-if="user" class="account-menu-row" @tap="go('/pages/account/profile')"><view class="account-menu-icon account-blue">✎</view><text>编辑昵称和头像</text><text class="chevron">›</text></view>
        <view class="account-menu-row" @tap="user ? confirmLogout() : openLogin()"><view class="account-menu-icon account-green">{{ user ? '↪' : '☺' }}</view><text>{{ user ? '退出登录' : '登录账号' }}</text><text class="chevron">›</text></view>
      </view>
    </view>
  </StudyLayout>
</template>

<script setup>
import { ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import StudyLayout from '../../components/StudyLayout.vue'
import { displayUserName, getCurrentUser, logout, refreshCurrentUser } from '../../services/auth.js'
import { clearStudyProgress } from '../../services/study-progress-api.js'
import { currentStudyProgress, refreshStudyProgress, serverRecentItems } from '../../services/study-progress-api.js'
import { readingApi } from '../../services/reading-api.js'

const user = ref(getCurrentUser())
const recentCount = ref(0)
const favoriteCount = ref(0)
const feedbackUnreadCount = ref(0)
function replayGuide() { try { uni.setStorageSync('readEnglishGuideRequested', true); uni.switchTab({url:'/pages/index/index'}) } catch (_) { uni.showToast({title:'暂时无法打开引导',icon:'none'}) } }
onShow(() => {
  user.value = getCurrentUser()
  recentCount.value = serverRecentItems().length
  favoriteCount.value = currentStudyProgress()?.favoriteWordIds?.length || 0
  readingApi.feedbackHistory(1, false).then(result => { feedbackUnreadCount.value = Number(result.unreadCount || 0) }).catch(() => {})
  if (user.value) {
    refreshCurrentUser().then((current) => { user.value = current }).catch(() => {})
    refreshStudyProgress().then(data => { recentCount.value = data?.recent?.length || 0; favoriteCount.value = data?.favoriteWordIds?.length || 0 }).catch(() => {})
  }
})
function go(url) { uni.navigateTo({ url }) }
function openLogin() { if (!user.value) go('/pages/account/login') }
function confirmLogout() {
  uni.showModal({ title: '退出登录', content: '确定退出当前账号吗？', success(result) {
    if (result.confirm) logout().finally(() => { clearStudyProgress(); user.value = null })
  } })
}
</script>

<style scoped>
.account-login-button {
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>
