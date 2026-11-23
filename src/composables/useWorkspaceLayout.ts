import { onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'

/** 工作台布局：编辑台宽度占比 / 控制区宽度 / 移动端编辑台高度占比 / 两侧收起状态。
 *  独立于简历数据存放——布局是本机窗口偏好，不该跟着 JSON 备份走。 */
export interface WorkspaceLayout {
  editorPct: number
  railW: number
  editorVh: number
  editorCollapsed: boolean
  railCollapsed: boolean
}

export const LAYOUT_DEFAULTS: WorkspaceLayout = {
  editorPct: 40,
  railW: 348,
  editorVh: 74,
  editorCollapsed: false,
  railCollapsed: false
}

const KEY = 'resume-studio-layout-v1'
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

function load(): WorkspaceLayout {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return { ...LAYOUT_DEFAULTS }
    const p = JSON.parse(raw) as Partial<WorkspaceLayout>
    return {
      editorPct: clamp(Number(p.editorPct) || LAYOUT_DEFAULTS.editorPct, 22, 62),
      railW: clamp(Number(p.railW) || LAYOUT_DEFAULTS.railW, 264, 560),
      editorVh: clamp(Number(p.editorVh) || LAYOUT_DEFAULTS.editorVh, 32, 88),
      editorCollapsed: !!p.editorCollapsed,
      railCollapsed: !!p.railCollapsed
    }
  } catch {
    return { ...LAYOUT_DEFAULTS }
  }
}

/* 模块级单例：页眉「重置布局」与主区域共用同一份状态 */
const layout = reactive<WorkspaceLayout>(load())

export function resetWorkspaceLayout() {
  Object.assign(layout, LAYOUT_DEFAULTS)
}

export type DragKind = 'editor' | 'rail' | 'editorH'

export function useWorkspaceLayout() {
  const isDesktop = ref(true)
  const dragging = ref<DragKind | null>(null)
  let mql: MediaQueryList | null = null
  const onMedia = () => {
    if (mql) isDesktop.value = mql.matches
  }

  let move: ((e: PointerEvent) => void) | null = null
  let up: (() => void) | null = null

  function stopDrag() {
    if (move) window.removeEventListener('pointermove', move)
    if (up) {
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
    }
    move = null
    up = null
    dragging.value = null
    document.body.classList.remove('is-resizing', 'is-resizing-row')
  }

  function startDrag(e: PointerEvent, kind: DragKind, main: HTMLElement | null) {
    if (!main) return
    e.preventDefault()
    stopDrag()
    dragging.value = kind
    document.body.classList.add('is-resizing')
    if (kind === 'editorH') document.body.classList.add('is-resizing-row')
    const rect = main.getBoundingClientRect()
    move = (ev: PointerEvent) => {
      if (kind === 'editor') layout.editorPct = clamp(((ev.clientX - rect.left) / rect.width) * 100, 22, 62)
      else if (kind === 'rail') layout.railW = clamp(rect.right - ev.clientX, 264, 560)
      else layout.editorVh = clamp(((ev.clientY - rect.top) / window.innerHeight) * 100, 32, 88)
    }
    up = () => stopDrag()
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
  }

  /** 键盘微调：分隔条聚焦后按方向键也能改比例 */
  function nudge(kind: DragKind, dir: -1 | 1) {
    if (kind === 'editor') layout.editorPct = clamp(layout.editorPct + dir * 2, 22, 62)
    else if (kind === 'rail') layout.railW = clamp(layout.railW - dir * 16, 264, 560)
    else layout.editorVh = clamp(layout.editorVh + dir * 3, 32, 88)
  }

  function reset(kind: DragKind) {
    if (kind === 'editor') layout.editorPct = LAYOUT_DEFAULTS.editorPct
    else if (kind === 'rail') layout.railW = LAYOUT_DEFAULTS.railW
    else layout.editorVh = LAYOUT_DEFAULTS.editorVh
  }

  onMounted(() => {
    mql = window.matchMedia('(min-width: 1280px)')
    isDesktop.value = mql.matches
    mql.addEventListener('change', onMedia)
  })
  onBeforeUnmount(() => {
    mql?.removeEventListener('change', onMedia)
    stopDrag()
  })

  watch(
    layout,
    () => {
      try {
        localStorage.setItem(KEY, JSON.stringify(layout))
      } catch {
        /* 隐私模式等场景下写不进去也不影响使用 */
      }
    },
    { deep: true }
  )

  return { layout, isDesktop, dragging, startDrag, nudge, reset }
}