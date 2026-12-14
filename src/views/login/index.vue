<script setup lang="ts">
import { reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import type { FormInstance, FormRules } from 'element-plus';
import { Lock, User } from '@element-plus/icons-vue';
import { useAuthStore } from '@/stores/auth';
import type { ApiFail } from '@/utils/request';

const router = useRouter();
const route = useRoute();
const auth = useAuthStore();

const formRef = ref<FormInstance>();
const loading = ref(false);
const form = reactive({ username: '', password: '' });

const rules: FormRules = {
  username: [
{ required: true, message: '请输入账号', trigger: 'blur' },
],
  password: [
{ required: true, message: '请输入密码', trigger: 'blur' },
],
};

async function onSubmit() {
  await formRef.value?.validate();
  loading.value = true;
  try {
    await auth.login(form.username, form.password);
    ElMessage.success(`欢迎，${auth.staff?.name || form.username}`);
    router.push((route.query.redirect as string) || '/');
  } catch (error) {
    const fail = error as ApiFail;
    ElMessage.error(fail.message || '登录失败');
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <div class="login-page">
    <el-card class="login-card">
      <div class="brand">
        <span class="brand-mark">GW</span>
        <h2>企业 AI 网关管理台</h2>
      </div>
      <el-form ref="formRef" :model="form" :rules="rules" size="large" @submit.prevent="onSubmit">
        <el-form-item prop="username">
          <el-input v-model="form.username" placeholder="用户中心账号（工号）" :prefix-icon="User" autocomplete="username" />
        </el-form-item>
        <el-form-item prop="password">
          <el-input
            v-model="form.password"
            type="password"
            placeholder="密码"
            :prefix-icon="Lock"
            show-password
            autocomplete="current-password"
            @keyup.enter="onSubmit"
          />
        </el-form-item>
        <el-button type="primary" class="submit" :loading="loading" native-type="submit">登 录</el-button>
      </el-form>
      <p class="hint">口令由用户中心（UCS）校验，本系统不存储密码</p>
    </el-card>
  </div>
</template>

<style scoped>
.login-page {
  height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #1f2d3d 0%, #2f54eb 100%);
}
.login-card {
  width: 400px;
  padding: 16px 12px;
}
.brand {
  text-align: center;
  margin-bottom: 24px;
}
.brand-mark {
  display: inline-block;
  background: #2f54eb;
  color: #fff;
  border-radius: 8px;
  padding: 4px 12px;
  font-weight: 700;
  margin-bottom: 8px;
}
.brand h2 {
  margin: 0;
  font-size: 20px;
}
.submit {
  width: 100%;
}
.hint {
  text-align: center;
  color: #909399;
  font-size: 12px;
  margin-top: 16px;
}
</style>
