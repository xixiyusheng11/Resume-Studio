import { ref } from 'vue'

export interface ExportRequest {
  kind: string
  title: string
  filename: string
  notes: string[]
  run: () => Promise<unknown> | unknown
}

export const pendingExport = ref<ExportRequest | null>(null)

/** 所有导出入口统一先经过确认对话框，用户点「确认导出」后才真正生成文件 */
export function requestExport(req: ExportRequest): void {
  pendingExport.value = req
}