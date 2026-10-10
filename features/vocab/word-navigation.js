export function finishWordStudyStep() {
  const pages = getCurrentPages()
  let sourceIndex = -1
  for (let i = pages.length - 1; i >= 0; i--) {
    if (!['pages/vocab/detail','pages/vocab/spell'].includes((pages[i].route || '').replace(/^\//,''))) { sourceIndex = i; break }
  }
  if (sourceIndex < 0) { uni.reLaunch({url:'/pages/vocab/index'}); return }
  uni.navigateBack({delta:pages.length - 1 - sourceIndex,fail:() => uni.reLaunch({url:'/pages/vocab/index'})})
}
