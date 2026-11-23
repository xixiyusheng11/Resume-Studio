<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import BulletsEditor from './BulletsEditor.vue'
import { useResumeStore } from '@/stores/resume'
import { SECTION_TITLES } from '@/lib/documentModel'
import { BUILTIN_SECTIONS, type SectionKey } from '@/types/resume'

const store = useResumeStore()

const KIND_OPTIONS = [
  { value: 'entry', label: '条目式：标题 + 时间 + 描述' },
  { value: 'list', label: '清单式：逐条要点' }
]

const QUICK_SECTIONS = ['证书与资质', '论文发表', '专利成果', '作品集', '语言能力', '志愿服务', '培训经历', '开源贡献']

const newTitle = ref('')
const newKind = ref<'entry' | 'list'>('entry')

function addSection(title?: string) {
  const value = (title ?? newTitle.value).trim()
  if (!value) {
    ElMessage.warning('先给模块起个名字')
    return
  }
  store.addCustomSection(value, newKind.value)
  newTitle.value = ''
  ElMessage.success(`已添加「${value}」，在下面填写内容`)
}

async function removeSection(id: string, title: string) {
  await ElMessageBox.confirm(`删除模块「${title}」及其全部内容？删除后可以在底部撤销条恢复。`, '删除模块', {
    type: 'warning',
    confirmButtonText: '删除',
    cancelButtonText: '取消'
  })
  store.removeCustomSection(id)
  ElMessage.success('已删除，可撤销')
}

function sectionCount(key: string): number {
  switch (key) {
    case 'summary':
      return store.data.summary.trim() ? 1 : 0
    case 'skills':
      return store.data.skillLines.length + store.data.techs.length
    case 'experience':
      return store.data.experiences.length
    case 'projects':
      return store.data.projects.length
    case 'education':
      return store.data.educations.length
    case 'awards':
      return store.data.awards.length
    default:
      return store.data.customSections.find((s) => s.id === key)?.items.length ?? 0
  }
}
</script>

