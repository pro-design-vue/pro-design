/*
 * @Description: Lightweight digit range editor for ProTable editable cells
 */
import type { PropType } from 'vue'
import { defineComponent, ref } from 'vue'
import { Input, InputNumber, Space } from 'ant-design-vue'

export default defineComponent({
  name: 'EditableDigitRange',
  inheritAttrs: false,
  props: {
    value: {
      type: Array as PropType<any[]>,
      default: undefined,
    },
    disabled: {
      type: Boolean,
      default: false,
    },
    placeholder: {
      type: [String, Array] as PropType<string | string[]>,
      default: undefined,
    },
    separator: {
      type: String,
      default: '~',
    },
    separatorWidth: {
      type: Number,
      default: 30,
    },
    onChange: {
      type: Function as PropType<(value?: any[]) => void>,
      default: undefined,
    },
    'onUpdate:value': {
      type: Function as PropType<(value?: any[]) => void>,
      default: undefined,
    },
  },
  setup(props, { attrs, expose }) {
    const firstInputRef = ref<any>()

    const emitValue = (value?: any[]) => {
      ;(props as any)['onUpdate:value']?.(value)
      props.onChange?.(value)
    }

    const getPlaceholder = (index: number) =>
      (Array.isArray(props.placeholder) ? props.placeholder[index] : props.placeholder) || '请输入'

    const handleChange = (index: number, value: any) => {
      const next = [...(props.value || [])]
      next[index] = value === null ? undefined : value
      emitValue(next)
    }

    const handleGroupBlur = (e: Event) => {
      if (Array.isArray(props.value)) {
        const [value0, value1] = props.value
        if (typeof value0 === 'number' && typeof value1 === 'number' && value0 > value1) {
          emitValue([value1, value0])
        } else if (value0 === undefined && value1 === undefined) {
          emitValue(undefined)
        }
      }
      ;(attrs.onBlur as any)?.(e)
    }

    expose({
      focus: () => firstInputRef.value?.focus?.(),
    })

    return () => (
      <Space.Compact
        class={attrs.class}
        style={{ width: '100%', ...(attrs.style as Record<string, any>) }}
      >
        <InputNumber
          ref={firstInputRef}
          value={props.value?.[0]}
          disabled={props.disabled}
          placeholder={getPlaceholder(0)}
          style={{
            width: `calc((100% - ${props.separatorWidth}px) / 2)`,
            marginInlineEnd: '0!important',
          }}
          onBlur={handleGroupBlur}
          onChange={(value) => handleChange(0, value)}
        />
        <Input
          style={{
            width: `${props.separatorWidth}px`,
            textAlign: 'center',
            borderInlineStart: '0px',
            borderInlineEnd: '0px',
            pointerEvents: 'none',
          }}
          placeholder={props.separator}
          disabled
        />
        <InputNumber
          value={props.value?.[1]}
          disabled={props.disabled}
          placeholder={getPlaceholder(1)}
          style={{ width: `calc((100% - ${props.separatorWidth}px) / 2)` }}
          onBlur={handleGroupBlur}
          onChange={(value) => handleChange(1, value)}
        />
      </Space.Compact>
    )
  },
})
