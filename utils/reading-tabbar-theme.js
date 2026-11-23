const tabIcons = ['home', 'grammar', 'reading', 'vocab', 'puzzle']

export function setReadingTabBarTheme(warm, pageRoute) {
  const pages = getCurrentPages()
  if (pages[pages.length - 1]?.route !== pageRoute) return

  const paper = warm === 'paper'
  const backgroundColor = paper ? '#F8F3E8' : warm ? '#FBF1DF' : '#F4F7FC'
  tabIcons.forEach((name, index) => {
    uni.setTabBarItem({
      index,
      selectedIconPath: '/static/tabbar/' + name + '-active' + (warm === true || (paper && name === 'vocab') ? '-warm' : '') + '.png'
    })
  })
  uni.setTabBarStyle({
    backgroundColor,
    color: paper ? '#927962' : warm ? '#A68E7E' : '#8C98A9',
    selectedColor: paper ? '#76502F' : warm ? '#8A4A2D' : '#3978EF',
    borderStyle: 'black'
  })
  uni.setBackgroundColor({ backgroundColor, backgroundColorBottom: backgroundColor })
}
