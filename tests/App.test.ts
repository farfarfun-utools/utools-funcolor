// @vitest-environment jsdom
import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'
import App from '../src/App.vue'

describe('FunColor App UI', () => {
  beforeEach(() => {
    const store = new Map<string, string>()
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      value: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => {
          store.set(k, String(v))
        },
        removeItem: (k: string) => {
          store.delete(k)
        },
        clear: () => {
          store.clear()
        },
      },
    })
    delete document.documentElement.dataset.theme
    window.funcolor = undefined
    window.utools = undefined
  })

  it('mounts cleanly and switches across all 6 workspace views', async () => {
    const wrapper = mount(App)
    expect(wrapper.find('.picker-layout').exists()).toBe(true)

    await wrapper.find('[data-testid="nav-palette"]').trigger('click')
    expect(wrapper.find('.scale-grid').exists()).toBe(true)

    await wrapper.find('[data-testid="nav-gradient"]').trigger('click')
    expect(wrapper.find('.gradient-preview').exists()).toBe(true)

    await wrapper.find('[data-testid="nav-contrast"]').trigger('click')
    expect(wrapper.find('.cvd-grid').exists()).toBe(true)

    await wrapper.find('[data-testid="nav-library"]').trigger('click')
    expect(wrapper.find('.swatch-grid').exists()).toBe(true)

    await wrapper.find('[data-testid="nav-image"]').trigger('click')
    expect(wrapper.find('.pick-canvas').exists()).toBe(true)

    wrapper.unmount()
  })

  it('keeps alpha across enter, blur, native RGB, swaps, history and reload', async () => {
    const wrapper = mount(App)
    await wrapper.get('[data-testid="nav-contrast"]').trigger('click')
    const field = wrapper.get<HTMLInputElement>('.field-controls input[type="text"]')
    await field.setValue('#00000080')
    await field.trigger('keydown.enter')
    await field.trigger('blur')
    expect(field.element.value).toBe('#00000080')
    expect(wrapper.get('.score-ratio').text()).toBe('4.00:1')
    await wrapper.get('.native-color').setValue('#FF0000')
    expect(field.element.value).toBe('#FF000080')
    await wrapper.get('.swap-btn').trigger('click')
    wrapper.unmount()
    const reopened = mount(App)
    await reopened.get('.swap-btn').trigger('click')
    expect(reopened.get('.active-hex').text()).toBe('#FF000080')
    await reopened.get('[data-testid="nav-picker"]').trigger('click')
    expect(reopened.get<HTMLInputElement>('.color-text-input').element.value).toBe('#FF000080')
    expect(reopened.find('[title="#FF000080"].color-dot').exists()).toBe(true)
    reopened.unmount()
  })

  it('cycles theme mode via sidebar button', async () => {
    const wrapper = mount(App)
    const themeBtn = wrapper.find('[data-testid="theme-btn"]')
    await themeBtn.trigger('click') // light
    expect(document.documentElement.dataset.theme).toBe('light')
    await themeBtn.trigger('click') // dark
    expect(document.documentElement.dataset.theme).toBe('dark')
    wrapper.unmount()
  })

  it('supports keyboard nudging on 2D SV picker, gradient sanitization/random, and library search clear', async () => {
    const wrapper = mount(App)
    const sv = wrapper.find('[data-testid="sv-canvas"]')
    const beforeHex = wrapper.find('.active-hex').text()
    await sv.trigger('keydown', { key: 'ArrowLeft', shiftKey: true })
    expect(wrapper.find('.active-hex').text()).not.toBe(beforeHex)

    // Gradient stop validation & random gradient
    await wrapper.find('[data-testid="nav-gradient"]').trigger('click')
    const stopInput = wrapper.find('.stop-hex')
    const validPrev = (stopInput.element as HTMLInputElement).value
    await stopInput.setValue('not-a-color')
    await stopInput.trigger('change')
    expect((stopInput.element as HTMLInputElement).value).toBe(validPrev)
    expect(wrapper.find('.css-code').text()).not.toContain('not-a-color')

    await wrapper.find('[data-testid="random-gradient-btn"]').trigger('click')
    expect(wrapper.find('.css-code').text()).toContain('gradient(')

    // Library search & clear
    await wrapper.find('[data-testid="nav-library"]').trigger('click')
    const searchInput = wrapper.find('[data-testid="library-search-input"]')
    await searchInput.setValue('胭脂')
    expect(wrapper.findAll('.swatch-card').length).toBe(1)
    await wrapper.find('[data-testid="library-search-clear"]').trigger('click')
    expect(wrapper.findAll('.swatch-card').length).toBeGreaterThan(10)

    wrapper.unmount()
  })
})
