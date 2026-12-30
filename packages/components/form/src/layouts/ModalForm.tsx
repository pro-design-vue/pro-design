/*
 * @Author: shen
 * @Date: 2023-08-28 13:01:45
 * @LastEditors: shen
 * @LastEditTime: 2026-04-20 10:01:09
 * @Description:
 */
import { ref, computed, watch, defineComponent } from 'vue'
import { ProModal, type ProModalProps } from '@pro-design-vue/components/modal'
import { Modal } from 'ant-design-vue'
import { usePrefixCls } from '@pro-design-vue/hooks'
import { drawerOrModalFormProps } from '../props'
import { useIntl } from '@pro-design-vue/components/config-provider'
import {
  cloneElement,
  filterEmpty,
  merge,
  omit,
  omitUndefined,
  pickKeys,
} from '@pro-design-vue/utils'
import BaseForm from '../base/BaseForm'
import { useFormExpose } from '../hooks/useFormExpose'

import type { PropType } from 'vue'
import type { ProFormActionType } from '../type'

export default defineComponent({
  name: 'ProModalForm',
  inheritAttrs: false,
  props: {
    ...drawerOrModalFormProps(),
    modalProps: {
      type: Object as PropType<ProModalProps>,
      default: undefined,
    },
  },
  emits: ['update:open'],
  setup(props, { slots, emit, expose }) {
    const _open = ref(false)
    const loading = ref(false)
    const valuesChanged = ref(false)
    const intl = useIntl()
    const prefixCls = usePrefixCls('modal-form')
    const formRef = ref<ProFormActionType>()
    const footerRef = ref<HTMLDivElement | null>(null)
    const open = computed({
      get: () => {
        return props.open ?? _open.value
      },
      set: (val) => {
        if (typeof props.open === 'undefined') {
          _open.value = val
        }
        emit('update:open', val)
      },
    })

    watch(open, () => {
      props.onOpenChange?.(open.value)
    })

    const formProps = computed(() => {
      return {
        ...omitUndefined(
          omit(props, [
            'onInit',
            'onOpenChange',
            'closeOnFinish',
            'modalProps',
            'title',
            'width',
            'onReset',
            'confirmOnValuesChange',
            'submitTimeout',
            'onFinish',
            'submitter',
            'onValuesChange',
          ]),
        ),
        layout: props.layout ?? 'vertical',
      }
    })

    const formSlots = computed(() => {
      return {
        ...omitUndefined(omit(slots, ['trigger', 'closeIcon', 'extra', 'footer', 'title'])),
      }
    })

    const modalProps = computed<ProModalProps>(() =>
      omitUndefined({
        ...omit(props.modalProps ?? {}, ['title', 'width', 'footer', 'onCancel', 'afterClose']),
        width: props.width,
        title: props.title,
        footer: props.readonly || props.submitter === false ? null : undefined,
      }),
    )

    const modalSlots = computed(() => {
      return {
        ...omitUndefined(pickKeys(slots, ['closeIcon', 'title', 'extra'])),
      }
    })

    const submitterConfig = computed(() => {
      if (props.submitter === false || props.readonly) {
        return false
      }

      return merge(
        {
          teleport: footerRef.value,
          reverse: true,
          searchConfig: {
            submitText: modalProps.value?.okText ?? intl.getMessage('confirm.okText', '确认'),
            resetText:
              modalProps.value?.cancelText ?? intl.getMessage('confirm.cancelText', '取消'),
          },
          class: `${prefixCls}-submitter`,
          resetButtonProps: {
            preventDefault: true,
            disabled: props.submitTimeout ? loading.value : undefined,
            onClick: (e: any) => {
              closeConfirm(e)
            },
          },
        },
        props.submitter,
      )
    })

    const triggerDom = computed(() => {
      if (!slots.trigger) {
        return null
      }
      const trigger: any = filterEmpty(slots.trigger())[0]
      return cloneElement(trigger, {
        key: 'trigger',
        ...trigger?.props,
        onClick: async (e: any) => {
          open.value = !open.value
          trigger?.props?.onClick?.(e)
        },
      })
    })

    const closeConfirm = (e) => {
      if (props.confirmOnValuesChange && valuesChanged.value) {
        Modal.confirm({
          title: intl.getMessage('confirm.title', '提示'),
          content: intl.getMessage(
            'confirm.formModalCloseContent',
            '您的表单还没有保存，您确定关闭吗？',
          ),
          onOk() {
            open.value = false
            props.modalProps?.onCancel?.(e)
          },
          onCancel() {},
        })
      } else {
        open.value = false
        props.modalProps?.onCancel?.(e)
      }
    }

    const resetFields = () => {
      if (formRef.value && !modalProps.value?.destroyOnClose) {
        formRef.value?.reset?.()
      }
    }

    expose(useFormExpose(formRef))

    const onFinishHandle = async (values: any) => {
      const response = props.onFinish?.(values)
      if (props.submitTimeout && response instanceof Promise) {
        loading.value = true
        const timer = setTimeout(() => {
          loading.value = false
        }, props.submitTimeout)
        response.finally(() => {
          clearTimeout(timer)
          loading.value = false
        })
      }
      const result = await response
      if (result) {
        if (props.closeOnFinish) {
          open.value = false
        } else {
          valuesChanged.value = false
        }
      }
      return result
    }

    return () => (
      <>
        <ProModal
          {...modalProps.value}
          class={prefixCls}
          open={open.value}
          afterClose={() => {
            resetFields()
            valuesChanged.value = false
            props.modalProps?.afterClose?.()
          }}
          onCancel={(e) => {
            if (props.submitTimeout && loading.value) return
            closeConfirm(e)
          }}
          v-slots={{
            ...modalSlots.value,
            ...(props.submitter !== false && !props.readonly
              ? {
                  footer: () => (
                    <div style="display: flex; justify-content: flex-end;" ref={footerRef}></div>
                  ),
                }
              : {}),
          }}
        >
          <BaseForm
            {...formProps.value}
            submitter={props.readonly ? false : submitterConfig.value}
            v-slots={formSlots.value}
            onFinish={async (values) => {
              const result = await onFinishHandle(values)
              return result
            }}
            onValuesChange={(changedValues, values) => {
              if (props.confirmOnValuesChange) {
                valuesChanged.value = true
              }
              props.onValuesChange?.(changedValues, values)
            }}
            onReset={() => {
              if (props.confirmOnValuesChange) {
                valuesChanged.value = false
              }
              props.onReset?.()
            }}
            onInit={(values, action) => {
              formRef.value = action
              props.onInit?.(values, action)
            }}
          />
        </ProModal>
        {triggerDom.value}
      </>
    )
  },
})
