---
title: ProCropper 图片裁剪
outline: deep
---

# ProCropper 图片裁剪

ProCropper 是基于 [Cropper.js](https://github.com/fengyuanchen/cropperjs) 封装的图片裁剪组件，提供了简洁的图片裁剪能力，支持缩放控制。

## 使用演示

通过 `imgSrc` 设置图片源，通过 `cropperWidth` 和 `cropperHeight` 设置裁剪宽高比例，通过 `cropperProps` 设置 cropper.js 的原始配置。

:::demo

cropper/basic

:::

### 获取裁剪结果

通过 ref 调用 `getCroppedCanvas(file, options)` 获取裁剪后的 base64 图片，`file` 参数用于确定输出图片的 MIME 类型，`options` 为 Cropper.js 的 [GetCroppedCanvasOptions](https://github.com/fengyuanchen/cropperjs#getcroppedcanvasoptions)。

:::demo

cropper/result

:::

## API

### Props

| 参数          | 说明                           | 类型                    | 默认值    |
| ------------- | ------------------------------ | ----------------------- | --------- |
| imgSrc        | 图片地址                       | `string`                | `''`      |
| cropperWidth  | 裁剪比例宽，需与 `cropperHeight` 同时设置才生效（`aspectRatio = cropperWidth / cropperHeight`） | `number`                | -         |
| cropperHeight | 裁剪比例高，需与 `cropperWidth` 同时设置才生效 | `number`                | -         |
| cropperProps  | Cropper.js 原始配置项          | `Record<string, any>`   | `{}`      |

### Exposes

| 名称              | 说明                             | 类型                                                           |
| ----------------- | -------------------------------- | -------------------------------------------------------------- |
| getCroppedCanvas  | 获取裁剪后的 canvas，返回 base64；cropper 未初始化时返回 `undefined` | `(file: File, options?: Cropper.GetCroppedCanvasOptions) => string \| undefined` |

注意：裁剪跨域图片时，图片服务端需允许 CORS，否则 canvas 被污染导致 `getCroppedCanvas` 失败；组件内置缩放条与 +/- 按钮控制图片缩放。