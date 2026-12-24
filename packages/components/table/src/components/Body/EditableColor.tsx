/*
 * @Description: Color editor for ProTable editable cells, aligned with Form FieldColor
 */
import type { PropType } from 'vue'
import { computed, defineComponent, ref } from 'vue'
import { theme } from 'ant-design-vue'
import { CloseCircleFilled } from '@ant-design/icons-vue'
import { TinyColor } from '@pro-design-vue/utils'

function normalizeToHex(color: string): string {
  if (!color) return ''
  const tc = new TinyColor(color)
  return tc.isValid ? tc.toHexString().toUpperCase() : color
}

export default defineComponent({
  name: 'EditableColor',
  inheritAttrs: false,
  props: {
    value: {
      type: [String, Number, Boolean, Object, Array] as PropType<any>,
      default: undefined,
    },
    disabled: {
      type: Boolean,
      default: false,
    },
    allowClear: {
      type: Boolean,
      default: true,
    },
    placeholder: {
      type: String,
      default: undefined,
    },
    status: {
      type: String as PropType<'error' | 'warning'>,
      default: undefined,
    },
    onChange: {
      type: Function as PropType<(value?: string) => void>,
      default: undefined,
    },
    'onUpdate:value': {
      type: Function as PropType<(value?: string) => void>,
      default: undefined,
    },
  },
  setup(props, { attrs, expose }) {
    const { token } = theme.useToken()
    const placeholderText = computed(() => props.placeholder || '请选择')
    const colorInputRef = ref<HTMLInputElement>()

    const internalValue = computed(() => {
      const v = props.value
      if (!v) return ''
      return normalizeToHex(String(v))
    })

    const colorStyle = computed(() => ({
      backgroundColor: internalValue.value || 'transparent',
    }))

    const showClear = computed(() => props.allowClear && !!internalValue.value && !props.disabled)

    const emitValue = (value?: string) => {
      ;(props as any)['onUpdate:value']?.(value)
      props.onChange?.(value)
    }

    const handleClear = (e: Event) => {
      if (props.disabled) return
      e.stopPropagation()
      emitValue(undefined)
    }

    const handleChange = (e: Event) => {
      const next = (e.target as HTMLInputElement).value
      emitValue(next ? normalizeToHex(next) : undefined)
    }

    expose({
      focus: () => colorInputRef.value?.click(),
    })

    return () => (
      <div
        class={[
          attrs.class,
          'pro-table-editable-color',
          {
            'pro-table-editable-color-has-value': !!internalValue.value,
            'pro-table-editable-color-error': props.status === 'error',
            'pro-table-editable-color-warning': props.status === 'warning',
            'pro-table-editable-color-disabled': props.disabled,
          },
        ]}
        style={
          {
            '--pro-color-placeholder': token.value.colorTextPlaceholder,
            ...(attrs.style as any),
          } as any
        }
        onClick={() => {
          if (props.disabled) return
          colorInputRef.value?.click()
        }}
      >
        <div class="pro-table-editable-color-trigger">
          <div class="pro-table-editable-color-swatch" style={colorStyle.value}>
            {!internalValue.value && (
              <span class="pro-table-editable-color-empty">
                <svg
                  viewBox="0 0 1024 1024"
                  width="1em"
                  height="1em"
                  fill="currentColor"
                  style="opacity: 0.3"
                >
                  <path d="M481.7 138h60.6v445.3l196.4-196.4 42.9 42.9L511.9 699.6 242.2 429.8l42.9-42.9 196.6 196.6V138zM780 691v47H244v-47H170v121h684V691h-74z" />
                </svg>
              </span>
            )}
          </div>
          {internalValue.value ? (
            <span class="pro-table-editable-color-value">{internalValue.value}</span>
          ) : (
            <span class="pro-table-editable-color-placeholder">{placeholderText.value}</span>
          )}
        </div>
        {showClear.value && (
          <CloseCircleFilled class="pro-table-editable-color-clear-icon" onClick={handleClear} />
        )}
        <input
          ref={colorInputRef}
          type="color"
          autocomplete="off"
          disabled={props.disabled}
          value={internalValue.value || '#000000'}
          onInput={handleChange}
          style="position: absolute; width: 0; height: 0; padding: 0; border: 0; overflow: hidden; opacity: 0; pointer-events: none;"
        />
      </div>
    )
  },
})
