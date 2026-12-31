/*
 * @Author: shen
 * @Date: 2025-07-26 18:04:51
 * @LastEditors: shen
 * @LastEditTime: 2025-07-27 12:05:07
 * @Description:
 */
export default {
  moneySymbol: '¥',
  valueType: {
    justNow: '刚刚',
    soon: '即将',
    yes: '是',
    no: '否',
    second: '秒',
    minute: '分',
    hour: '小时',
  },
  deleteThisLine: '删除此项',
  copyThisLine: '复制此项',
  form: {
    search: '查询',
    reset: '重置',
    submit: '提交',
    collapsed: '展开',
    expand: '收起',
    inputPlaceholder: '请输入',
    selectPlaceholder: '请选择',
  },
  alert: {
    clear: '取消选择',
    selected: '已选择',
    item: '项',
  },
  pagination: {
    total: {
      range: '第',
      total: '条/总共',
      item: '条',
    },
  },
  tableToolBar: {
    leftPin: '固定在列首',
    rightPin: '固定在列尾',
    noPin: '不固定',
    leftFixedTitle: '固定在左侧',
    rightFixedTitle: '固定在右侧',
    noFixedTitle: '不固定',
    reset: '重置',
    columnDisplay: '列展示',
    columnSetting: '列设置',
    fullScreen: '全屏',
    exitFullScreen: '退出全屏',
    reload: '刷新',
    export: '导出',
    density: '密度',
    densityDefault: '正常',
    densityLarger: '宽松',
    densityMiddle: '中等',
    densitySmall: '紧凑',
  },
  stepsForm: {
    next: '下一步',
    prev: '上一步',
    submit: '提交',
  },
  loginForm: {
    submitText: '登录',
  },
  editableTable: {
    onlyOneLineEditor: '只能同时编辑一行',
    /** 表单项整体校验失败时的提示，{count} 为未通过的单元格数量 */
    invalid: '表格中有 {count} 项未通过校验',
    action: {
      title: '操作',
      save: '保存',
      cancel: '取消',
      delete: '删除',
      add: '添加一行数据',
    },
  },
  switch: {
    open: '打开',
    close: '关闭',
  },
  clipboard: {
    copyTip: '点击复制',
    copiedTip: '已复制到剪切板',
    copyIconTip: '点击图标复制',
    copyCellTip: '点击单元格复制',
  },
  upload: {
    button: '单击上传',
    dragger: {
      text: '单击或拖动文件到此区域进行上传',
      hint: '支持单次或批量上传',
    },
    picture: {
      title: '修改图片',
      cropperModalTitle: '裁剪图片',
      viewModalTitle: '查看图片',
      required: '必须是图片',
    },
  },
  confirm: {
    title: '提示',
    okText: '确认',
    cancelText: '取消',
    formModalCloseContent: '您的表单还没有保存，您确定关闭吗？',
  },
}
