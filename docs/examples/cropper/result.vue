<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'
import { message, Space } from 'ant-design-vue'
import { ProButton, ProCropper } from 'pro-design-vue'

const createSampleImage = () => {
  const canvas = document.createElement('canvas')
  canvas.width = 600
  canvas.height = 400
  const ctx = canvas.getContext('2d')!
  const grad = ctx.createLinearGradient(0, 0, 600, 400)
  grad.addColorStop(0, '#1677ff')
  grad.addColorStop(1, '#52c41a')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 600, 400)
  ctx.fillStyle = '#fff'
  ctx.font = 'bold 48px sans-serif'
  ctx.fillText('ProCropper', 170, 215)
  return canvas.toDataURL('image/png')
}

const cropperRef = useTemplateRef<any>('cropper')
const imgSrc = ref(createSampleImage())
const result = ref('')

const onCrop = () => {
  // file 参数用于确定输出图片的 MIME 类型
  const pngFile = new File([], 'crop.png', { type: 'image/png' })
  const dataUrl = cropperRef.value?.getCroppedCanvas(pngFile, {
    width: 200,
    height: 150,
  })
  if (dataUrl) {
    result.value = dataUrl
    message.success('已生成裁剪结果（base64）')
  }
}
</script>

<template>
  <Space direction="vertical" style="width: 100%">
    <ProButton size="small" type="primary" @click="onCrop"> 生成裁剪结果 </ProButton>
    <div style="max-width: 600px">
      <ProCropper ref="cropper" :img-src="imgSrc" :cropper-width="4" :cropper-height="3" />
    </div>
    <img
      v-if="result"
      :src="result"
      alt="裁剪结果"
      style="max-width: 200px; border: 1px solid #eee"
    />
  </Space>
</template>
