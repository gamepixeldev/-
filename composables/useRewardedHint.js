import { onUnmounted, ref } from 'vue'
import { readingApi } from '../services/reading-api.js'

export function useRewardedHint() {
  let ad = null
  let pending = null
  let busy = false
  let active = true
  let configPromise = null
  let cachedConfig = null
  let answerTimer
  const answerModal = ref({visible:false,title:'',answer:''})

  function closeAnswer() {
    clearInterval(answerTimer)
    answerTimer = null
    answerModal.value = {...answerModal.value,visible:false}
  }

  function prepare() {
    if (cachedConfig) return Promise.resolve(cachedConfig)
    if (!configPromise) {
      configPromise = readingApi.rewardedHintConfig().then(config => {
        cachedConfig = config
        return config
      }).catch(error => {
        configPromise = null
        throw error
      })
    }
    return configPromise
  }

  function reveal(hint, config) {
    if (!active || !hint || !hint.isCurrent()) return
    const answerSeconds = Math.max(1, Number(config.answerSeconds) || 3)
    answerModal.value = {visible:true,title:hint.title,answer:String(hint.answer || ''),secondsRemaining:answerSeconds}
    clearInterval(answerTimer)
    answerTimer = setInterval(() => {
      const secondsRemaining = Number(answerModal.value.secondsRemaining) - 1
      if (secondsRemaining <= 0) {
        closeAnswer()
        return
      }
      answerModal.value = {...answerModal.value,secondsRemaining}
    }, 1000)
  }

  async function finish(result) {
    const hint = pending
    pending = null
    if (!active || !hint || !hint.isCurrent()) return
    if (!result?.isEnded) {
      busy = false
      uni.showToast({title:'未完整观看广告，提示未解锁',icon:'none'})
      return
    }
    reveal(hint, hint.config)
    busy = false
  }
  function fail() {
    if (!pending) return
    pending = null
    busy = false
    if (active) uni.showModal({title:'广告暂不可用',content:'广告加载失败，请稍后再试。答案尚未解锁。',showCancel:false,confirmText:'知道了'})
  }
  function show(hint) {
    if (!hint.config.adUnitId) { busy = false; uni.showModal({title:'广告暂不可用',content:'激励视频广告位尚未配置，暂时无法解锁提示。',showCancel:false,confirmText:'知道了'}); return }
    if (typeof uni.createRewardedVideoAd !== 'function') { busy = false; uni.showModal({title:'当前环境不支持',content:'激励视频需要在已配置广告位的微信小程序中观看，当前预览环境无法解锁提示。',showCancel:false,confirmText:'知道了'}); return }
    pending = hint
    try {
      if (!ad) {
        ad = uni.createRewardedVideoAd({adUnitId:hint.config.adUnitId})
        ad.onClose(finish)
        ad.onError(fail)
      }
      Promise.resolve(ad.show()).catch(async () => { try { await ad.load(); await ad.show() } catch (_) { fail() } })
    } catch (_) { fail() }
  }
  async function request({kind,answer,isCurrent}) {
    if (busy || !answer) return
    busy = true
    const title = kind === 'spell' ? '正确拼写' : '正确语序'
    try {
      const config = await prepare()
      if (!active || !isCurrent()) { busy = false; return }
      const hint = {title,answer,isCurrent,config:{...config,answerSeconds:Math.max(1,Number(config.answerSeconds)||3)}}
      if (!config.enabled) {
        reveal(hint, hint.config)
        busy = false
        return
      }
      uni.showModal({title:'观看广告获取提示',content:'完整观看激励视频后即可查看' + title + '。是否观看？',confirmText:'观看广告',cancelText:'暂不观看',success:result => { if (!result.confirm) { busy = false; return } show(hint) },fail:() => { busy = false }})
    } catch (error) {
      busy = false
      if (active) uni.showToast({title:error.message || '提示暂不可用，请稍后重试',icon:'none'})
    }
  }
  onUnmounted(() => { active = false; pending = null; clearInterval(answerTimer) })
  return { request, prepare, answerModal, closeAnswer }
}
