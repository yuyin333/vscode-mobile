import * as monaco from 'monaco-editor'

/**
 * 键盘遮挡处理。
 *
 * 这里有两个「真相来源」，混用会把工作区压扁 —— 真机实测（OPPO PDYM20 /
 * Android 12 / WebView 97）：
 *   - 键盘弹出前 innerHeight = 720
 *   - 键盘弹出后 innerHeight = 462（adjustResize 已经把 WebView 变矮了）
 *   - 原生又上报 imeHeight = 302px
 *   ⇒ workbench 高度被算成 462 - 302 = 160px，编辑区只剩 58px 高，
 *     符号栏（position:absolute; bottom:0）于是贴在那个 160px 容器的底部，
 *     看起来就是「符号栏跑到编辑区顶部」。
 *
 * 正确做法：用 visualViewport 一次算清真正被键盘盖住的高度
 *   遮挡 = layout 视口高 − visual 视口高 − visual 顶部偏移
 * - adjustResize 生效时 layout 视口本身已变矮，公式天然得 0（不再重复扣减）；
 * - 悬浮键盘 / 平板不 resize，layout 视口仍是全高，公式得到键盘高度（照常让位）。
 *
 * 原生下发的 devicePx 只当作「键盘高度变了」的时机信号，不再直接写进 CSS 变量。
 */

function revealCursorIfNeeded() {
  requestAnimationFrame(() => {
    for (const editor of monaco.editor.getEditors()) {
      if (!editor.hasTextFocus()) continue
      const position = editor.getPosition()
      if (position) editor.revealPositionInCenterIfOutsideViewport(position)
    }
  })
}

/** 按 visualViewport 重新计算并写入 --autox-ime-height（CSS px），返回计算值 */
export function syncImeHeight(): number {
  const vv = window.visualViewport
  const layoutH = document.documentElement.clientHeight || window.innerHeight
  const covered = vv ? Math.max(0, layoutH - vv.height - vv.offsetTop) : 0
  const px = Math.round(covered)
  document.documentElement.style.setProperty('--autox-ime-height', `${px}px`)
  if (px > 0) revealCursorIfNeeded()
  return px
}

/**
 * 原生调用入口（app.onImeHeight）。
 * 不直接用 devicePx：它和 adjustResize 叠加会重复扣减。
 * 键盘动画期间尺寸会变几次，这里多补两拍保证最终值正确。
 */
export function applyImeHeight(_devicePx: number) {
  syncImeHeight()
  requestAnimationFrame(syncImeHeight)
  setTimeout(syncImeHeight, 120)
}

// 不依赖原生回调时机：visualViewport 自己的 resize 更贴近真实键盘状态
if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', () => syncImeHeight())
  window.visualViewport.addEventListener('scroll', () => syncImeHeight())
}

// 真机排查：debug 包可用 CDP 调 __autoxIme() 查看当前计算值
;(window as any).__autoxIme = syncImeHeight
