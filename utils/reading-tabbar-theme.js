const tabIcons = ['home', 'grammar', 'reading', 'vocab', 'puzzle']

export function setReadingTabBarTheme(warm, pageRoute) {
  const pages = getCurrentPages()
  if (pages[pages.length - 1]?.route !== pageRoute) return

  const backgroundColor = warm ? '#FBF1DF' : '#F4F7FC'
  tabIcons.forEach((name, index) => {
    uni.setTabBarItem({
      index,
      selectedIconPath: '/static/tabbar/' + name + '-active' + (warm ? '-warm' : '') + '.png'
    })
  })
  uni.setTabBarStyle({
    backgroundColor,
    color: warm ? '#A68E7E' : '#8C98A9',
    selectedColor: warm ? '#8A4A2D' : '#3978EF',
    borderStyle: 'black'
  })
  uni.setBackgroundColor({ backgroundColor, backgroundColorBottom: backgroundColor })
}
