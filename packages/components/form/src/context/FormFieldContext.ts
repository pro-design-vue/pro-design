import type { ComputedRef, InjectionKey } from 'vue'

import { inject, provide } from 'vue'

export type FormFieldKey = ComputedRef<string>

export const FormFieldKeyContext: InjectionKey<FormFieldKey> = Symbol('FormFieldKey')

export const useProvideFormFieldKey = (fieldKey: FormFieldKey) => {
  provide(FormFieldKeyContext, fieldKey)
}

export const useInjectFormFieldKey = () => inject(FormFieldKeyContext)
