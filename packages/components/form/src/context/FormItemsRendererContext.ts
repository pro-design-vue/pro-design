import type { InjectionKey } from 'vue'
import type FormItemsComponent from '../components/FormItems'
import { inject, provide } from 'vue'

export type FormItemsRenderer = typeof FormItemsComponent

export const FormItemsRendererKey: InjectionKey<FormItemsRenderer> = Symbol('FormItemsRenderer')

export const useProvideFormItemsRenderer = (renderer: FormItemsRenderer) => {
  provide(FormItemsRendererKey, renderer)
}

export const useInjectFormItemsRenderer = () => inject(FormItemsRendererKey)
