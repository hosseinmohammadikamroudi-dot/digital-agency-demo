;(function () {
  try {
    var isDark = window.localStorage.getItem('agency-theme') === 'dark'
    document.documentElement.dataset.theme = isDark ? 'dark' : 'light'
    var meta = document.querySelector('meta[name="theme-color"]')
    if (meta) meta.setAttribute('content', isDark ? '#0c1728' : '#17365f')
  } catch (error) {
    document.documentElement.dataset.theme = 'light'
  }
})()
