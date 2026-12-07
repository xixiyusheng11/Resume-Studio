<script setup lang="ts">
import { useResumeStore } from '@/stores/resume'

const store = useResumeStore()
const DEGREES = ['高中/中专', '大专', '本科', '硕士', '博士']
</script>

<template>
  <div class="space-y-3">
    <div v-for="(row, i) in store.data.educations" :key="row.id" class="rounded-lg border border-slate-200 bg-white p-3">
      <div class="mb-2 flex items-center gap-2">
        <el-tag size="small" effect="plain" type="info">教育 {{ i + 1 }}</el-tag>
        <div class="ml-auto flex gap-0.5">
          <el-button text size="small" :disabled="i === 0" @click="store.moveRow('educations', i, -1)"><el-icon><Top /></el-icon></el-button>
          <el-button text size="small" :disabled="i === store.data.educations.length - 1" @click="store.moveRow('educations', i, 1)"><el-icon><Bottom /></el-icon></el-button>
          <el-button text size="small" type="danger" @click="store.removeRow('educations', row.id)"><el-icon><Delete /></el-icon></el-button>
        </div>
      </div>

      <div class="grid grid-cols-1 gap-x-3 gap-y-1 sm:grid-cols-2">
        <el-form-item label="学校">
          <el-input v-model="row.school" placeholder="例如：华中科技大学" />
        </el-form-item>
        <el-form-item label="专业">
          <el-input v-model="row.major" placeholder="例如：软件工程" />
        </el-form-item>
        <el-form-item label="学历">
          <el-select v-model="row.degree" class="w-full">
            <el-option v-for="d in DEGREES" :key="d" :label="d" :value="d" />
          </el-select>
        </el-form-item>
        <el-form-item label="时间">
          <div class="flex w-full items-center gap-2">
            <el-input v-model="row.startDate" placeholder="2018.09" />
            <span class="text-slate-400">–</span>
            <el-input v-model="row.endDate" placeholder="2022.06" />
          </div>
        </el-form-item>
      </div>
      <el-form-item label="补充（绩点 / 排名 / 主修课程 / 奖学金）" class="!mb-0">
        <el-input v-model="row.detail" type="textarea" autosize placeholder="GPA 3.7/4.0（专业前 5%）；主修：操作系统、计算机网络、数据库原理" />
      </el-form-item>
      <p class="hint mt-1">多门课程用顿号「、」分隔即可：排版时换行会落在顿号之后，课程名不会被拆开。</p>
    </div>

    <el-button size="small" @click="store.appendRow('educations')">
      <el-icon><Plus /></el-icon>添加教育经历
    </el-button>
    <p class="hint">学历背景好可以往前放，普通院校建议把教育背景移到靠后位置 —— 在右侧控制区「模块顺序与显隐」里拖动调整。</p>
  </div>
</template>
