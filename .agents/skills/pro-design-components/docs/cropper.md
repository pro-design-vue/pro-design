## API

### ProCropper

基于 [Cropper.js](https://github.com/fengyuanchen/cropperjs) 封装的图片裁剪组件。

| 参数          | 说明                                                    | 类型                  | 默认值 |
| ------------- | ------------------------------------------------------- | --------------------- | ------ |
| imgSrc        | 图片地址                                                | `string`              | `''`   |
| cropperWidth  | 裁剪框宽度，需与 `cropperHeight` 同时设置才计算裁剪比例 | `number`              | -      |
| cropperHeight | 裁剪框高度，需与 `cropperWidth` 同时设置才计算裁剪比例  | `number`              | -      |
| cropperProps  | Cropper.js 原始配置项                                   | `Record<string, any>` | `{}`   |

### Exposes

| 名称             | 说明                                                         | 类型                                                                             |
| ---------------- | ------------------------------------------------------------ | -------------------------------------------------------------------------------- |
| getCroppedCanvas | 获取裁剪后的 canvas，返回 base64；未初始化时返回 `undefined` | `(file: File, options?: Cropper.GetCroppedCanvasOptions) => string \| undefined` |
