<template>
  <StudyLayout title="登录" :back-action="leaveLogin">
    <view class="page login-page">
      <view class="login-visual"><view class="login-book"><text>读</text><text class="login-book-small">READ</text></view><view class="login-visual-glow"></view></view>
      <text class="login-title">让每一次阅读都有迹可循</text>
      <text class="login-description">登录你的读句账号，继续学习。</text>
      <button class="primary-button login-submit" :disabled="submitting" @tap="startLogin">{{ submitting ? '登录中…' : '微信一键登录' }}</button>
      <text v-if="error" class="login-error">{{ error }}</text>
      <text class="login-guest" @tap="continueAsGuest">暂不登录，继续学习</text>
    </view>
  </StudyLayout>
</template>

<script setup>
import { ref } from 'vue'
import StudyLayout from '../../components/StudyLayout.vue'
import { loginWithWechat, shouldPromptForProfile } from '../../services/auth.js'
import { cancelPendingStudyAction, refreshStudyProgress, resumePendingStudyAction } from '../../services/study-progress-api.js'

const submitting = ref(false)
const error = ref('')
async function startLogin() {
  if (submitting.value) return
  submitting.value = true
  error.value = ''
  try {
    const user = await loginWithWechat()
    await refreshStudyProgress().catch(() => {})
    if (shouldPromptForProfile(user)) {
      uni.redirectTo({ url: '/pages/account/profile' })
    } else {
      uni.navigateBack({
        success: resumePendingStudyAction,
        fail: () => uni.redirectTo({ url: '/pages/account/index', success: resumePendingStudyAction })
      })
    }
  } catch (failure) { error.value = failure.message || '登录失败，请稍后再试' }
  finally { submitting.value = false }
}
function leaveLogin() { cancelPendingStudyAction(); uni.navigateBack({ fail: () => uni.switchTab({ url: '/pages/index/index' }) }) }
function continueAsGuest() { leaveLogin() }
</script>
