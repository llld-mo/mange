import { defineStore } from 'pinia'
import { ref } from 'vue'

export const use_ui_store = defineStore('ui', () => {
  const login_dialog_visible = ref(false)

  /**
   * 设置登录弹窗显示状态
   * @param visible 是否显示
   */
  const set_login_dialog_visible = (visible: boolean) => {
    login_dialog_visible.value = visible
  }

  return {
    login_dialog_visible,
    set_login_dialog_visible,
  }
})

