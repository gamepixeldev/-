<template>
  <StudyLayout :title="initialProfile ? '完善资料' : '编辑资料'" :back-action="handleBack">
    <view class="page profile-page">
      <view class="profile-intro">
        <text class="profile-title">用喜欢的样子，继续阅读</text>
        <text class="profile-subtitle">选择头像和昵称，也可以稍后再设置。</text>
      </view>

      <view class="profile-card">
        <text class="profile-label">头像</text>
        <!-- #ifdef MP-WEIXIN -->
        <button class="avatar-picker" open-type="chooseAvatar" @chooseavatar="chooseAvatar">
          <image v-if="avatarPreview" :src="avatarPreview" mode="aspectFill" />
          <text v-else class="avatar-placeholder">+</text>
        </button>
        <!-- #endif -->
        <!-- #ifndef MP-WEIXIN -->
        <view class="avatar-picker" @tap="chooseImage">
          <image v-if="avatarPreview" :src="avatarPreview" mode="aspectFill" />
          <text v-else class="avatar-placeholder">+</text>
        </view>
        <!-- #endif -->
        <text class="profile-hint">点击选择头像</text>

        <form @submit="saveProfile">
          <text class="profile-label nickname-label">昵称</text>
          <input class="nickname-input" name="name" type="nickname" :value="nickname" maxlength="24" placeholder="输入昵称" @input="onNicknameInput" />
          <button class="primary-button profile-save" form-type="submit" :disabled="submitting">{{ submitting ? '保存中…' : '保存资料' }}</button>
        </form>
        <text v-if="error" class="profile-error">{{ error }}</text>
      </view>

      <text v-if="initialProfile" class="profile-skip" @tap="skipProfile">暂时跳过</text>
    </view>
  </StudyLayout>
</template>

<script setup>
import { computed, ref } from 'vue'
import StudyLayout from '../../components/StudyLayout.vue'
import { getCurrentUser, markProfileSkipped, needsProfile, updateNickname, uploadAvatar } from '../../services/auth.js'
import { resumePendingStudyAction } from '../../services/study-progress-api.js'

const currentUser = getCurrentUser()
const nickname = ref(needsProfile(currentUser) ? '' : currentUser.name)
const avatarPath = ref('')
const avatarPreview = computed(() => avatarPath.value || getCurrentUser()?.avatarUrl || '')
const initialProfile = needsProfile(currentUser)
const submitting = ref(false)
const error = ref('')

function chooseAvatar(event) { avatarPath.value = event?.detail?.avatarUrl || '' }
function chooseImage() {
  uni.chooseImage({ count: 1, success: (result) => { avatarPath.value = result.tempFilePaths?.[0] || '' } })
}
function onNicknameInput(event) { nickname.value = event?.detail?.value || '' }
function finish() {
  uni.navigateBack({
    success: resumePendingStudyAction,
    fail: () => uni.redirectTo({ url: '/pages/account/index', success: resumePendingStudyAction })
  })
}
async function handleBack() {
  if (submitting.value) return
  if (initialProfile) skipProfile()
  else finish()
}
function skipProfile() { if (submitting.value) return; markProfileSkipped(currentUser); finish() }

async function saveProfile(event) {
  if (submitting.value) return
  const name = String(event?.detail?.value?.name ?? nickname.value).trim()
  if (!name) { error.value = '请先填写昵称'; return }
  submitting.value = true
  error.value = ''
  try {
    if (avatarPath.value) await uploadAvatar(avatarPath.value)
    await updateNickname(name)
    finish()
  } catch (failure) { error.value = failure.message || '保存失败，请重试' }
  finally { submitting.value = false }
}
</script>

<style scoped>
.profile-page { padding: 40rpx 30rpx 70rpx; }
.profile-intro { display: flex; flex-direction: column; gap: 13rpx; margin-bottom: 30rpx; }
.profile-title { color: #2c456b; font-size: 37rpx; font-weight: 750; }
.profile-subtitle { color: #8493a9; font-size: 22rpx; line-height: 1.6; }
.profile-card { background: #fff; border-radius: 30rpx; padding: 36rpx 32rpx 42rpx; box-shadow: 0 6rpx 22rpx #263a5d0a; }
.profile-label { display: block; color: #3a4e6e; font-size: 25rpx; font-weight: 700; }
.avatar-picker { width: 138rpx; height: 138rpx; padding: 0; margin: 26rpx auto 0; border: 2rpx solid #c9daf1; border-radius: 50%; background: #edf4ff; display: flex; align-items: center; justify-content: center; overflow: hidden; }
.avatar-picker::after { border: 0; }
.avatar-picker image { width: 100%; height: 100%; }
.avatar-placeholder { color: #6b99d3; font-size: 64rpx; font-weight: 300; line-height: 1; }
.profile-hint { display: block; margin-top: 14rpx; text-align: center; color: #91a0b4; font-size: 20rpx; }
.nickname-label { margin: 43rpx 0 18rpx; }
.nickname-input { height: 88rpx; padding: 0 22rpx; background: #f4f7fc; border: 2rpx solid #e4eaf2; border-radius: 19rpx; color: #344866; font-size: 27rpx; }
.profile-save { margin-top: 50rpx; }
.profile-error { display: block; margin-top: 20rpx; color: #c85e58; font-size: 22rpx; text-align: center; }
.profile-skip { display: block; margin-top: 37rpx; text-align: center; color: #8191a7; font-size: 22rpx; padding: 14rpx; }
</style>
