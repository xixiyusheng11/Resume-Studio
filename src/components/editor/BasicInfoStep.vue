<script setup lang="ts">
import { computed } from 'vue'
import { useResumeStore } from '@/stores/resume'
import { getCareer } from '@/data/careers'
import PhotoField from './PhotoField.vue'

const store = useResumeStore()

const JOB_STATUSES = ['应届毕业生', '在职-考虑机会', '离职-随时到岗', '实习可转正', '暂不看机会']
const jobIntentionPlaceholder = computed(() => {
  const career = getCareer(store.data.careerId)
  return career ? `例如：${career.aliases[0] ?? career.label}` : '例如：与目标 JD 一致的岗位名称'
})
</script>

<template>
  <div class="space-y-4">
    <el-form label-position="top" class="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
      <el-form-item label="姓名">
        <el-input v-model="store.data.basic.name" placeholder="例如：林知远" maxlength="20" show-word-limit />
      </el-form-item>
      <el-form-item label="求职意向（建议按 JD 调整）">
        <el-input v-model="store.data.basic.jobIntention" :placeholder="jobIntentionPlaceholder">
          <template #append>
            <el-tooltip content="按目标公司 JD 改写岗位名，机筛关键词更匹配" placement="top">
              <el-icon><QuestionFilled /></el-icon>
            </el-tooltip>
          </template>
        </el-input>
      </el-form-item>
      <el-form-item label="电话">
        <el-input v-model="store.data.basic.phone" placeholder="138-0000-1234" />
      </el-form-item>
      <el-form-item label="邮箱">
        <el-input v-model="store.data.basic.email" placeholder="name@example.com" type="email" />
      </el-form-item>
      <el-form-item label="所在城市">
        <el-input v-model="store.data.basic.city" placeholder="例如：杭州" />
      </el-form-item>
      <el-form-item label="工作年限">
        <el-input v-model="store.data.basic.yearsOfExperience" placeholder="例如：3 年经验" />
      </el-form-item>
      <el-form-item label="个人网站 / 博客">
        <el-input v-model="store.data.basic.website" placeholder="https://…" />
      </el-form-item>
      <el-form-item label="GitHub">
        <el-input v-model="store.data.basic.github" placeholder="https://github.com/…" />
      </el-form-item>
      <el-form-item label="求职状态">
        <el-select v-model="store.data.basic.jobStatus" class="w-full">
          <el-option v-for="s in JOB_STATUSES" :key="s" :label="s" :value="s" />
        </el-select>
      </el-form-item>
      <el-form-item label="期望薪资">
        <el-input v-model="store.data.basic.expectedSalary" placeholder="例如：18-25K · 13 薪" />
      </el-form-item>
    </el-form>

    <PhotoField />

    <el-alert type="info" :closable="false" show-icon>
      <template #title>建议不放性别、年龄、政治面貌等无关字段</template>
      <div class="hint">
        招聘方真正需要的是「岗位匹配信息」。文件名用「姓名-求职意向-简历」，格式优先 PDF，HR 与面试官在浏览器里可直接打开。
      </div>
    </el-alert>
  </div>
</template>
