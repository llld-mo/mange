<script setup lang="ts">
import { reactive, ref } from 'vue'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'

import { use_ui_store } from '@/stores/ui_store'
import { use_auth_store } from '@/stores/auth_store'
import { encrypt_text } from '@/utils/crypto'

type Login_form_model = {
  user_name: string
  password: string
}

const ui_store = use_ui_store()
const auth_store = use_auth_store()

const form_ref = ref<FormInstance>()
const submit_loading = ref(false)

const form_model = reactive<Login_form_model>({
  user_name: '',
  password: '',
})

const form_rules: FormRules<Login_form_model> = {
  user_name: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    {
      validator: (_, value: string, callback) => {
        if ((value ?? '').trim().length < 3) {
          callback(new Error('用户名不少于3位'))
          return
        }
        callback()
      },
      trigger: 'blur',
    },
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    {
      validator: (_, value: string, callback) => {
        const password_text = value ?? ''
        if (!/^[A-Za-z0-9_]{6,}$/.test(password_text)) {
          callback(new Error('密码可包含字母/数字/下划线，且不少于6位'))
          return
        }
        callback()
      },
      trigger: 'blur',
    },
  ],
}

/**
 * 提交登录
 */
const submit_login = async () => {
  if (!form_ref.value) return

  const valid = await form_ref.value.validate().catch(() => false)
  if (!valid) return

  submit_loading.value = true
  try {
    const encrypted_password = encrypt_text(form_model.password)
    await auth_store.login_action({
      user_name: form_model.user_name.trim(),
      password: encrypted_password,
    })

    ElMessage.success('登录成功')
    ui_store.set_login_dialog_visible(false)
  } catch (error) {
    ElMessage.error((error as Error)?.message || '登录失败')
  } finally {
    submit_loading.value = false
  }
}

/**
 * 关闭弹窗并清理表单
 */
const close_dialog = () => {
  ui_store.set_login_dialog_visible(false)
  form_ref.value?.resetFields()
}
</script>

<template>
  <el-dialog
    v-model="ui_store.login_dialog_visible"
    title="登录"
    width="26rem"
    :close-on-click-modal="false"
    @close="close_dialog"
  >
    <el-form ref="form_ref" :model="form_model" :rules="form_rules" label-width="5rem">
      <el-form-item label="用户名" prop="user_name">
        <el-input v-model="form_model.user_name" placeholder="不少于3位" />
      </el-form-item>
      <el-form-item label="密码" prop="password">
        <el-input
          v-model="form_model.password"
          placeholder="不少于6位"
          show-password
          type="password"
        />
      </el-form-item>
    </el-form>

    <template #footer>
      <el-button @click="close_dialog">取消</el-button>
      <el-button type="primary" :loading="submit_loading" @click="submit_login">登录</el-button>
    </template>
  </el-dialog>
</template>

