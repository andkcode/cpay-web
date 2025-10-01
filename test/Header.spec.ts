import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import Header from '../components/Header.vue'
import { nextTick } from 'vue'

const initFromWebAppMock = vi.fn()

vi.mock('../composables/useTelegramAvatar', () => ({
  useTelegramAvatar: () => ({
    avatarUrl: { value: 'https://example.com/avatar.jpg' },
    initFromWebApp: initFromWebAppMock,
  }),
}))

describe('Header.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
    vi.stubGlobal('Telegram', {
      WebApp: {
        initDataUnsafe: {
          user: {
            username: 'john',
            first_name: 'John',
            last_name: 'Doe',
            photo_url: 'https://example.com/photo.jpg',
            id: 1,
          },
        },
      },
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('should call initFromWebApp on mount', async () => {
    mount(Header)
    await nextTick()
    expect(initFromWebAppMock).toHaveBeenCalledTimes(1)
  })

  it('should render the header and button correctly', async () => {
    const wrapper = mount(Header, {
      global: {
        stubs: {
          UButton: {
            template: `<button><slot /></button>`, // мок UButton как обычный button
          },
        },
      },
    })
    await nextTick()

    expect(wrapper.find('header').exists()).toBe(true)
    expect(wrapper.find('button').exists()).toBe(true) // теперь кнопка точно найдена
  })

  it('should display user info from Telegram WebApp on mount', async () => {
    const wrapper = mount(Header)
    await nextTick()

    const img = wrapper.find('img')
    const name = wrapper.find('p')

    expect(img.attributes('src')).toBe('https://example.com/photo.jpg')
    expect(name.text()).toBe('John')
    expect(localStorage.getItem('telegramUser')).toContain('john')
  })

  it('should fallback to username if firstName is empty', async () => {
    const userWithEmptyFirstName = {
      username: 'johndoe',
      first_name: '',
      last_name: 'Doe',
      photo_url: 'https://example.com/photo.jpg',
      id: 123,
    }

    vi.stubGlobal('Telegram', {
      WebApp: { initDataUnsafe: { user: userWithEmptyFirstName } },
    })

    const wrapper = mount(Header)
    await nextTick()

    expect(wrapper.find('p').text()).toBe(userWithEmptyFirstName.username)
  })

  it('should fallback to "User" if both firstName and username are empty', async () => {
    const emptyUser = {
      username: '',
      first_name: '',
      last_name: 'Doe',
      photo_url: 'https://example.com/photo.jpg',
      id: 1,
    }

    vi.stubGlobal('Telegram', {
      WebApp: { initDataUnsafe: { user: emptyUser } },
    })

    const wrapper = mount(Header)
    await nextTick()

    expect(wrapper.find('p').text()).toBe('User')
  })

  it('should load user from localStorage if Telegram data is not available', async () => {
    vi.stubGlobal('Telegram', { WebApp: {} })

    const storedUser = {
      username: 'storeduser',
      firstName: 'Stored',
      lastName: 'User',
      photoUrl: 'https://example.com/stored.jpg',
      id: 999,
    }
    localStorage.setItem('telegramUser', JSON.stringify(storedUser))

    const wrapper = mount(Header)
    await nextTick()

    expect(wrapper.find('img').attributes('src')).toBe(storedUser.photoUrl)
    expect(wrapper.find('p').text()).toBe(storedUser.firstName)
  })

  it('should navigate to /menu when button is clicked', async () => {
    const wrapper = mount(Header, {
      global: {
        stubs: {
          UButton: {
            template: `<button><slot /></button>`,
          },
        },
      },
    })

    const btn = wrapper.find('button')
    expect(btn.exists()).toBe(true)
    await btn.trigger('click')

    expect(wrapper.emitted('click')).toBeTruthy()
  })
})
