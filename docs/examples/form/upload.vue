<script setup lang="ts">
import { ref } from 'vue'
import { ProForm } from 'pro-design-vue'
import type { ProFormItemType } from 'pro-design-vue'
import { message } from 'ant-design-vue'

const submitted = ref<Record<string, any>>()
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

// 模拟文件上传：返回 { success, data }，data.url 用于列表展示与预览
const mockFileRequest = async (
  _formData: FormData,
  onUploadProgress: (e: { loaded: number; total: number }) => void,
  option: any,
) => {
  for (let percent = 25; percent <= 100; percent += 25) {
    await sleep(120)
    onUploadProgress({ loaded: percent, total: 100 })
  }
  const file = option.file as File
  return { success: true, data: { name: file.name, url: URL.createObjectURL(file) } }
}

// uploadPicture 的 customRequest 只接收 formData，返回 { url }
const mockPictureRequest = async (formData: FormData) => {
  await sleep(300)
  const file = formData.get('avatar') as File
  return { url: URL.createObjectURL(file) }
}

const items: ProFormItemType[] = [
  {
    name: 'files',
    title: '上传按钮 uploadButton',
    fieldType: 'uploadButton',
    fieldProps: {
      title: '上传文件',
      maxCount: 3,
      customRequest: mockFileRequest,
    },
  },
  {
    name: 'attachments',
    title: '拖拽上传 uploadDragger',
    fieldType: 'uploadDragger',
    fieldProps: {
      title: '点击或拖拽文件到此区域上传',
      description: '支持单个或批量上传，严禁上传公司数据或其他安全文件',
      customRequest: mockFileRequest,
    },
  },
  {
    name: 'avatar',
    title: '图片上传 uploadPicture',
    fieldType: 'uploadPicture',
    tooltip: '默认 isCropper: true 会先弹出裁剪框，此处关闭裁剪直接上传',
    fieldProps: {
      isCropper: false,
      allowClear: true,
      showTitle: true,
      width: 80,
      height: 80,
      accept: 'image/*',
      customRequest: mockPictureRequest,
    },
  },
  {
    name: 'photos',
    title: '图片列表 uploadPictureList',
    fieldType: 'uploadPictureList',
    fieldProps: {
      maxCount: 3,
      accept: 'image/*',
      customRequest: mockFileRequest,
    },
  },
]

const onFinish = async (values: Record<string, any>) => {
  const simplified = { ...values }
  for (const key of ['files', 'attachments', 'photos']) {
    if (Array.isArray(simplified[key])) {
      simplified[key] = simplified[key].map((file: any) => ({
        name: file.name,
        url: file.url,
        status: file.status,
      }))
    }
  }
  submitted.value = simplified
  message.success('提交成功，查看下方提交值')
}
</script>

<template>
  <ProForm :items="items" layout="vertical" @finish="onFinish" />
  <pre v-if="submitted" class="demo-result">{{ JSON.stringify(submitted, null, 2) }}</pre>
</template>

<style scoped>
.demo-result {
  max-height: 320px;
  padding: 12px;
  margin-top: 16px;
  overflow: auto;
  font-size: 12px;
  background: rgb(127 127 127 / 8%);
  border-radius: 6px;
}
</style>