<template>
  <div class="space-y-5">
    <el-alert type="info" :closable="false" show-icon>
      <template #title>模块决定简历里出现什么、按什么顺序出现</template>
      <div class="hint">
        改名、隐藏、拖动排序都在这里；配色、字体、版式等外观调整在右侧「个性化控制区」，两边互不影响。
      </div>
    </el-alert>

    <div>
      <div class="card-title mb-2">内置模块</div>
      <div class="space-y-1.5">
        <div
          v-for="(key, i) in store.data.meta.sectionOrder.filter((k) => !k.startsWith('custom:'))"
          :key="key"
          class="flex flex-wrap items-center gap-2 rounded-lg border border-paper-2 bg-paper-0 px-2.5 py-2"
        >
          <el-switch
            :model-value="!store.data.meta.hidden.includes(key)"
            size="small"
            @update:model-value="(v: unknown) => store.toggleSectionHidden(key, !Boolean(v))"
          />
          <el-input
            :model-value="store.data.meta.titles[key] ?? ''"
            size="small"
            class="!w-40"
            :placeholder="SECTION_TITLES[key as SectionKey]"
            @update:model-value="(v: string) => store.renameSection(key, v)"
          />
          <span class="hint">{{ sectionCount(key) }} 条内容</span>
          <div class="ml-auto flex items-center">
            <el-button text size="small" :disabled="i === 0" title="上移" @click="store.moveSection(store.data.meta.sectionOrder.indexOf(key), -1)">
              <el-icon><Top /></el-icon>
            </el-button>
            <el-button
              text
              size="small"
              :disabled="i === store.data.meta.sectionOrder.filter((k) => !k.startsWith('custom:')).length - 1"
              title="下移"
              @click="store.moveSection(store.data.meta.sectionOrder.indexOf(key), 1)"
            >
              <el-icon><Bottom /></el-icon>
            </el-button>
          </div>
        </div>
      </div>
      <p class="hint mt-2">
        关闭开关只是不显示，内容仍然保留。技术岗常见顺序：技能 → 项目 → 经历 → 教育；学历亮眼可把教育前移。
      </p>
    </div>

    <el-divider />

    <div>
      <div class="card-title mb-2">自定义模块（{{ store.data.customSections.length }}）</div>

      <div v-if="!store.data.customSections.length" class="hint mb-3">
        还没有自定义模块。论文、专利、证书、作品集、语言能力这些内容，不同岗位差别很大，可以自己加一个模块来放。
      </div>

      <div
        v-for="section in store.data.customSections"
        :key="section.id"
        class="mb-3 rounded-xl border border-paper-2 bg-paper-0 p-3 shadow-panel"
      >
        <div class="mb-2 flex flex-wrap items-center gap-2">
          <el-input
            :model-value="section.title"
            size="small"
            class="!w-44"
            placeholder="模块名称"
            @update:model-value="(v: string) => store.updateCustomSection(section.id, { title: v })"
          />
          <el-select
            :model-value="section.kind"
            :options="KIND_OPTIONS"
            size="small"
            class="!w-56"
            @update:model-value="(v: unknown) => store.updateCustomSection(section.id, { kind: v as 'entry' | 'list' })"
          />
          <el-switch
            :model-value="!store.data.meta.hidden.includes(section.id)"
            size="small"
            inline-prompt
            active-text="显示"
            inactive-text="隐藏"
            @update:model-value="(v: unknown) => store.toggleSectionHidden(section.id, !Boolean(v))"
          />
          <el-button size="small" text type="danger" class="!ml-auto" @click="removeSection(section.id, section.title)">
            删除模块
          </el-button>
        </div>

        <div
          v-for="(item, index) in section.items"
          :key="item.id"
          class="mb-2 rounded-lg border border-dashed border-paper-3 bg-paper-1 p-2.5"
        >
          <div class="mb-2 flex items-center gap-2">
            <span class="hint">第 {{ index + 1 }} 条</span>
            <div class="ml-auto flex items-center">
              <el-button text size="small" :disabled="index === 0" @click="store.moveCustomItem(section.id, index, -1)">
                <el-icon><Top /></el-icon>
              </el-button>
              <el-button text size="small" :disabled="index === section.items.length - 1" @click="store.moveCustomItem(section.id, index, 1)">
                <el-icon><Bottom /></el-icon>
              </el-button>
              <el-button text size="small" type="danger" @click="store.removeCustomItem(section.id, item.id)">
                <el-icon><Delete /></el-icon>
              </el-button>
            </div>
          </div>

          <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <el-input
              :model-value="item.title"
              size="small"
              :placeholder="section.kind === 'list' ? '要点名称，如「AWS 解决方案架构师」' : '标题，如「一等奖」'"
              @update:model-value="(v: string) => store.patchCustomItem(section.id, item.id, { title: v })"
            />
            <el-input
              v-if="section.kind === 'entry'"
              :model-value="item.subtitle"
              size="small"
              placeholder="副标题，如颁发机构 / 角色"
              @update:model-value="(v: string) => store.patchCustomItem(section.id, item.id, { subtitle: v })"
            />
            <el-input
              v-if="section.kind === 'entry'"
              :model-value="item.period"
              size="small"
              placeholder="时间，如 2024.06"
              @update:model-value="(v: string) => store.patchCustomItem(section.id, item.id, { period: v })"
            />
            <el-input
              :model-value="item.detail"
              size="small"
              :placeholder="section.kind === 'list' ? '补充说明，如「2024 年取得，编号…」' : '一句话描述'"
              @update:model-value="(v: string) => store.patchCustomItem(section.id, item.id, { detail: v })"
            />
          </div>

          <div v-if="section.kind === 'entry'" class="mt-2">
            <BulletsEditor
              :model-value="item.bullets"
              :rows="3"
              placeholder="一行一条要点，例如：\n以第一作者发表 SCI 二区论文 1 篇，影响因子 6.2"
              @update:model-value="(v: string[]) => store.patchCustomItem(section.id, item.id, { bullets: v })"
            />
          </div>
        </div>

        <el-button size="small" class="w-full" @click="store.addCustomItem(section.id)">
          <el-icon class="mr-1"><Plus /></el-icon>添加一条
        </el-button>
      </div>
    </div>

    <div class="rounded-xl border border-dashed border-paper-3 bg-paper-1 p-3">
      <div class="card-title mb-2">新增模块</div>
      <div class="flex flex-wrap gap-2">
        <el-input v-model="newTitle" size="small" placeholder="模块名称" class="!w-44" @keyup.enter="addSection()" />
        <el-select v-model="newKind" :options="KIND_OPTIONS" size="small" class="!w-56" />
        <el-button size="small" type="primary" @click="addSection()">添加</el-button>
      </div>
      <div class="mt-2 flex flex-wrap gap-1.5">
        <el-button v-for="s in QUICK_SECTIONS" :key="s" size="small" round @click="addSection(s)">{{ s }}</el-button>
      </div>
      <p class="hint mt-2">新模块会出现在预览、Markdown、纯文本与 DOCX 里，和其它模块一样可以改名、隐藏与排序。</p>
    </div>

    <p class="hint">内置模块共 {{ BUILTIN_SECTIONS.length }} 个，全部支持改名与隐藏。</p>
  </div>
</template>