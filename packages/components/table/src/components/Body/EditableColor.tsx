/*
 * @Description: Lightweight color editor for ProTable editable cells
 */
import type { PropType } from 'vue'
import { defineComponent, ref } from 'vue'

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
    const inputRef = ref<HTMLInputElement>()

    const emitValue = (value?: string) => {
      ;(props as any)['onUpdate:value']?.(value)
      props.onChange?.(value)
    }

    const handleInput = (event: Event) => {
      emitValue((event.target as HTMLInputElement).value)
    }

    expose({
      focus: () => inputRef.value?.click(),
    })

    return () => (
      <input
        {...attrs}
        ref={inputRef}
        type="color"
        value={props.value || '#000000'}
        disabled={props.disabled}
        onInput={handleInput}
        style={{
          width: '100%',
          height: '100%',
          padding: 0,
          border: 0,
          ...(attrs.style as Record<string, any>),
        }}
      />
    )
  },
})
