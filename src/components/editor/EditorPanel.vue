<script setup lang="ts">
import { ref } from 'vue'
import BasicInfoStep from './BasicInfoStep.vue'
import CareerStep from './CareerStep.vue'
import TechStep from './TechStep.vue'
import EducationStep from './EducationStep.vue'
import ExperienceStep from './ExperienceStep.vue'
import ProjectStep from './ProjectStep.vue'
import SkillStep from './SkillStep.vue'
import SummaryStep from './SummaryStep.vue'
import SectionsStep from './SectionsStep.vue'
import DataPanel from './DataPanel.vue'

const mainTab = ref('basic')
const contentTab = ref('experience')
</script>

<template>
  <div class="flex h-full flex-col">
    <el-tabs v-model="mainTab" class="editor-tabs flex-1" stretch>
      <el-tab-pane label="基本信息" name="basic">
        <div class="work-scroll h-full px-4 pb-6 pt-3">
          <BasicInfoStep />
        </div>
      </el-tab-pane>

      <el-tab-pane label="职业与技能" name="career">
        <div class="work-scroll h-full px-4 pb-6 pt-3">
          <el-alert type="info" :closable="false" show-icon class="mb-3">
            <template #title>先选方向，再勾技能，最后一键生成描述</template>
            <div class="hint">推荐顺序：职业方向 → 勾选技能 → 设置熟练度 → 生成描述 → 手工润色。</div>
          </el-alert>
          <el-collapse :model-value="['career', 'tech']" class="!border-none">
            <el-collapse-item title="① 求职职业方向" name="career">
              <CareerStep />
            </el-collapse-item>
            <el-collapse-item title="② 技能与熟练度" name="tech">
              <TechStep />
            </el-collapse-item>
          </el-collapse>
        </div>
      </el-tab-pane>

      <el-tab-pane label="经历内容" name="content">
        <div class="flex h-full flex-col px-4 pb-2 pt-2">
          <el-tabs v-model="contentTab" class="nested-tabs flex-1">
            <el-tab-pane label="工作 / 实习" name="experience">
              <div class="work-scroll h-full pb-4">
                <ExperienceStep />
              </div>
            </el-tab-pane>
            <el-tab-pane label="项目经历" name="project">
              <div class="work-scroll h-full pb-4">
                <ProjectStep />
              </div>
            </el-tab-pane>
            <el-tab-pane label="教育背景" name="education">
              <div class="work-scroll h-full pb-4">
                <EducationStep />
              </div>
            </el-tab-pane>
          </el-tabs>
        </div>
      </el-tab-pane>

      <el-tab-pane label="技能与总结" name="skill">
        <div class="work-scroll h-full px-4 pb-6 pt-3">
          <SkillStep />
          <el-divider />
          <SummaryStep />
        </div>
      </el-tab-pane>

      <el-tab-pane label="模块管理" name="sections">
        <div class="work-scroll h-full px-4 pb-6 pt-3">
          <SectionsStep />
        </div>
      </el-tab-pane>

      <el-tab-pane label="数据与备份" name="data">
        <div class="work-scroll h-full px-4 pb-6 pt-3">
          <DataPanel />
        </div>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>